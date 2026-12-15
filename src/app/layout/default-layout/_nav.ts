import { INavData } from "@coreui/angular";

export const navItemsForSuperAdmin: INavData[] = [
  {
    name: "Home",
    url: "/home",
    iconComponent: { name: "cil-home" },
    class: "custom-sidebar-link",
  },
  {
    name: "Clients & Services",
    iconComponent: { name: "cil-building" },
    children: [
      {
        name: "Service Analytics",
        url: "/employees/analytics",
        icon: "nav-icon-bullet",
      },
      { name: "Clients", url: "/companies", icon: "nav-icon-bullet" },
      { name: "Services", url: "/list-services", icon: "nav-icon-bullet" },
      {
        name: "Generate Services",
        url: "/generate-services",
        icon: "nav-icon-bullet",
      },
      {
        name: "Consultancies",
        url: "/consultancies/manage-consultancies",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Invoices",
    iconComponent: { name: "cil-notes" },
    children: [
      {
        name: "Dashboard",
        url: "/invoices/dashboard",
        icon: "nav-icon-bullet",
      },
      { name: "All", url: "/invoices/all", icon: "nav-icon-bullet" },
      {
        name: "Pending Invoicing",
        url: "/invoices/services-without-invoice",
        icon: "nav-icon-bullet",
      },
      {
        name: "Marked as Completed",
        url: "/invoices/services-with-completed-invoice",
        icon: "nav-icon-bullet",
      },
      {
        name: "Pending Collection",
        url: "/invoices/pending-collection",
        icon: "nav-icon-bullet",
      },
      {
        name: "Credit Notes",
        url: "/invoices/credit-notes",
        icon: "nav-icon-bullet",
      },
      {
        name: "Receipt Generation",
        url: "/invoices/receipt-generation",
        icon: "nav-icon-bullet",
      },
      {
        name: "Invoice Edit Requests",
        url: "/invoices/invoice-edit-requests",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Schedule",
    iconComponent: { name: "cil-calendar" },
    children: [
      {
        name: "Today's Schedule",
        url: "/my-schedule/today",
        icon: "nav-icon-bullet",
      },
      {
        name: "Availability",
        url: "/employee-availability",
        icon: "nav-icon-bullet",
      },
      {
        name: "Employee's Schedule",
        icon: "nav-icon-bullet",
        children: [
          {
            name: "Schedule",
            url: "/schedule/manage",
            icon: "nav-icon-bullet",
          },
          {
            name: "Availability Overview",
            url: "/schedule/overview",
            icon: "nav-icon-bullet",
          },
          { name: "Work Log", url: "/schedule/today", icon: "nav-icon-bullet" },
        ],
      },
    ],
  },
  {
    name: "HR",
    iconComponent: { name: "cil-calendar-check" },
    children: [
      {
        name: "Leave Requests",
        url: "/hr/leaves/manage/requests",
        icon: "nav-icon-bullet",
        badge: {
          color: "danger",
          text: "",
        },
      },
      {
        name: "Leave Overview",
        url: "/hr/leaves/employees/overview",
        icon: "nav-icon-bullet",
      },
      {
        name: "Leave Summary",
        url: "/hr/leaves/employees/summary",
        icon: "nav-icon-bullet",
      },
      {
        name: "Payroll",
        url: "/hr/payroll",
        icon: "nav-icon-bullet",
      },
      {
        name: "Resignations",
        url: "/hr/employee/compliance/resignation-request",
        icon: "nav-icon-bullet",
      },
      {
        name: "Holidays",
        url: "/hr/holidays",
        icon: "nav-icon-bullet",
      },
    ],
    badge: {
      color: "danger",
      text: "",
      class: "nav-badge",
    },
  },
  {
    name: "Marketing",
    iconComponent: { name: "cil-chart-line" },
    children: [
      {
        name: "Dashboard",
        url: "/marketing/home",
        icon: "nav-icon-bullet",
      },
      {
        name: "Leads",
        url: "/marketing/leads",
        icon: "nav-icon-bullet",
      },
      {
        name: "Proposals",
        url: "/marketing/proposals",
        icon: "nav-icon-bullet",
      },
      {
        name: "Campaigns",
        url: "/campaigns/list",
        icon: "nav-icon-bullet",
      },
      {
        name: "Pending Proposals",
        url: "/pending-proposals",
        icon: "nav-icon-bullet",
      },
      {
        name: "Leads Discovery",
        url: "/marketing/leads-discovery",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Employees",
    iconComponent: { name: "cil-people" },
    children: [
      {
        name: "Manage",
        url: "/employees/list",
        icon: "nav-icon-bullet",
      },
      {
        name: "Notifications",
        url: "/employee-notifications",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Users",
    iconComponent: { name: "cil-people" },
    children: [
      {
        name: "Internal",
        url: "/users/internal",
        icon: "nav-icon-bullet",
      },
      {
        name: "External",
        url: "/users/external",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Settings",
    iconComponent: { name: "cil-settings" },
    children: [
      {
        name: "Branding",
        url: "/settings/branding",
        icon: "nav-icon-bullet",
      },
      {
        name: "Regions",
        icon: "nav-icon-bullet",
        children: [
          {
            name: "Manage Regions",
            url: "/regions/manage-regions",
            icon: "nav-icon-bullet",
          },
          {
            name: "Clients Region",
            url: "/regions/companies",
            icon: "nav-icon-bullet",
          },
          {
            name: "Employees Region",
            url: "/regions/employees",
            icon: "nav-icon-bullet",
          },
        ],
      },
      {
        name: "Services",
        url: "/services",
        icon: "nav-icon-bullet",
      },
      {
        name: "Questionnaire",
        url: "/questionnaire-templates",
        icon: "nav-icon-bullet",
      },
      {
        name: "Leave Types",
        url: "/hr/leaves/types",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Resources",
    iconComponent: { name: "cil-education" },
    children: [
      {
        name: "Resources",
        url: "/resources/list",
        icon: "nav-icon-bullet",
      },
      {
        name: "Resource Categories",
        url: "/resources/manage-categories",
        icon: "nav-icon-bullet",
      },
    ],
  },
  //docman integrations
  {
    name: "Docman",
    iconComponent: { name: "cil-sync" },
    children: [
      {
        name: "Company Sync",
        url: "/docman-integrations/sync-companies",
        icon: "nav-icon-bullet",
      },
      {
        name: "Services Sync",
        url: "/docman-integrations/sync-services",
        icon: "nav-icon-bullet",
      },
      {
        name: "Users Sync",
        url: "/docman-integrations/sync-users",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Tally",
    iconComponent: { name: "cil-calculator" },
    children: [
      {
        name: "Reconcile",
        url: "/tally/reconcile",
        icon: "nav-icon-bullet",
      },
      {
        name: "Vouchers",
        url: "/tally/vouchers",
        icon: "nav-icon-bullet",
      },
      {
        name: "Settings",
        url: "/tally/settings",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Help",
    url: "/help",
    iconComponent: { name: "cil-description" },
    children: [
      {
        name: "User Guide",
        url: "/help/user-guide",
        icon: "nav-icon-bullet",
      },
      {
        name: "Deployment Checklist",
        url: "/settings/deployment-checklist",
        icon: "nav-icon-bullet",
      },
    ],
  },
];

export const navItemsForAdmin: INavData[] = [
  {
    name: "Home",
    url: "/home",
    iconComponent: { name: "cil-home" },
  },
  {
    name: "Clients & Services",
    iconComponent: { name: "cil-building" },
    children: [
      {
        name: "Service Analytics",
        url: "/employees/analytics",
        icon: "nav-icon-bullet",
      },
      { name: "Clients", url: "/companies", icon: "nav-icon-bullet" },
      { name: "Services", url: "/list-services", icon: "nav-icon-bullet" },
      {
        name: "Generate Services",
        url: "/generate-services",
        icon: "nav-icon-bullet",
      },
      {
        name: "Consultancies",
        url: "/consultancies/manage-consultancies",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Invoices",
    iconComponent: { name: "cil-notes" },
    children: [
      {
        name: "All",
        url: "/invoices/all",
        icon: "nav-icon-bullet",
      },
      {
        name: "Pending Collection",
        url: "/invoices/pending-collection",
        icon: "nav-icon-bullet",
      },
      {
        name: "Credit Notes",
        url: "/credit-notes",
        icon: "nav-icon-bullet",
      },
    ],
  },

  {
    name: "Schedule",
    iconComponent: { name: "cil-calendar" },
    children: [
      {
        name: "Today's Schedule",
        url: "/my-schedule/today",
        icon: "nav-icon-bullet",
      },
      {
        name: "Availability",
        url: "/employee-availability",
        icon: "nav-icon-bullet",
      },
      {
        name: "Manage Schedule",
        url: "/my-schedule/manage",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Employee's Schedule",
    iconComponent: { name: "cil-calendar" },
    children: [
      {
        name: "Schedule",
        url: "/schedule/manage",
        icon: "nav-icon-bullet",
      },
      {
        name: "Availability Overview",
        url: "/schedule/overview",
        icon: "nav-icon-bullet",
      },
      {
        name: "Work Log",
        url: "/schedule/today",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "HR",
    iconComponent: { name: "cil-calendar-check" },
    children: [
      {
        name: "Leave Requests ",
        url: "/hr/leaves/manage/requests",
        icon: "nav-icon-bullet",
      },
      {
        name: "Request Leave",
        url: "/hr/leaves/employees",
        icon: "nav-icon-bullet",
      },
      {
        name: "Leave Overview",
        url: "/hr/leaves/employees/overview",
        icon: "nav-icon-bullet",
      },
      {
        name: "Leave Summary",
        url: "/hr/leaves/employees/summary",
        icon: "nav-icon-bullet",
      },
      {
        name: "Resignation",
        url: "/hr/employee/compliance/resignation",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Marketing",
    iconComponent: { name: "cil-chart-line" },
    children: [
      {
        name: "Leads",
        url: "/marketing/leads",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Generate Services",
    url: "/generate-services",
    iconComponent: { name: "cib-when-i-work" },
  },
  {
    name: "Users",
    iconComponent: { name: "cil-people" },
    children: [
      {
        name: "Internal",
        url: "/users/internal",
        icon: "nav-icon-bullet",
      },
      {
        name: "External",
        url: "/users/external",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Resources",
    iconComponent: { name: "cil-education" },
    children: [
      {
        name: "Resources",
        url: "/resources/list",
        icon: "nav-icon-bullet",
      },
      {
        name: "Resource Categories",
        url: "/resources/manage-categories",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Services",
    url: "/services",
    iconComponent: { name: "cib-when-i-work" },
  },
  {
    name: "Employees",
    iconComponent: { name: "cil-people" },
    children: [
      {
        name: "Manage",
        url: "/employees/list",
        icon: "nav-icon-bullet",
      },
      {
        name: "Transfer Services",
        url: "/employees/transfer-services",
        icon: "nav-icon-bullet",
      },
      {
        name: "Notifications",
        url: "/employee-notifications",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "User Guide",
    url: "/help/user-guide",
    iconComponent: { name: "cil-description" },
  },
];

export const navItemsForUser: INavData[] = [
  {
    name: "Home",
    url: "/page500",
    iconComponent: { name: "cil-home" },
  },
];

export const navItemsForEmployee: INavData[] = [
  {
    name: "Home",
    url: "/home",
    iconComponent: { name: "cil-home" },
  },
  {
    name: "Clients",
    url: "/companies",
    iconComponent: { name: "cil-building" },
  },
  {
    name: "Client Services",
    url: "/list-services",
    iconComponent: { name: "cib-when-i-work" },
  },
  {
    name: "Service Analytics",
    url: "/employees/analytics",
    iconComponent: { name: "cil-chart" },
  },
  {
    name: "Schedule",
    iconComponent: { name: "cil-calendar" },
    children: [
      {
        name: "Today's Schedule",
        url: "/my-schedule/today",
        icon: "nav-icon-bullet",
      },
      {
        name: "Manage Schedule",
        url: "/my-schedule/manage",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Resources",
    url: "/resources/list",
    iconComponent: { name: "cil-education" },
  },
  {
    name: "HR",
    iconComponent: { name: "cil-calendar-check" },
    children: [
      {
        name: "Request Leave",
        url: "/hr/leaves/employees",
        icon: "nav-icon-bullet",
      },
      {
        name: "Resignation",
        url: "/hr/employee/compliance/resignation",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Users",
    iconComponent: { name: "cil-people" },
    children: [
      {
        name: "Internal",
        url: "/users/internal",
        icon: "nav-icon-bullet",
      },
      {
        name: "External",
        url: "/users/external",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "User Guide",
    url: "/help/user-guide",
    iconComponent: { name: "cil-description" },
  },
];

export const navItemsForReviewAdmin: INavData[] = [
  {
    name: "Home",
    url: "/home",
    iconComponent: { name: "cil-home" },
  },
  {
    name: "Clients",
    url: "/companies",
    iconComponent: { name: "cil-building" },
  },
  {
    name: "Client Services",
    url: "/list-services",
    iconComponent: { name: "cib-when-i-work" },
  },
  {
    name: "In Review Services",
    url: "/services-in-review",
    iconComponent: { name: "cib-when-i-work" },
  },
  {
    name: "Schedule",
    iconComponent: { name: "cil-calendar" },
    children: [
      {
        name: "Today's Schedule",
        url: "/my-schedule/today",
        icon: "nav-icon-bullet",
      },
      {
        name: "Manage Schedule",
        url: "/my-schedule/manage",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Resources",
    url: "/resources/list",
    iconComponent: { name: "cil-education" },
  },
  {
    name: "HR",
    iconComponent: { name: "cil-calendar-check" },
    children: [
      {
        name: "Request Leave",
        url: "/hr/leaves/employees",
        icon: "nav-icon-bullet",
      },
      {
        name: "Resignation",
        url: "/hr/employee/compliance/resignation",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "User Guide",
    url: "/help/user-guide",
    iconComponent: { name: "cil-description" },
  },
];

export const navItemsForAccountingAdmin: INavData[] = [
  {
    name: "Home",
    url: "/home",
    iconComponent: { name: "cil-home" },
  },
  {
    name: "Clients",
    url: "/companies",
    iconComponent: { name: "cil-building" },
  },
  {
    name: "Client Services",
    url: "/list-services",
    iconComponent: { name: "cib-when-i-work" },
  },
  {
    name: "Service Analytics",
    url: "/employees/analytics",
    iconComponent: { name: "cil-chart" },
  },
  {
    name: "Invoices",
    iconComponent: { name: "cil-notes" },
    children: [
      {
        name: "Dashboard",
        url: "/invoices/dashboard",
        icon: "nav-icon-bullet",
      },
      {
        name: "All",
        url: "/invoices/all",
        icon: "nav-icon-bullet",
      },
      {
        name: "Pending Invoicing",
        url: "/invoices/services-without-invoice",
        icon: "nav-icon-bullet",
      },
      {
        name: "Pending Collection",
        url: "/invoices/pending-collection",
        icon: "nav-icon-bullet",
      },
      {
        name: "Receipt Generation",
        url: "/invoices/receipt-generation",
        icon: "nav-icon-bullet",
      },
      {
        name: "Credit Notes",
        url: "/credit-notes",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Proposals",
    url: "/list-proposals",
    iconComponent: { name: "cil-notes" },
  },
  {
    name: "Schedule",
    iconComponent: { name: "cil-calendar" },
    children: [
      {
        name: "Today's Schedule",
        url: "/my-schedule/today",
        icon: "nav-icon-bullet",
      },
      {
        name: "Manage Schedule",
        url: "/my-schedule/manage",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Employee's Schedule",
    iconComponent: { name: "cil-calendar" },
    children: [
      {
        name: "Schedule",
        url: "/schedule/manage",
        icon: "nav-icon-bullet",
      },
      {
        name: "Availability Overview",
        url: "/schedule/overview",
        icon: "nav-icon-bullet",
      },
      {
        name: "Work Log",
        url: "/schedule/today",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Consultancies",
    url: "/consultancies/manage-consultancies",
    iconComponent: { name: "cil-building" },
  },
  {
    name: "Marketing",
    iconComponent: { name: "cil-chart-line" },
    children: [
      {
        name: "Leads",
        url: "/marketing/leads",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Users",
    iconComponent: { name: "cil-people" },
    children: [
      {
        name: "Internal",
        url: "/users/internal",
        icon: "nav-icon-bullet",
      },
      {
        name: "External",
        url: "/users/external",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Resources",
    url: "/resources/list",
    iconComponent: { name: "cil-education" },
  },
  {
    name: "HR",
    iconComponent: { name: "cil-calendar-check" },
    children: [
      {
        name: "Request Leave",
        url: "/hr/leaves/employees",
        icon: "nav-icon-bullet",
      },
      {
        name: "Resignation",
        url: "/hr/employee/compliance/resignation",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Tally",
    iconComponent: { name: "cil-calculator" },
    children: [
      {
        name: "Reconcile",
        url: "/tally/reconcile",
        icon: "nav-icon-bullet",
      },
      {
        name: "Vouchers",
        url: "/tally/vouchers",
        icon: "nav-icon-bullet",
      },
      {
        name: "Settings",
        url: "/tally/settings",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "User Guide",
    url: "/help/user-guide",
    iconComponent: { name: "cil-description" },
  },
];

export const navItemsForPROAdmin: INavData[] = [
  {
    name: "Home",
    url: "/home",
    iconComponent: { name: "cil-home" },
  },
  {
    name: "Clients",
    url: "/companies",
    iconComponent: { name: "cil-building" },
  },
  {
    name: "Client Services",
    url: "/list-services",
    iconComponent: { name: "cib-when-i-work" },
  },
  {
    name: "Service Analytics",
    url: "/employees/analytics",
    iconComponent: { name: "cil-chart" },
  },
  {
    name: "Invoices",
    iconComponent: { name: "cil-notes" },
    children: [
      {
        name: "Dashboard",
        url: "/invoices/dashboard",
        icon: "nav-icon-bullet",
      },
      {
        name: "All",
        url: "/invoices/all",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Proposals",
    url: "/list-proposals",
    iconComponent: { name: "cil-notes" },
  },
  {
    name: "Credit Notes",
    url: "/credit-notes",
    iconComponent: { name: "cil-description" },
  },
  {
    name: "Schedule",
    iconComponent: { name: "cil-calendar" },
    children: [
      {
        name: "Today's Schedule",
        url: "/my-schedule/today",
        icon: "nav-icon-bullet",
      },
      {
        name: "Manage Schedule",
        url: "/my-schedule/manage",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Consultancies",
    url: "/consultancies/manage-consultancies",
    iconComponent: { name: "cil-building" },
  },
  {
    name: "Marketing",
    iconComponent: { name: "cil-chart-line" },
    children: [
      {
        name: "Leads",
        url: "/marketing/leads",
        icon: "nav-icon-bullet",
      },
      {
        name: "Campaigns",
        url: "/campaigns/list",
        icon: "nav-icon-bullet",
      },
      {
        name: "Pending Proposals",
        url: "/pending-proposals",
        icon: "nav-icon-bullet",
      },
      {
        name: "Leads Discovery",
        url: "/marketing/leads-discovery",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Users",
    iconComponent: { name: "cil-people" },
    children: [
      {
        name: "Internal",
        url: "/users/internal",
        icon: "nav-icon-bullet",
      },
      {
        name: "External",
        url: "/users/external",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Resources",
    url: "/resources/list",
    iconComponent: { name: "cil-education" },
  },
  {
    name: "HR",
    iconComponent: { name: "cil-calendar-check" },
    children: [
      {
        name: "Request Leave",
        url: "/hr/leaves/employees",
        icon: "nav-icon-bullet",
      },
      {
        name: "Resignation",
        url: "/hr/employee/compliance/resignation",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Questionnaire",
    url: "/questionnaire-templates",
    iconComponent: { name: "cil-list" },
  },
  {
    name: "User Guide",
    url: "/help/user-guide",
    iconComponent: { name: "cil-description" },
  },
];

export const navItemsForRestrictedAdmin: INavData[] = [
  {
    name: "Home",
    url: "/home",
    iconComponent: { name: "cil-home" },
  },
  {
    name: "Clients & Services",
    iconComponent: { name: "cil-building" },
    children: [
      {
        name: "Service Analytics",
        url: "/employees/analytics",
        icon: "nav-icon-bullet",
      },
      { name: "Clients", url: "/companies", icon: "nav-icon-bullet" },
      { name: "Services", url: "/list-services", icon: "nav-icon-bullet" },
      {
        name: "Generate Services",
        url: "/generate-services",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Schedule",
    iconComponent: { name: "cil-calendar" },
    children: [
      {
        name: "Today's Schedule",
        url: "/my-schedule/today",
        icon: "nav-icon-bullet",
      },
      {
        name: "Availability",
        url: "/employee-availability",
        icon: "nav-icon-bullet",
      },
      {
        name: "Manage Schedule",
        url: "/my-schedule/manage",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Employee's Schedule",
    iconComponent: { name: "cil-calendar" },
    children: [
      {
        name: "Schedule",
        url: "/schedule/manage",
        icon: "nav-icon-bullet",
      },
      {
        name: "Availability Overview",
        url: "/schedule/overview",
        icon: "nav-icon-bullet",
      },
      {
        name: "Work Log",
        url: "/schedule/today",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "HR",
    iconComponent: { name: "cil-calendar-check" },
    children: [
      {
        name: "Leave Requests ",
        url: "/hr/leaves/manage/requests",
        icon: "nav-icon-bullet",
      },
      {
        name: "Request Leave",
        url: "/hr/leaves/employees",
        icon: "nav-icon-bullet",
      },
      {
        name: "Leave Overview",
        url: "/hr/leaves/employees/overview",
        icon: "nav-icon-bullet",
      },
      {
        name: "Leave Summary",
        url: "/hr/leaves/employees/summary",
        icon: "nav-icon-bullet",
      },
      {
        name: "Payroll",
        url: "/hr/payroll",
        icon: "nav-icon-bullet",
      },
      {
        name: "Employee Resignations",
        url: "/hr/employee/compliance/resignation-request",
        icon: "nav-icon-bullet",
      },
      {
        name: "Resignation",
        url: "/hr/employee/compliance/resignation",
        icon: "nav-icon-bullet",
      },
      {
        name: "Bank Details",
        url: "/hr/employee/employee-bank-details",
        icon: "nav-icon-cricle",
      },
    ],
  },
  {
    name: "Users",
    iconComponent: { name: "cil-people" },
    children: [
      {
        name: "Internal",
        url: "/users/internal",
        icon: "nav-icon-bullet",
      },
      {
        name: "External",
        url: "/users/external",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Resources",
    iconComponent: { name: "cil-education" },
    children: [
      {
        name: "Resources",
        url: "/resources/list",
        icon: "nav-icon-bullet",
      },
      {
        name: "Resource Categories",
        url: "/resources/manage-categories",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Services",
    url: "/services",
    iconComponent: { name: "cib-when-i-work" },
  },
  {
    name: "Employees",
    iconComponent: { name: "cil-people" },
    children: [
      {
        name: "Manage",
        url: "/employees/list",
        icon: "nav-icon-bullet",
      },

      {
        name: "Transfer Services",
        url: "/employees/transfer-services",
        icon: "nav-icon-bullet",
      },
      {
        name: "Notifications",
        url: "/employee-notifications",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "User Guide",
    url: "/help/user-guide",
    iconComponent: { name: "cil-description" },
  },
];

export const navItemsForRestrictedEmployee: INavData[] = [
  {
    name: "Home",
    url: "/home",
    iconComponent: { name: "cil-home" },
  },
  {
    name: "Clients",
    url: "/companies",
    iconComponent: { name: "cil-building" },
  },
  {
    name: "Client Services",
    url: "/list-services",
    iconComponent: { name: "cib-when-i-work" },
  },
  {
    name: "Service Analytics",
    url: "/employees/analytics",
    iconComponent: { name: "cil-chart" },
  },
  {
    name: "Schedule",
    iconComponent: { name: "cil-calendar" },
    children: [
      {
        name: "Today's Schedule",
        url: "/my-schedule/today",
        icon: "nav-icon-bullet",
      },
      {
        name: "Manage Schedule",
        url: "/my-schedule/manage",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Users",
    iconComponent: { name: "cil-people" },
    children: [
      {
        name: "Internal",
        url: "/users/internal",
        icon: "nav-icon-bullet",
      },
      {
        name: "External",
        url: "/users/external",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Resources",
    url: "/resources/list",
    iconComponent: { name: "cil-education" },
  },
  {
    name: "HR",
    iconComponent: { name: "cil-calendar-check" },
    children: [
      {
        name: "Request Leave",
        url: "/hr/leaves/employees",
        icon: "nav-icon-bullet",
      },
      {
        name: "Resignation",
        url: "/hr/employee/compliance/resignation",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "User Guide",
    url: "/help/user-guide",
    iconComponent: { name: "cil-description" },
  },
];

export const navItemsForHRANDMarketingAdmin: INavData[] = [
  {
    name: "Home",
    url: "/marketing/home",
    iconComponent: { name: "cil-home" },
    class: "custom-sidebar-link",
  },
  {
    name: "Clients & Services",
    iconComponent: { name: "cil-building" },
    children: [
      { name: "Clients", url: "/companies", icon: "nav-icon-bullet" },
      { name: "Services", url: "/list-services", icon: "nav-icon-bullet" },
      {
        name: "Generate Services",
        url: "/generate-services",
        icon: "nav-icon-bullet",
      },
      {
        name: "Consultancies",
        url: "/consultancies/manage-consultancies",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Proposals",
    url: "/list-proposals",
    iconComponent: { name: "cil-notes" },
  },
  {
    name: "HR",
    iconComponent: { name: "cil-calendar-check" },
    children: [
      {
        name: "Leave Requests",
        url: "/hr/leaves/manage/requests",
        icon: "nav-icon-bullet",
        badge: {
          color: "danger",
          text: "",
        },
      },
      {
        name: "Leave Overview",
        url: "/hr/leaves/employees/overview",
        icon: "nav-icon-bullet",
      },
      {
        name: "Leave Summary",
        url: "/hr/leaves/employees/summary",
        icon: "nav-icon-bullet",
      },
      {
        name: "Employees",
        url: "",
        icon: "nav-icon-bullet",
        children: [
          {
            name: "Manage",
            url: "/employees/list",
            icon: "nav-icon-cricle",
          },
          {
            name: "Resignations",
            url: "/hr/employee/compliance/resignation-request",
            icon: "nav-icon-cricle",
          },
        ],
      },
      {
        name: "Holidays",
        url: "/hr/holidays",
        icon: "nav-icon-bullet",
      },
    ],
    badge: {
      color: "danger",
      text: "",
      class: "nav-badge",
    },
  },
  {
    name: "Invoices",
    iconComponent: { name: "cil-notes" },
    children: [
      { name: "All", url: "/invoices/all", icon: "nav-icon-bullet" },
      {
        name: "Pending Invoicing",
        url: "/invoices/services-without-invoice",
        icon: "nav-icon-bullet",
      },
      {
        name: "Marked as Completed",
        url: "/invoices/services-with-completed-invoice",
        icon: "nav-icon-bullet",
      },
      {
        name: "Pending Collection",
        url: "/invoices/pending-collection",
        icon: "nav-icon-bullet",
      },
      {
        name: "Credit Notes",
        url: "/credit-notes",
        icon: "nav-icon-bullet",
      },
      {
        name: "Receipt Generation",
        url: "/invoices/receipt-generation",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Schedule",
    iconComponent: { name: "cil-calendar" },
    children: [
      {
        name: "Today's Schedule",
        url: "/my-schedule/today",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Marketing",
    iconComponent: { name: "cil-chart-line" },
    children: [
      {
        name: "Leads",
        url: "/marketing/leads",
        icon: "nav-icon-bullet",
      },
      {
        name: "Campaigns",
        url: "/campaigns/list",
        icon: "nav-icon-bullet",
      },
      {
        name: "Pending Proposals",
        url: "/pending-proposals",
        icon: "nav-icon-bullet",
      },
      {
        name: "Questionnaire",
        url: "/questionnaire-templates",
        icon: "nav-icon-bullet",
      },
      {
        name: "Leads Discovery",
        url: "/marketing/leads-discovery",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Users",
    iconComponent: { name: "cil-people" },
    children: [
      {
        name: "Internal",
        url: "/users/internal",
        icon: "nav-icon-bullet",
      },
      {
        name: "External",
        url: "/users/external",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Resources",
    iconComponent: { name: "cil-education" },
    children: [
      {
        name: "Resources",
        url: "/resources/list",
        icon: "nav-icon-bullet",
      },
      {
        name: "Resource Categories",
        url: "/resources/manage-categories",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "User Guide",
    url: "/help/user-guide",
    iconComponent: { name: "cil-description" },
  },
];

export const navItemsForMarketingAdmin: INavData[] = [
  {
    name: "Home",
    url: "/marketing/home",
    iconComponent: { name: "cil-home" },
    class: "custom-sidebar-link",
  },
  {
    name: "Proposals",
    url: "/list-proposals",
    iconComponent: { name: "cil-notes" },
  },
  {
    name: "Marketing",
    iconComponent: { name: "cil-chart-line" },
    children: [
      {
        name: "Leads",
        url: "/marketing/leads",
        icon: "nav-icon-bullet",
      },
      {
        name: "Leads Discovery",
        url: "/marketing/leads-discovery",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "Resources",
    iconComponent: { name: "cil-education" },
    children: [
      {
        name: "Resources",
        url: "/resources/list",
        icon: "nav-icon-bullet",
      },
      {
        name: "Resource Categories",
        url: "/resources/manage-categories",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "HR",
    iconComponent: { name: "cil-calendar-check" },
    children: [
      {
        name: "Request Leave",
        url: "/hr/leaves/employees",
        icon: "nav-icon-bullet",
      },
      {
        name: "Resignation",
        url: "/hr/employee/compliance/resignation",
        icon: "nav-icon-bullet",
      },
    ],
  },
  {
    name: "User Guide",
    url: "/help/user-guide",
    iconComponent: { name: "cil-description" },
  },
];
