import { Injectable } from "@angular/core";
import { Router } from "@angular/router";
import { SearchItem } from "../../../model/search-item";
import { User } from "src/app/model/user";
import { AuthService } from "src/app/views/auth/auth.service";

@Injectable({ providedIn: "root" })
export class SearchService {
  private roleBasedSearchData: { [key: string]: SearchItem[] } = {
    superadmin: [
      {
        title: "Dashboard",
        route: "/home",
        keywords: ["home", "overview", "dashboard"],
        description: "Weekly and monthly overview of services",
      },
      {
        title: "Clients",
        route: "/companies",
        keywords: ["companies", "clients", "customers"],
        description: "Manage clients and their associated information",
      },
      {
        title: "Client Services",
        route: "/list-services",
        keywords: [
          "company services",
          "client services",
          "customer services",
          "list services",
          "services",
        ],
        description: "View and manage client services",
      },
      {
        title: "Invoices",
        route: "/invoices/all",
        keywords: ["invoices", "payment", "finance", "collection"],
        description:
          "List system-generated invoices with various filter options",
      },
      {
        title: "Pending Invoices",
        route: "/invoices/services-without-invoice",
        keywords: ["invoices", "pending", "payment", "finance"],
        description: "Manage services without invoices",
      },
      {
        title: "Completed Invoices",
        route: "/invoices/services-with-completed-invoice",
        keywords: ["invoices", "completed", "payment", "finance"],
        description: "List of services with completed invoices",
      },
      {
        title: "Pending Collection",
        route: "/invoices/pending-collection",
        keywords: ["invoices", "pending", "payment", "collection"],
        description: "List of invoices pending collection and notify clients",
      },
      {
        title: "Credit notes",
        route: "/credit-notes",
        keywords: ["notes", "credit", "credit note", "voucher"],
        description: "Manage credit notes",
      },
      {
        title: "Employee Schedule",
        route: "/schedule/manage",
        keywords: [
          "employee schedule",
          "schedule",
          "employee",
          "work log",
          "work",
          "task",
          "job schedule",
          "attendance",
          "calendar",
        ],
        description: "Create and manage employee work schedules",
      },
      {
        title: "Work Log",
        route: "/schedule/today",
        keywords: [
          "schedule",
          "employee",
          "work log",
          "work",
          "task",
          "job schedule",
          "attendance",
        ],
        description: "View and exports employees' work logs",
      },
      {
        title: "Leave Schedule",
        route: "/hr/leaves/employees",
        keywords: [
          "hr",
          "leave",
          "schedule",
          "leave schedule",
          "employee",
          "attendance",
        ],
        description: "Manage employees leave",
      },
      {
        title: "Leave Types",
        route: "/hr/leaves/types",
        keywords: ["leave", "leave type", "type", "leave schedule"],
        description: "Configure different categories of employee leave",
      },
      {
        title: "Employee Compliance",
        route: "/hr/employee/compliance",
        keywords: [
          "visa",
          "insurance",
          "iloe",
          "contract",
          "employee",
          "compliance",
          "work permit",
          "employee compliance",
          "residency",
          "hr",
        ],
        description: "Manage employees regulatory requirements",
      },
      {
        title: "Consultancies",
        route: "/consultancies/manage-consultancies",
        keywords: [
          "manage",
          "consultancies",
          "manage consultancies",
          "third party",
          "vendors",
        ],
        description:
          "Administrate third-party service providers and partnerships",
      },
      {
        title: "Resources",
        route: "/resources",
        keywords: ["resources", "study", "tutorial", "documents"],
        description:
          "Access training materials and organizational documentation",
      },
      {
        title: "Services",
        route: "/services",
        keywords: ["services", "service", "manage services"],
        description: "Manage our services",
      },
      {
        title: "Employees",
        route: "/employees",
        keywords: ["list", "employees", "employee", "manage"],
        description: "Manage employees",
      },
      {
        title: "Manage Regions",
        route: "/manage-regions",
        keywords: ["regions", "manage regions"],
        description: "Define and organize geographical operational zones",
      },
      {
        title: "Clients Regions",
        route: "/regions/companies",
        keywords: ["regions", "clients regions", "manage"],
        description: "Associate clients with specific geographical regions",
      },
      {
        title: "Employees Regions",
        route: "/regions/employees",
        keywords: ["regions", "employees regions", "manage"],
        description: "Manage employees' region",
      },
      {
        title: "Employees Notifications",
        route: "/employee-notifications",
        keywords: ["notifications", "employee notifications", "messages"],
        description: "View and manage employee-specific communication alerts",
      },
      {
        title: "Notifications",
        route: "/notifications",
        keywords: ["notifications", "messages"],
        description: "View notifications and alerts",
      },
      {
        title: "Generate Services",
        route: "/generate-services",
        keywords: [
          "generate services",
          "create services",
          "new services",
          "add services",
        ],
        description: "Generate new services for clients",
      },
      {
        title: "Today's Schedule",
        route: "/my-schedule/today",
        keywords: ["today", "today's schedule", "my today", "daily schedule"],
        description: "View today's personal schedule",
      },
      {
        title: "Schedule Overview",
        route: "/schedule/overview",
        keywords: [
          "overview",
          "schedule overview",
          "calendar overview",
          "schedule summary",
        ],
        description: "Overview of all employee schedules",
      },
      {
        title: "Leave Requests",
        route: "/hr/leaves/manage/requests",
        keywords: [
          "leave requests",
          "leave approval",
          "pending leaves",
          "hr requests",
        ],
        description: "Manage and approve employee leave requests",
      },
      {
        title: "Leave Overview",
        route: "/hr/leaves/employees/overview",
        keywords: [
          "leave overview",
          "leave status",
          "hr overview",
          "leave summary",
        ],
        description: "Overview of all employee leaves",
      },
      {
        title: "Leave Summary",
        route: "/hr/leaves/employees/summary",
        keywords: [
          "leave summary",
          "leave report",
          "hr summary",
          "leave statistics",
        ],
        description: "Summary and statistics of employee leaves",
      },
      {
        title: "Leave Types",
        route: "/hr/leaves/types",
        keywords: [
          "leave types",
          "leave categories",
          "hr leave types",
          "configure leaves",
        ],
        description: "Configure different types of leaves",
      },
      {
        title: "Holidays",
        route: "/hr/holidays",
        keywords: [
          "holidays",
          "public holidays",
          "hr holidays",
          "leave calendar",
        ],
        description: "Manage public holidays and company closures",
      },
      {
        title: "Resignations",
        route: "/hr/employee/compliance/resignation-request",
        keywords: [
          "resignation",
          "resignations",
          "employee resignation",
          "hr resignation",
        ],
        description: "Manage employee resignation requests",
      },
      {
        title: "Leads",
        route: "/marketing/leads",
        keywords: [
          "leads",
          "marketing leads",
          "potential clients",
          "sales leads",
        ],
        description: "Manage marketing leads and prospects",
      },
      {
        title: "Proposals",
        route: "/list-proposals",
        keywords: [
          "proposals",
          "client proposals",
          "marketing proposals",
          "sales proposals",
        ],
        description: "View and manage proposals",
      },
      {
        title: "Service Requests",
        route: "/service-requests/list",
        keywords: [
          "service requests",
          "new requests",
          "client requests",
          "marketing requests",
        ],
        description: "Manage incoming service requests",
      },
      {
        title: "Campaigns",
        route: "/campaigns/list",
        keywords: ["campaigns", "marketing campaigns", "promotions", "ads"],
        description: "Manage marketing campaigns",
      },
      {
        title: "Pending Proposals",
        route: "/pending-proposals",
        keywords: [
          "pending proposals",
          "proposals pending",
          "awaiting approval",
        ],
        description: "View pending proposals",
      },
      {
        title: "Internal Users",
        route: "/users/internal",
        keywords: [
          "internal users",
          "staff users",
          "employees users",
          "manage internal",
        ],
        description: "Manage internal system users",
      },
      {
        title: "External Users",
        route: "/users/external",
        keywords: [
          "external users",
          "client users",
          "customer users",
          "manage external",
        ],
        description: "Manage external / client users",
      },
      {
        title: "Manage Regions",
        route: "/regions/manage-regions",
        keywords: ["manage regions", "regions setup", "operational regions"],
        description: "Define and manage operational regions",
      },
      {
        title: "Resource Categories",
        route: "/resources/manage-categories",
        keywords: [
          "resource categories",
          "categories",
          "knowledge categories",
          "manage categories",
        ],
        description: "Manage categories for resources and documents",
      },
      {
        title: "Resources List",
        route: "/resources/list",
        keywords: [
          "resources list",
          "knowledge hub",
          "documents list",
          "training list",
        ],
        description: "Browse all available resources and documents",
      },
    ],
    admin: [
      {
        title: "Dashboard",
        route: "/home",
        keywords: ["home", "overview", "dashboard"],
        description: "Weekly and monthly overview of services",
      },
      {
        title: "Clients",
        route: "/companies",
        keywords: ["companies", "clients", "customers"],
        description: "Manage clients and their associated informatio",
      },
      {
        title: "Client Services",
        route: "/list-services",
        keywords: [
          "company services",
          "client services",
          "customer services",
          "list services",
          "services",
        ],
        description: "View and manage client services",
      },
      {
        title: "Invoices",
        route: "/invoices/all",
        keywords: ["invoices", "payment", "finance", "collection"],
        description:
          "List system-generated invoices with various filter options",
      },
      {
        title: "Pending Collection",
        route: "/invoices/pending-collection",
        keywords: ["invoices", "pending", "payment", "collection"],
        description: "List of invoices pending collection and notify clients",
      },
      {
        title: "Credit notes",
        route: "/credit-notes",
        keywords: ["notes", "credit", "credit note", "voucher"],
        description: "Manage credit notes",
      },
      {
        title: "My Schedule",
        route: "/my-schedule",
        keywords: [
          "my schedule",
          "schedule",
          "employee",
          "work log",
          "work",
          "task",
          "job schedule",
          "attendance",
        ],
        description: "View and manage personal work schedule",
      },
      {
        title: "Employee Schedule",
        route: "/schedule/manage",
        keywords: [
          "employee schedule",
          "schedule",
          "employee",
          "work log",
          "work",
          "task",
          "job schedule",
          "attendance",
          "calendar",
        ],
        description: "Create and manage employee work schedules",
      },
      {
        title: "Work Log",
        route: "/schedule/today",
        keywords: [
          "schedule",
          "employee",
          "work log",
          "work",
          "task",
          "job schedule",
          "attendance",
        ],
        description: "View and export employees' work logs",
      },
      {
        title: "Leave Schedule",
        route: "/hr/leaves/employees",
        keywords: [
          "hr",
          "leave",
          "schedule",
          "leave schedule",
          "employee",
          "attendance",
        ],
        description: "Manage employee leave",
      },
      {
        title: "Employee Compliance",
        route: "/hr/employee/compliance",
        keywords: [
          "visa",
          "insurance",
          "iloe",
          "contract",
          "employee",
          "compliance",
          "work permit",
          "employee compliance",
          "residency",
          "hr",
        ],
        description: "Manage employee regulatory requirements",
      },
      {
        title: "Resources",
        route: "/resources",
        keywords: ["resources", "study", "tutorial", "documents"],
        description:
          "Access training materials and organizational documentation",
      },
      {
        title: "Services",
        route: "/services",
        keywords: ["services", "service", "manage services"],
        description: "Manage our services",
      },
      {
        title: "Employees",
        route: "/employees",
        keywords: ["list", "employees", "employee", "manage"],
        description: "Manage employees",
      },
      {
        title: "Employees Notifications",
        route: "/employee-notifications",
        keywords: ["notifications", "employee notifications", "messages"],
        description: "View and manage employee-specific communication alerts",
      },
      {
        title: "Notifications",
        route: "/notifications",
        keywords: ["notifications", "messages"],
        description: "View notifications and alerts",
      },
    ],
    employee: [
      {
        title: "Dashboard",
        route: "/home",
        keywords: ["home", "overview", "dashboard"],
        description: "Weekly and monthly overview of assigned services",
      },
      {
        title: "Clients",
        route: "/companies",
        keywords: ["companies", "clients", "customers"],
        description: "View client information and associated details",
      },
      {
        title: "Client Services",
        route: "/list-services",
        keywords: [
          "company services",
          "client services",
          "customer services",
          "list services",
          "services",
        ],
        description: "View and manage client services",
      },
      {
        title: "My Schedule",
        route: "/my-schedule",
        keywords: [
          "my schedule",
          "schedule",
          "employee",
          "work log",
          "work",
          "task",
          "job schedule",
          "attendance",
        ],
        description: "View and manage personal work schedule",
      },
      {
        title: "Resources",
        route: "/resources",
        keywords: ["resources", "study", "tutorial", "documents"],
        description:
          "Access training materials and organizational documentation",
      },
      {
        title: "Notifications",
        route: "/notifications",
        keywords: ["notifications", "messages"],
        description: "View notifications and alerts",
      },
    ],
    proadmin: [
      {
        title: "Dashboard",
        route: "/home",
        keywords: ["home", "overview", "dashboard"],
        description: "Weekly and monthly overview of assigned services",
      },
      {
        title: "Clients",
        route: "/companies",
        keywords: ["companies", "clients", "customers"],
        description: "Manage clients and their associated informatio",
      },
      {
        title: "Client Services",
        route: "/list-services",
        keywords: [
          "company services",
          "client services",
          "customer services",
          "list services",
          "services",
        ],
        description: "View and manage client services",
      },
      {
        title: "Invoices",
        route: "/invoices/all",
        keywords: ["invoices", "payment", "finance", "collection"],
        description:
          "List system-generated invoices with various filter options",
      },
      {
        title: "Credit notes",
        route: "/credit-notes",
        keywords: ["notes", "credit", "credit note", "voucher"],
        description: "Manage credit note",
      },
      {
        title: "My Schedule",
        route: "/my-schedule",
        keywords: [
          "my schedule",
          "schedule",
          "employee",
          "work log",
          "work",
          "task",
          "job schedule",
          "attendance",
        ],
        description: "View and manage personal work schedule",
      },
      {
        title: "Resources",
        route: "/resources",
        keywords: ["resources", "study", "tutorial", "documents"],
        description: "Access training materials and operational documentation",
      },
      {
        title: "Notifications",
        route: "/notifications",
        keywords: ["notifications", "messages"],
        description: "View notifications and alerts",
      },
    ],
    accountingadmin: [
      {
        title: "Dashboard",
        route: "/home",
        keywords: ["home", "overview", "dashboard"],
        description: "Weekly and monthly overview of assigned services",
      },
      {
        title: "Clients",
        route: "/companies",
        keywords: ["companies", "clients", "customers"],
        description: "Manage clients and their associated information",
      },
      {
        title: "Client Services",
        route: "/list-services",
        keywords: [
          "company services",
          "client services",
          "customer services",
          "list services",
          "services",
        ],
        description: "View and manage client services",
      },
      {
        title: "Invoices",
        route: "/invoices/all",
        keywords: ["invoices", "payment", "finance", "collection"],
        description:
          "List system-generated invoices with various filter option",
      },
      {
        title: "Pending Invoices",
        route: "/invoices/services-without-invoice",
        keywords: ["invoices", "pending", "payment", "finance"],
        description: "Manage services without invoices",
      },
      {
        title: "Pending Collection",
        route: "/invoices/pending-collection",
        keywords: ["invoices", "pending", "payment", "collection"],
        description: "List of invoices pending collection and notify clients",
      },
      {
        title: "Credit notes",
        route: "/credit-notes",
        keywords: ["notes", "credit", "credit note", "voucher"],
        description: "Manage credit notes",
      },
      {
        title: "My Schedule",
        route: "/my-schedule",
        keywords: [
          "my schedule",
          "schedule",
          "employee",
          "work log",
          "work",
          "task",
          "job schedule",
          "attendance",
        ],
        description: "View and manage personal work schedule",
      },
      {
        title: "Resources",
        route: "/resources",
        keywords: ["resources", "study", "tutorial", "documents"],
        description:
          "Access training materials and organizational documentation",
      },
      {
        title: "Notifications",
        route: "/notifications",
        keywords: ["notifications", "messages"],
        description: "View notifications and alerts",
      },
    ],
    restrictedadmin: [
      {
        title: "Dashboard",
        route: "/home",
        keywords: ["home", "overview", "dashboard"],
        description: "Weekly and monthly overview of services",
      },
      {
        title: "Clients",
        route: "/companies",
        keywords: ["companies", "clients", "customers"],
        description: "Manage clients and their associated information",
      },
      {
        title: "Client Services",
        route: "/list-services",
        keywords: [
          "company services",
          "client services",
          "customer services",
          "list services",
          "services",
        ],
        description: "View and manage client services",
      },
      {
        title: "My Schedule",
        route: "/my-schedule",
        keywords: [
          "my schedule",
          "schedule",
          "employee",
          "work log",
          "work",
          "task",
          "job schedule",
          "attendance",
        ],
        description: "View and manage personal work schedule",
      },
      {
        title: "Employee Schedule",
        route: "/schedule/manage",
        keywords: [
          "employee schedule",
          "schedule",
          "employee",
          "work log",
          "work",
          "task",
          "job schedule",
          "attendance",
          "calendar",
        ],
        description: "Create and manage employee work schedules",
      },
      {
        title: "Work Log",
        route: "/schedule/today",
        keywords: [
          "schedule",
          "employee",
          "work log",
          "work",
          "task",
          "job schedule",
          "attendance",
        ],
        description: "View and exports employees' work logs",
      },
      {
        title: "Leave Schedule",
        route: "/hr/leaves/employees",
        keywords: [
          "hr",
          "leave",
          "schedule",
          "leave schedule",
          "employee",
          "attendance",
        ],
        description: "Manage employees leave",
      },
      {
        title: "Employee Compliance",
        route: "/hr/employee/compliance",
        keywords: [
          "visa",
          "insurance",
          "iloe",
          "contract",
          "employee",
          "compliance",
          "work permit",
          "employee compliance",
          "residency",
          "hr",
        ],
        description: "Manage employees regulatory requirements",
      },
      {
        title: "Resources",
        route: "/resources",
        keywords: ["resources", "study", "tutorial", "documents"],
        description:
          "Access training materials and organizational documentation",
      },
      {
        title: "Services",
        route: "/services",
        keywords: ["services", "service", "manage services"],
        description: "Manage our services",
      },
      {
        title: "Employees",
        route: "/employees",
        keywords: ["list", "employees", "employee", "manage"],
        description: "Access employee directory and basic profiles",
      },
      {
        title: "Employees Notifications",
        route: "/employee-notifications",
        keywords: ["notifications", "employee notifications", "messages"],
        description: "Manage employees",
      },
      {
        title: "Notifications",
        route: "/notifications",
        keywords: ["notifications", "messages"],
        description: "View notifications and alerts",
      },
    ],
    restrictedemployee: [
      {
        title: "Dashboard",
        route: "/home",
        keywords: ["home", "overview", "dashboard"],
        description: "Weekly and monthly overview of services",
      },
      {
        title: "Clients",
        route: "/companies",
        keywords: ["companies", "clients", "customers"],
        description: "Manage clients and their associated information",
      },
      {
        title: "Client Services",
        route: "/list-services",
        keywords: [
          "company services",
          "client services",
          "customer services",
          "list services",
          "services",
        ],
        description: "View and manage client services",
      },
      {
        title: "My Schedule",
        route: "/my-schedule",
        keywords: [
          "my schedule",
          "schedule",
          "employee",
          "work log",
          "work",
          "task",
          "job schedule",
          "attendance",
        ],
        description: "View and manage personal work schedule",
      },
      {
        title: "Resources",
        route: "/resources",
        keywords: ["resources", "study", "tutorial", "documents"],
        description:
          "Access training materials and organizational documentation",
      },
      {
        title: "Notifications",
        route: "/notifications",
        keywords: ["notifications", "messages"],
        description: "View notifications and alerts",
      },
    ],
  };

  private searchData: SearchItem[] = [];

  constructor(
    private router: Router,
    private authService: AuthService,
  ) {
    const user: User | undefined = this.authService.getUser();
    const role = user?.role?.toLowerCase() ?? "user";

    // Assign the search data based on the user's role
    this.searchData = this.roleBasedSearchData[role] ?? [];
  }

  search(query: string): SearchItem[] {
    if (!query) return [];
    const lowerQuery = query.toLowerCase();
    return this.searchData.filter(
      (item) =>
        item.title.toLowerCase().includes(lowerQuery) ||
        item.keywords?.some((kw) => kw.includes(lowerQuery)),
    );
  }

  navigateToResult(result: SearchItem): void {
    this.router.navigateByUrl(result.route);
  }
}
