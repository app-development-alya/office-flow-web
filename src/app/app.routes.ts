import {
  ActivatedRouteSnapshot,
  Resolve,
  Router,
  RouterStateSnapshot,
  Routes,
} from "@angular/router";
import { DefaultLayoutComponent } from "./layout";
import { HomeComponent } from "./views/home/home.component";
import { LoginActivate } from "./login.activate";
import { UsersComponent } from "./views/users/users.component";
import { CompaniesComponent } from "./views/companies/companies.component";
import { ServicesComponent } from "./views/services/services.component";
import { EmployeesComponent } from "./views/employees/employees.component";
import { TransferServiceComponent } from "./views/employees/transfer-service/transfer-service.component";
import { CompanyDetailComponent } from "./views/companies/company-detail/company-detail.component";
import { Page500Component } from "./views/pages/page500/page500.component";
import { Page404Component } from "./views/pages/page404/page404.component";
import { Injectable } from "@angular/core";
import { User } from "./model/user";
import { AuthService } from "./views/auth/auth.service";

import { GenerateCompanyServicesComponent } from "./views/company-services/generate-company-services/generate-company-services.component";
import { ListServicesComponent } from "./views/company-services/list-services/list-services.component";
import { InReviewServicesComponent } from "./views/in-review-services/in-review-services.component";

import { NotificationsComponent } from "./views/notifications/notifications.component";
import { EmployeeNotificationsComponent } from "./views/notifications/employee-notifications/employee.notifications.component";
import { InvoicesComponent } from "./views/invoices/invoices.component";
import { CompanyServiceDetailComponent } from "./views/companies/company-service-detail/company-service-detail.component";
import { RegionsComponent } from "./views/regions/regions.component";
import { EmployeeRegionComponent } from "./views/regions/employee-region/employee.region.component";
import { CompaniesRegionComponent } from "./views/regions/companies-region/company.region.component";
import { TodaysScheduleComponent } from "./views/todays-schedule/todays-schedule.component";
import { MyScheduleComponent } from "./views/my-schedule/my-schedule.component";
import { InvoiceComponent } from "./views/invoice/invoice.component";
import { ServicesWithoutInvoiceComponent } from "./views/invoices/services-without-invoice/services-without-invoice.component";
import { ServicesCompletedInvoiceComponent } from "./views/invoices/services-completed-invoice/services-completed-invoice.component";
import { CompanyInvoicesComponent } from "./views/companies/company-invoices/company-invoices.component";
import { CreditNoteComponent } from "./views/invoice/credit-note/credit-note.component";
import { ReceiptComponent } from "./views/invoice/receipt/receipt.component";
import { CreditNotesComponent } from "./views/credit-notes/credit-notes.component";
import { ConsultanciesComponent } from "./views/consultancies/consultancies.component";
import { ConsultancyComponent } from "./views/consultancies/consultancy/consultancy.component";
import { EmployeesWorkScheduleComponent } from "./views/employees-work-schedule/employees-work-schedule.component";
import { LeaveTypesComponent } from "./views/hr/leave-types/leave-types.component";
import { EmployeeLeavesComponent } from "./views/hr/employee-leaves/employee-leaves.component";
import { ManageEmployeeLeaveRequestComponent } from "./views/hr/manage-employee-leave-requests/manage-employee-leave-request.component";
import { InvoicesPendingCollectionComponent } from "./views/invoices/invoices-pending-collection/invoices-pending-collection.component";
import { CompanyReceiptsComponent } from "./views/companies/company-detail/company-receipts/company-receipts.component";
import { ResourceListingComponent } from "./views/knowledge-hub/resource-listing/resource-listing.component";
import { ProposalsComponent } from "./views/companies/company-detail/proposals/proposals.component";
import { EmployeeComplianceComponent } from "./views/hr/employee-compliance/employee-compliance.component";
import { EmployeeComplianceStatusComponent } from "./views/hr/employee-compliance-status/employee-compliance-status.component";

