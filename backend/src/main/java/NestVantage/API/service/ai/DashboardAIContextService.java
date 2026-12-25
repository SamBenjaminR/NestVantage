
package NestVantage.API.service.ai;

import NestVantage.API.auth.entity.AppUser;
import NestVantage.API.auth.repository.AppUserRepository;
import NestVantage.API.entity.*;
import NestVantage.API.repository.*;

import NestVantage.API.service.AnalyticsService;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class DashboardAIContextService {

    private final AppUserRepository appUserRepository;
    private final LeadRepository leadRepository;
    private final SiteVisitRepository siteVisitRepository;
    private final MarketingSpendRepository marketingSpendRepository;
    private final HandoffRepository handoffRepository;
    private final AnalyticsService analyticsService;

    public DashboardAIContextService(
            AppUserRepository appUserRepository,
            LeadRepository leadRepository,
            SiteVisitRepository siteVisitRepository,
            MarketingSpendRepository marketingSpendRepository,
            HandoffRepository handoffRepository,
            AnalyticsService analyticsService) {

        this.appUserRepository = appUserRepository;
        this.leadRepository = leadRepository;
        this.siteVisitRepository = siteVisitRepository;
        this.marketingSpendRepository = marketingSpendRepository;
        this.handoffRepository = handoffRepository;
        this.analyticsService = analyticsService;
    }

    @Transactional(readOnly = true)
    public String buildContextForCurrentUser() {

        Authentication authentication =
                SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null
                || !authentication.isAuthenticated()
                || authentication.getName() == null
                || "anonymousUser".equals(authentication.getName())) {

            throw new AccessDeniedException(
                    "Authentication is required to use Dashboard AI."
            );
        }

        AppUser user = appUserRepository
                .findByEmail(authentication.getName())
                .orElseThrow(() -> new AccessDeniedException(
                        "Authenticated user account was not found."
                ));

        if (!user.isEnabled()) {
            throw new AccessDeniedException(
                    "This account is disabled."
            );
        }

        String role = user.getRole();

        if ("ADMIN".equalsIgnoreCase(role)
                || "SALES_HEAD".equalsIgnoreCase(role)) {

            return buildManagementContext();

        } else if ("SALES_EXECUTIVE".equalsIgnoreCase(role)) {

            return buildExecutiveContext(user);

        }

        throw new AccessDeniedException(
                "Your role is not authorized to use Dashboard AI."
        );
    }

    private String buildManagementContext() {

        StringBuilder context = new StringBuilder();

        LocalDate today = LocalDate.now(
                ZoneId.of("Asia/Kolkata")
        );

        YearMonth currentMonth = YearMonth.from(today);

        context.append("USER ROLE: ADMIN / SALES_HEAD\n");
        context.append("DATA SCOPE: Company-wide aggregated business data\n");
        context.append("CURRENT DATE: ").append(today).append("\n\n");

        // Lead analytics
        List<Lead> leads = leadRepository.findAll();

        context.append("LEAD SUMMARY\n");
        context.append("Total leads: ").append(leads.size()).append("\n");

        appendBreakdown(
                context,
                "Leads by status",
                leads.stream()
                        .collect(Collectors.groupingBy(
                                lead -> safeValue(lead.getStatus()),
                                LinkedHashMap::new,
                                Collectors.counting()
                        ))
        );

        appendBreakdown(
                context,
                "Leads by source",
                leads.stream()
                        .collect(Collectors.groupingBy(
                                lead -> safeValue(lead.getSource()),
                                LinkedHashMap::new,
                                Collectors.counting()
                        ))
        );

        // Current month lead analytics
            LocalDateTime monthStart = currentMonth
                    .atDay(1)
                    .atStartOfDay();

            LocalDateTime nextMonthStart = currentMonth
                    .plusMonths(1)
                    .atDay(1)
                    .atStartOfDay();

            List<Lead> currentMonthLeads = leads.stream()
                    .filter(lead -> lead.getCreatedAt() != null)
                    .filter(lead -> !lead.getCreatedAt().isBefore(monthStart))
                    .filter(lead -> lead.getCreatedAt().isBefore(nextMonthStart))
                    .toList();

            context.append("\nCURRENT MONTH LEAD SUMMARY (")
                    .append(currentMonth)
                    .append(")\n");

            context.append("Total leads received this month: ")
                    .append(currentMonthLeads.size())
                    .append("\n");

            appendBreakdown(
                    context,
                    "Current month leads by source",
                    currentMonthLeads.stream()
                            .collect(Collectors.groupingBy(
                                    lead -> safeValue(lead.getSource()),
                                    LinkedHashMap::new,
                                    Collectors.counting()
                            ))
);

        appendBreakdown(
                context,
                "Leads by project",
                leads.stream()
                        .collect(Collectors.groupingBy(
                                lead -> safeValue(lead.getProjectName()),
                                LinkedHashMap::new,
                                Collectors.counting()
                        ))
        );

        long respondedLeads = leads.stream()
                .filter(lead -> lead.getFirstResponseAt() != null)
                .count();

        context.append("Leads with recorded first response: ")
                .append(respondedLeads).append("\n");

        context.append("Leads without recorded first response: ")
                .append(leads.size() - respondedLeads)
                .append("\n\n");

        // Site visit analytics
        List<SiteVisit> visits =
                siteVisitRepository.findAllByOrderByVisitDateAscVisitTimeAsc();

        context.append("SITE VISIT SUMMARY\n");
        context.append("Total recorded site visits: ")
                .append(visits.size()).append("\n");

        appendBreakdown(
                context,
                "Site visits by status",
                visits.stream()
                        .collect(Collectors.groupingBy(
                                visit -> safeValue(visit.getStatus()),
                                LinkedHashMap::new,
                                Collectors.counting()
                        ))
        );

        appendBreakdown(
                context,
                "Site visits by project",
                visits.stream()
                        .collect(Collectors.groupingBy(
                                visit -> safeValue(visit.getProjectName()),
                                LinkedHashMap::new,
                                Collectors.counting()
                        ))
        );

        long upcomingVisits = visits.stream()
                .filter(visit -> visit.getVisitDate() != null)
                .filter(visit -> !visit.getVisitDate().isBefore(today))
                .filter(visit -> "Booked".equalsIgnoreCase(
                        visit.getStatus()))
                .count();

        context.append("Upcoming booked site visits: ")
                .append(upcomingVisits).append("\n\n");

        // Marketing spend
        context.append("MARKETING SPEND\n");
        context.append("Current month: ")
                .append(currentMonth).append("\n");

        List<MarketingSpend> spends =
                marketingSpendRepository
                        .findBySpendMonthOrderBySourceAsc(
                                currentMonth.toString()
                        );

        if (spends.isEmpty()) {
            context.append(
                    "No marketing spend records found for the current month.\n"
            );
        } else {
            context.append("Marketing spend by source:\n");

            spends.forEach(spend ->
                    context.append("- ")
                            .append(safeValue(spend.getSource()))
                            .append(": ")
                            .append(spend.getAmount())
                            .append("\n")
            );
        }

        // Existing analytics calculations
        context.append("\nRESPONSE TIME ANALYTICS\n");

        Map<String, Object> responseAnalytics =
                analyticsService.getResponseTimeAnalytics();

        appendAnalytics(context, responseAnalytics);

        context.append("\nCOST PER VISIT ANALYTICS\n");

        Map<String, Object> costAnalytics =
                analyticsService.getCostPerVisitAnalytics(
                        currentMonth.toString()
                );

        appendAnalytics(context, costAnalytics);

        // Handoff summary
        List<Handoff> handoffs =
                handoffRepository.findAllByOrderByRequestedAtDesc();

        context.append("\nHANDOFF SUMMARY\n");
        context.append("Total handoffs: ")
                .append(handoffs.size()).append("\n");

        appendBreakdown(
                context,
                "Handoffs by status",
                handoffs.stream()
                        .collect(Collectors.groupingBy(
                                handoff -> safeValue(handoff.getStatus()),
                                LinkedHashMap::new,
                                Collectors.counting()
                        ))
        );

        context.append("\nPRIVACY RESTRICTION\n");
        context.append(
                "Buyer names, phone numbers, budgets, and personal details "
                + "are intentionally excluded from this business context.\n"
        );

        return context.toString();
    }

    private String buildExecutiveContext(AppUser user) {

        StringBuilder context = new StringBuilder();

        context.append("USER ROLE: SALES_EXECUTIVE\n");
        context.append(
                "DATA SCOPE: Only handoffs assigned to this executive.\n\n"
        );

        SalesExecutive executive = user.getSalesExecutive();

        if (executive == null) {
            context.append(
                    "No sales executive profile is linked to this account. "
                    + "No assigned handoff data is available.\n"
            );

            return context.toString();
        }

        List<Handoff> handoffs =
                handoffRepository
                        .findBySalesExecutiveOrderByRequestedAtDesc(
                                executive
                        );

        context.append("ASSIGNED HANDOFF SUMMARY\n");
        context.append("Total assigned handoffs: ")
                .append(handoffs.size()).append("\n");

        appendBreakdown(
                context,
                "Your handoffs by status",
                handoffs.stream()
                        .collect(Collectors.groupingBy(
                                handoff -> safeValue(handoff.getStatus()),
                                LinkedHashMap::new,
                                Collectors.counting()
                        ))
        );

        context.append("\nACCESS RESTRICTIONS\n");
        context.append(
                "Company-wide leads, site visits, marketing spend, "
                + "analytics, and other executives' handoffs are not "
                + "available in this context.\n"
        );

        return context.toString();
    }

    private void appendBreakdown(
            StringBuilder context,
            String heading,
            Map<String, Long> values) {

        context.append(heading).append(":\n");

        if (values.isEmpty()) {
            context.append("- No records available\n");
            return;
        }

        values.forEach((key, value) ->
                context.append("- ")
                        .append(key)
                        .append(": ")
                        .append(value)
                        .append("\n")
        );
    }

    private void appendAnalytics(
            StringBuilder context,
            Map<String, Object> analytics) {

        analytics.forEach((key, value) -> {

            if (value != null) {
                context.append(key)
                        .append(": ")
                        .append(value)
                        .append("\n");
            }
        });
    }

    private String safeValue(String value) {
        return value == null || value.isBlank()
                ? "Unknown"
                : value;
    }
}