import { EmployeeLeaveSummaryComponent } from "./views/hr/employee-leave-summary/employee-leave-summary.component";
import { ManageResourceCategoriesComponent } from "./views/knowledge-hub/manage-resource-categories/manage-resource-categories.component";
import { LeadsComponent } from "./views/marketing/leads/leads.component";
import { LeadDetailComponent } from "./views/marketing/leads/lead-detail/lead-detail.component";
import { EmployeeScheduleOverviewComponent } from "./views/employees-work-schedule/employee-schedule-overview/employee-schedule-overview.component";
import { KycDetailComponent } from "./views/companies/company-detail/kyc-detail/kyc-detail.component";
import { HolidaysComponent } from "./views/hr/holidays/holidays.component";
import { EmployeeAnalyticsComponent } from "./views/employees/employee-analytics/employee-analytics.component";
import { CompanyEmployeeComponent } from "./views/companies/company-employee/company-employee.component";
import { ResignationsComponent } from "./views/hr/resignations/resignations.component";
import { EmployeeResignationComponent } from "./views/hr/employee-resignation/employee-resignation.component";
import { AllProposalsComponent } from "./views/all-proposals/all-proposals.component";
import { LeaveOverviewComponent } from "./views/hr/leave-overview/leave-overview.component";
import { ServicesWithoutReportsComponent } from "./views/services-without-reports/services-without-reports.component";
import { MarketingDashboardComponent } from "./views/marketing-dashboard/marketing-dashboard.component";
import { ExternalUsersComponent } from "./views/users/external-users/external-users.component";
import { CampaignsComponent } from "./views/marketing/campaigns/campaigns.component";
import { CampaignDetailComponent } from "./views/marketing/campaigns/campaign-detail/campaign-detail.component";
import { PendingProposalsComponent } from "./views/companies/company-detail/proposals/pending-proposals/pending-proposals.component";
import { CompanyIntegrationsComponent } from "./views/docman-sync/company-integrations/company-integrations.component";
import { ServiceIntegrationsComponent } from "./views/docman-sync/service-integrations/service-integrations.component";
import { UserIntegrationsComponent } from "./views/docman-sync/user-integrations/user-integrations.component";
import { EmployeeAvailabilityComponent } from "./views/employees-work-schedule/employee-schedule-overview/employee-availability/employee-availability.component";
import { EmployeeAvailabilityHistoryComponent } from "./views/employees-work-schedule/employee-schedule-overview/employee-availability-history/employee-availability-history.component";
import { ProposalDetailComponent } from "./views/companies/company-detail/proposals/proposal-detail/proposal-detail.component";
import { EmployeeBankDetailsComponent } from "./views/employees/employee-bank-details/employee-bank-details.component";
import { QuestionnaireTemplateListComponent } from "./views/questionnaire-template-list/questionnaire-template-list.component";
import { InvoiceAnalyticsDashboardComponent } from "./views/invoice-analytics-dashboard/invoice-analytics-dashboard.component";
import { RemarksListComponent } from "./views/employees/employee-analytics/service-remarks-list";
import { ReviewAnalyticsComponent } from "./views/employees/review-analytics/review-analytics.component";
import { ListReferToComponent } from "./views/employees/list-refer-to/list-refer-to.component";
import { EmployeeDetailComponent } from "./views/employees/employee-detail/employee-detail.component";
import { PayrollRunsListComponent } from "./views/payroll/payroll-runs-list/payroll-runs-list.component";
import { PayrollRunDetailComponent } from "./views/payroll/payroll-run-detail/payroll-run-detail.component";
import { TallySettingsComponent } from "./views/tally-settings/tally-settings.component";
import { BrandingSettingsComponent } from "./views/branding-settings/branding-settings.component";
import { TallyReconcileComponent } from "./views/tally-reconcile/tally-reconcile.component";
import { TallyVouchersComponent } from "./views/tally-vouchers/tally-vouchers.component";
import { ReceiptStatementComponent } from "./views/receipt-statement/receipt-statement.component";
import { LeadDiscoveryComponent } from "./views/lead-discovery/lead-discovery.component";
import { InvoiceEditRequestsComponent } from "./views/invoice/invoice-edit-requests/invoice-edit-requests.component";
import { HelpPageComponent } from "./views/help/help-page.component";
import { FEATURES } from "./common/features";

@Injectable({
  providedIn: "root",
})
export class RoleRedirectResolver implements Resolve<boolean> {
  constructor(
    private router: Router,
    private authService: AuthService,
  ) {}

  resolve(route: ActivatedRouteSnapshot, state: RouterStateSnapshot): boolean {
    const user: User | undefined = this.authService.getUser();
    const role = user?.role?.toLowerCase() ?? "user";

    const homeRoles = [
      "superadmin",
      "admin",
      "employee",
      "proadmin",
      "accountingadmin",
      "restrictedadmin",
      "restrictedemployee",
      "reviewadmin",
      "hr&marketingadmin",
      "marketingadmin",
    ];

    if (homeRoles.includes(role)) {
      this.router.navigate(["/home"]);
    } else if (role === "user" || role === "consultant") {
      this.router.navigate(["/page500"]);
    } else {
      this.router.navigate(["/page400"]);
    }

    return false;
  }
}

export const routes: Routes = [
  {
    path: "",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Default",
      expectedRole: [
        "superadmin",
        "user",
        "admin",
        "employee",
        "proadmin",
        "accountingadmin",
        "restrictedadmin",
        "restrictedemployee",
        "reviewadmin",
        "hr&marketingadmin",
        "consultant",
        "marketingadmin",
      ],
    },
    children: [],
    resolve: {
      roleBasedRedirect: RoleRedirectResolver,
    },
  },
  {
    path: "home",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Home",
      expectedRole: [
        "superadmin",
        "admin",
        "employee",
        "proadmin",
        "accountingadmin",
        "restrictedadmin",
        "restrictedemployee",
        "reviewadmin",
        "hr&marketingadmin",
      ],
    },
    children: [{ path: "", component: HomeComponent }],
  },
  {
    path: "marketing-home",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Home",
      expectedRole: ["superadmin", "hr&marketingadmin", "marketingadmin"],
      reuseRoute: false,
    },
    children: [
      {
        path: "",
        component: MarketingDashboardComponent,
        data: {
          reuseRoute: false,
        },
      },
    ],
  },
  {
    path: "companies",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Clients",
      expectedRole: [
        "superadmin",
        "admin",
        "proadmin",
        "restrictedadmin",
        "accountingadmin",
        "employee",
        "restrictedemployee",
        "reviewadmin",
        "hr&marketingadmin",
        "marketingadmin",
      ],
      reuseRoute: true,
    },
    children: [
      {
        path: "",
        component: CompaniesComponent,
        data: {
          reuseRoute: true,
        },
      },
      {
        path: "employees",
        component: CompanyEmployeeComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: ":id",
        component: CompanyDetailComponent,
        data: {
          reuseRoute: true,
        },
      },
      {
        path: ":id/service/:companyServiceId",
        component: CompanyServiceDetailComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: ":id/invoices",
        component: CompanyInvoicesComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: ":id/invoice/:companyServiceId",
        component: InvoiceComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: ":id/invoice/:companyServiceId/credit-note",
        component: CreditNoteComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: ":id/invoice/:companyServiceId/receipt",
        component: ReceiptComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: ":id/receipts",
        component: CompanyReceiptsComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: ":id/proposals",
        component: ProposalsComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: ":id/kyc",
        component: KycDetailComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: ":id/proposals/:proposalId",
        component: ProposalDetailComponent,
        data: {
          reuseRoute: false,
        },
      },
    ],
  },
  {
    path: "list-services",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Client Services",
      expectedRole: [
        "superadmin",
        "admin",
        "employee",
        "proadmin",
        "accountingadmin",
        "restrictedadmin",
        "restrictedemployee",
        "reviewadmin",
        "hr&marketingadmin",
      ],
      data: {
        reuseRoute: false,
      },
    },
    children: [
      {
        path: "",
        component: ListServicesComponent,
        data: {
          reuseRoute: false,
        },
      },
    ],
  },
  {
    path: "list-proposals",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Proposals",
      expectedRole: [
        "superadmin",
        "proadmin",
        "accountingadmin",
        "hr&marketingadmin",
        "marketingadmin",
      ],
      data: {
        reuseRoute: false,
      },
    },
    children: [
      {
        path: "",
        component: AllProposalsComponent,
        data: {
          reuseRoute: false,
        },
      },
    ],
  },
  {
    path: "services-in-review",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Client Services",
      expectedRole: ["reviewadmin"],
      data: {
        reuseRoute: false,
      },
    },
    children: [
      {
        path: "",
        component: InReviewServicesComponent,
        data: {
          reuseRoute: false,
        },
      },
    ],
  },
  {
    path: "generate-services",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Generate Services",
      expectedRole: [
        "superadmin",
        "admin",
        "restrictedadmin",
        "accountingadmin",
      ],
      data: {
        reuseRoute: false,
      },
    },
    children: [
      {
        path: "",
        component: GenerateCompanyServicesComponent,
        data: {
          reuseRoute: false,
        },
      },
    ],
  },
  {
    path: "invoices",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Invoices",
      expectedRole: [
        "superadmin",
        "admin",
        "proadmin",
        "accountingadmin",
        "hr&marketingadmin",
      ],
      data: {
        reuseRoute: true,
      },
    },
    children: [
      {
        path: "dashboard",
        component: InvoiceAnalyticsDashboardComponent,
        data: {
          reuseRoute: true,
        },
      },
      {
        path: "all",
        component: InvoicesComponent,
        data: {
          reuseRoute: true,
        },
      },
      {
        path: "services-without-invoice",
        component: ServicesWithoutInvoiceComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: "services-with-completed-invoice",
        component: ServicesCompletedInvoiceComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: "pending-collection",
        component: InvoicesPendingCollectionComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: "credit-notes",
        component: CreditNotesComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: "receipt-generation",
        component: ReceiptStatementComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: "invoice-edit-requests",
        component: InvoiceEditRequestsComponent,
      },
    ],
  },
  {
    path: "credit-notes",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Credit notes",
      expectedRole: [
        "superadmin",
        "admin",
        "proadmin",
        "accountingadmin",
        "hr&marketingadmin",
      ],
      data: {
        reuseRoute: true,
      },
    },
    children: [
      {
        path: "",
        component: CreditNotesComponent,
        data: {
          reuseRoute: true,
        },
      },
    ],
  },
  {
    path: "users",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Users",
      expectedRole: [
        "superadmin",
        "hr&marketingadmin",
        "accountingadmin",
        "proadmin",
        "admin",
        "employee",
        "restrictedadmin",
        "restrictedemployee",
      ],
    },
    children: [
      { path: "internal", component: UsersComponent },
      { path: "external", component: ExternalUsersComponent },
    ],
  },

  {
    path: "services",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Services",
      expectedRole: ["superadmin", "admin", "proadmin", "restrictedadmin"],
    },
    children: [{ path: "", component: ServicesComponent }],
  },
  {
    path: "employees",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Employees",
      expectedRole: [
        "superadmin",
        "admin",
        "restrictedadmin",
        "employee",
        "restrictedemployee",
        "proadmin",
        "accountingadmin",
        "hr&marketingadmin",
      ],
      reuseRoute: true,
    },
    children: [
      { path: "list", component: EmployeesComponent },
      { path: "transfer-services", component: TransferServiceComponent },
      {
        path: "analytics",
        component: EmployeeAnalyticsComponent,
        data: {
          reuseRoute: true,
        },
      },
      {
        path: "list-remarks",
        component: RemarksListComponent,
        data: {
          reuseRoute: true,
        },
      },
      {
        path: "review-analytics",
        component: ReviewAnalyticsComponent,
        data: {
          reuseRoute: true,
        },
      },
      {
        path: "refered-services",
        component: ListReferToComponent,
        data: {
          reuseRoute: true,
        },
      },
      {
        path: "detail/:id",
        component: EmployeeDetailComponent,
        data: {
          reuseRoute: true,
        },
      },
    ],
  },
  {
    path: "notifications",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Notifications",
      expectedRole: [
        "superadmin",
        "admin",
        "employee",
        "proadmin",
        "accountingadmin",
        "restrictedadmin",
        "restrictedemployee",
        "reviewadmin",
        "hr&marketingadmin",
        "marketingadmin",
      ],
    },
    children: [{ path: "", component: NotificationsComponent }],
  },
  {
    path: "employee-notifications",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Employee Notifications",
      expectedRole: ["superadmin", "admin", "restrictedadmin"],
    },
    children: [{ path: "", component: EmployeeNotificationsComponent }],
  },
  {
    path: "schedule",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Today's Schedule",
      expectedRole: [
        "superadmin",
        "admin",
        "restrictedadmin",
        "accountingadmin",
      ],
    },
    children: [
      { path: "today", component: TodaysScheduleComponent },
      { path: "manage", component: EmployeesWorkScheduleComponent },
      { path: "overview", component: EmployeeScheduleOverviewComponent },
    ],
  },
  {
    path: "my-schedule",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "My Schedule",
      expectedRole: [
        "superadmin",
        "admin",
        "employee",
        "proadmin",
        "accountingadmin",
        "restrictedadmin",
        "restrictedemployee",
        "reviewadmin",
        "hr&marketingadmin",
      ],
    },
    children: [
      { path: "manage", component: EmployeesWorkScheduleComponent },
      { path: "today", component: MyScheduleComponent },
    ],
  },
  {
    path: "hr",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "hr",
      expectedRole: [
        "superadmin",
        "admin",
        "employee",
        "proadmin",
        "restrictedadmin",
        "accountingadmin",
        "restrictedemployee",
        "reviewadmin",
        "hr&marketingadmin",
        "marketingadmin",
      ],
    },
    children: [
      { path: "leaves/types", component: LeaveTypesComponent },
      { path: "leaves/employees", component: EmployeeLeavesComponent },
      {
        path: "leaves/manage/requests",
        component: ManageEmployeeLeaveRequestComponent,
      },
      {
        path: "leaves/employees/summary",
        component: EmployeeLeaveSummaryComponent,
      },
      {
        path: "leaves/employees/overview",
        component: LeaveOverviewComponent,
      },
      {
        path: "employee/compliance",
        component: EmployeeComplianceComponent,
      },
      {
        path: "employee/compliance/status",
        component: EmployeeComplianceStatusComponent,
      },
      {
        path: "employee/employee-bank-details",
        component: EmployeeBankDetailsComponent,
      },
      {
        path: "holidays",
        component: HolidaysComponent,
      },
      {
        path: "employee/compliance/resignation-request",
        component: ResignationsComponent,
      },
      {
        path: "employee/compliance/resignation",
        component: EmployeeResignationComponent,
      },
      {
        path: "payroll",
        component: PayrollRunsListComponent,
      },
      {
        path: "payroll/detail/:id",
        component: PayrollRunDetailComponent,
      },
    ],
  },
  {
    path: "settings",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Settings",
      expectedRole: ["superadmin"],
    },
    children: [
      { path: "branding", component: BrandingSettingsComponent },
      {
        path: "deployment-checklist",
        component: HelpPageComponent,
        data: { title: "Deployment Checklist", doc: "deployment-checklist" },
      },
    ],
  },
  {
    path: "help",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Help",
      expectedRole: [
        "superadmin",
        "admin",
        "employee",
        "proadmin",
        "accountingadmin",
        "restrictedadmin",
        "restrictedemployee",
        "reviewadmin",
        "hr&marketingadmin",
        "marketingadmin",
      ],
    },
    children: [
      { path: "", redirectTo: "user-guide", pathMatch: "full" },
      {
        path: "user-guide",
        component: HelpPageComponent,
        data: { title: "User Guide", doc: "user-guide" },
      },
    ],
  },
  {
    path: "regions",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Regions",
      expectedRole: ["superadmin"],
    },
    children: [
      { path: "manage-regions", component: RegionsComponent },
      { path: "employees", component: EmployeeRegionComponent },
      { path: "companies", component: CompaniesRegionComponent },
    ],
  },
  {
    path: "consultancies",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Consultancies",
      expectedRole: [
        "superadmin",
        "accountingadmin",
        "admin",
        "hr&marketingadmin",
        "marketingadmin",
        "proadmin",
      ],
      reuseRoute: false,
    },
    children: [
      { path: "manage-consultancies", component: ConsultanciesComponent },
      {
        path: ":id",
        component: ConsultancyComponent,
        data: {
          reuseRoute: false,
        },
      },
    ],
  },
  {
    path: "marketing",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Marketing",
      expectedRole: [
        "superadmin",
        "admin",
        "proadmin",
        "hr&marketingadmin",
        "accountingadmin",
        "marketingadmin",
      ],
      reuseRoute: true,
    },
    children: [
      {
        path: "home",
        component: MarketingDashboardComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: "leads",
        component: LeadsComponent,
        data: {
          reuseRoute: true,
        },
      },
      {
        path: "leads/:id",
        component: LeadDetailComponent,
        data: {
          reuseRoute: true,
        },
      },
      {
        path: "proposals",
        component: AllProposalsComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: "leads-discovery",
        component: LeadDiscoveryComponent,
        data: {
          reuseRoute: true,
        },
      },
    ],
  },
  {
    path: "resources",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Resources",
      expectedRole: [
        "superadmin",
        "admin",
        "employee",
        "proadmin",
        "accountingadmin",
        "restrictedadmin",
        "restrictedemployee",
        "reviewadmin",
        "hr&marketingadmin",
        "marketingadmin",
      ],
    },
    children: [
      {
        path: "manage-categories",
        component: ManageResourceCategoriesComponent,
      },
      { path: "list", component: ResourceListingComponent },
    ],
  },
  {
    path: "tally",
    component: DefaultLayoutComponent,
    canMatch: [() => FEATURES.tally],
    canActivate: [LoginActivate],
    data: {
      title: "Tally",
      expectedRole: ["superadmin", "accountingadmin"],
    },
    children: [
      { path: "", redirectTo: "settings", pathMatch: "full" },
      {
        path: "settings",
        component: TallySettingsComponent,
      },
      { path: "reconcile", component: TallyReconcileComponent },
      { path: "vouchers", component: TallyVouchersComponent },
    ],
  },
  {
    path: "login",
    loadComponent: () =>
      import("./views/auth/login/login.component").then(
        (m) => m.LoginComponent,
      ),
    data: { title: "Login Page" },
  },
  {
    path: "register",
    loadComponent: () =>
      import("./views/auth/register/register.component").then(
        (m) => m.RegisterComponent,
      ),
    data: { title: "Register Page" },
  },
  {
    path: "q/:token",
    loadComponent: () =>
      import("./views/public-questionnaire/public-questionnaire.component").then(
        (m) => m.PublicQuestionnaireComponent,
      ),
  },
  {
    path: "reset-password",
    loadComponent: () =>
      import("./views/auth/reset-password/reset.password.component").then(
        (m) => m.ResetPasswordComponent,
      ),
    data: { title: "Reset Password Page" },
  },
  {
    path: "page500",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Page500",
      expectedRole: [
        "superadmin",
        "user",
        "admin",
        "employee",
        "proadmin",
        "accountingadmin",
        "restrictedadmin",
        "restrictedemployee",
        "reviewadmin",
        "hr&marketingadmin",
        "consultant",
        "restricteduser",
        "guest",
        "marketingadmin",
      ],
    },
    children: [{ path: "", component: Page500Component }],
  },
  {
    path: "page400",
    loadComponent: () =>
      import("./views/pages/page404/page404.component").then(
        (m) => m.Page404Component,
      ),
    data: { title: "404 Not Found" },
  },
  {
    path: "loggedIn404",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "LoggedIn404",
      expectedRole: [
        "superadmin",
        "user",
        "admin",
        "employee",
        "proadmin",
        "accountingadmin",
        "restrictedadmin",
        "restrictedemployee",
        "reviewadmin",
        "hr&marketingadmin",
        "consultant",
        "restricteduser",
        "guest",
        "marketingadmin",
      ],
    },
    children: [{ path: "", component: Page404Component }],
  },
  {
    path: "services-without-reports",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Pending Audit Reports",
      expectedRole: [
        "superadmin",
        "admin",
        "employee",
        "restrictedadmin",
        "restrictedemployee",
        "accountingadmin",
        "proadmin",
      ],
      data: {
        reuseRoute: false,
      },
    },
    children: [
      {
        path: "",
        component: ServicesWithoutReportsComponent,
        data: {
          reuseRoute: false,
        },
      },
    ],
  },
  {
    path: "campaigns",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Campaigns",
      expectedRole: ["superadmin", "hr&marketingadmin", "proadmin"],
      reuseRoute: false,
    },
    children: [
      { path: "list", component: CampaignsComponent },
      { path: ":id", component: CampaignDetailComponent },
    ],
  },
  {
    path: "pending-proposals",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Pending Proposals",
      expectedRole: ["superadmin", "proadmin", "hr&marketingadmin"],
      data: {
        reuseRoute: false,
      },
    },
    children: [
      {
        path: "",
        component: PendingProposalsComponent,
        data: {
          reuseRoute: false,
        },
      },
    ],
  },

  {
    path: "employee-availability",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Availability",
      expectedRole: [
        "superadmin",
        "admin",
        "accountingadmin",
        "restrictedadmin",
      ],
    },
    children: [
      { path: "", component: EmployeeAvailabilityComponent },
      { path: "history", component: EmployeeAvailabilityHistoryComponent },
    ],
  },
  {
    path: "questionnaire-templates",
    component: DefaultLayoutComponent,
    canActivate: [LoginActivate],
    data: {
      title: "Templates",
      expectedRole: ["superadmin", "hr&marketingadmin", "proadmin"],
    },
    children: [{ path: "", component: QuestionnaireTemplateListComponent }],
  },
  //docman sync routes
  {
    path: "docman-integrations",
    component: DefaultLayoutComponent,
    canMatch: [() => FEATURES.docman],
    canActivate: [LoginActivate],
    data: {
      title: "Docman Integrations",
      expectedRole: [
        "superadmin",
        "admin",
        "proadmin",
        "accountingadmin",
        "restrictedadmin",
        "reviewadmin",
        "hr&marketingadmin",
      ],
      data: {
        reuseRoute: false,
      },
    },
    children: [
      {
        path: "sync-companies",
        component: CompanyIntegrationsComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: "sync-services",
        component: ServiceIntegrationsComponent,
        data: {
          reuseRoute: false,
        },
      },
      {
        path: "sync-users",
        component: UserIntegrationsComponent,
        data: {
          reuseRoute: false,
        },
      },
    ],
  },

  { path: "**", redirectTo: "home" },
];
