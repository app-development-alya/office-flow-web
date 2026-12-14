import { Component } from "@angular/core";
import { DashboardService } from "./dashboard.service";
import { CompanyService, Pagination } from "../../model/company-service";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { CommonModule, NgIf } from "@angular/common";
import {
  ColComponent,
  RowComponent,
  WidgetStatEComponent,
} from "@coreui/angular";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatTableModule } from "@angular/material/table";
import { MatInputModule } from "@angular/material/input";
import { MatCardModule } from "@angular/material/card";
import { Dashboard } from "../../model/dashboard";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { Employee } from "../../model/employe";
import { MatSelectModule } from "@angular/material/select";
import { MatGridListModule } from "@angular/material/grid-list";
import { Router } from "@angular/router";
import { AuthService } from "../auth/auth.service";
import { toUser } from "../../model/user";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { FcmService } from "../../../app/common/fcm-service";
import { CustomReuseStrategy } from "../../common/route-reuse-strategy";
import { EventBusService } from "../../../app/common/event-bus-service";
import { InvoiceInsightsResponse } from "../../model/invoice-insight";
import { ChartData, ChartOptions } from "chart.js"; // Import from chart.js
import { BaseChartDirective } from "ng2-charts";
import { Chart, registerables } from "chart.js"; // ✅ Import Chart.js
import { ServiceInsightsResponse } from "../../../app/model/service-insight";
import { FormsModule } from "@angular/forms";
import { IconModule } from "@coreui/icons-angular";
import { MatIconModule } from "@angular/material/icon";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { LeaveInsightsResponse } from "../../model/leave-insight";
import { BirthdayRemainderComponent } from "../birthday-wish/birthday-remainder/birthday-remainder.component";
import { state } from "@angular/animations";

Chart.register(...registerables);
const noDataPlugin = {
  id: "noData",
  afterDraw: (chart: Chart) => {
    const hasData = chart.data.datasets.some(
      (ds) =>
        Array.isArray(ds.data) && ds.data.some((v) => v !== 0 && v !== null),
    );

    if (!hasData) {
      const ctx = chart.ctx;
      const { width, height } = chart;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = "16px sans-serif";
      ctx.fillStyle = "#999";
      ctx.fillText("No Data Available", width / 2, height / 2);
      ctx.restore();
    }
  },
};

Chart.register(noDataPlugin);
@Component({
  selector: "app-home",
  templateUrl: "./home.component.html",
  styleUrls: ["./home.component.scss"],
  imports: [
    ColComponent,
    RowComponent,
    WidgetStatEComponent,
    NgIf,
    MatFormFieldModule,
    MatDatepickerModule,
    MatTableModule,
    CommonModule,
    MatInputModule,
    MatCardModule,
    NgbAlertModule,
    MatProgressBarModule,
    MatSelectModule,
    MatGridListModule,
    MatPaginatorModule,
    BaseChartDirective,
    FormsModule,
    IconModule,
    MatIconModule,
    MatProgressSpinnerModule,
    BirthdayRemainderComponent,
  ],
  standalone: true,
})
export class HomeComponent {
  selectedDateForEmployee?: Date | null = null;
  servicesByEmployee: CompanyService[] = [];
  selectedDateForCategory?: Date | null = null;
  servicesByCategory: CompanyService[] = [];
  employees: Employee[] = [];

  stats?: Dashboard = {};
  inReviewStats?: Dashboard = {};
  noReportsStats?: {
    numberOfFinancialAuditServicesWithoutReports?: number;
    numberOfAllServicesWithoutReports?: number;
  } = {
    numberOfFinancialAuditServicesWithoutReports: 0,
    numberOfAllServicesWithoutReports: 0,
  };

  selctedEmployee?: string;
  isLoading = false;
  alertMessage: string | null = null;

  role: string | null = null;
  employeeId: string | null = "-1";

  invoiceInsights: InvoiceInsightsResponse | null = null;
  serviceInsights: ServiceInsightsResponse | null = null;
  leaveInsights: LeaveInsightsResponse | null = null;

  monthWiseChartData: ChartData<"bar"> = { labels: [], datasets: [] };
  monthWiseChartOptions: ChartOptions<"bar"> = {
    responsive: true,
    plugins: { legend: { position: "top" } },
    scales: {
      x: { stacked: true, grid: { display: false } },
      y: { stacked: true, beginAtZero: true, grid: { display: false } },
    },
  };

  topCompaniesChartData: ChartData<"pie"> = { labels: [], datasets: [] };
  topCompaniesChartOptions: ChartOptions<"pie"> = {
    responsive: true,
    maintainAspectRatio: false, // ✅ Allows custom height
    aspectRatio: 1.5,
    plugins: { legend: { position: "right" } },
  };

  employeeWiseChartData: ChartData<"bar"> = { labels: [], datasets: [] };
  employeeWiseChartOptions: ChartOptions<"bar"> = {
    responsive: true,
    maintainAspectRatio: false, // ✅ Allow custom height
    indexAxis: "y",
    plugins: { legend: { display: true, position: "right" } },
    scales: {
      x: { stacked: true, beginAtZero: true, grid: { display: false } },
      y: {
        stacked: true,
        grid: { display: false },
        ticks: { autoSkip: false },
      },
    },
  };

  monthWiseServicesChartData: any;
  monthWiseServicesChartOptions: any;

  categoryWiseChartData: any;
  categoryWiseChartOptions: ChartOptions<"pie"> = {
    responsive: true,
    maintainAspectRatio: false, // ✅ Allows custom height
    aspectRatio: 1.5,
    plugins: { legend: { position: "right" } },
  };

  employeeWiseServicesChartData: any;
  employeeWiseServicesChartOptions: any;
  companyWiseChartData: any;
  leaveChartDate: any;

  companyWiseChartOptions: ChartOptions<"pie"> = {
    responsive: true,
    maintainAspectRatio: false, // ✅ Allows custom height
    aspectRatio: 1.5,
    plugins: {
      legend: {
        position: "right",
      },
    },
  };

  isStacked = true;
  isInvoiceChartStacked = true;
  showPercentage = false;

  serviceSummaries = [
    {
      title: "Total Services",
      value: "0",
      trendValue: "0%",
      trendIcon: "cilArrowTop",
      trendClass: "text-success",
    },
  ];

  isServiceInsightLoading = false;
  isInvoiceInsightLoading = false;
  isLeaveInsightLoading = false;
  leaveTypeChartData: any;
  leaveEmployeeWiseChartData: any;
  leaveMonthWiseChartData: any;

  // Add these to your component class where other chart configurations are defined

  leaveMonthWiseChartOptions: ChartOptions<"bar"> = {
    responsive: true,
    plugins: {
      legend: {
        position: "top",
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const label = context.dataset.label || "";
            const value = context.raw as number;
            return `${label}: ${value} ${
              context.datasetIndex === 0 ? "leaves" : "days"
            }`;
          },
        },
      },
    },
    scales: {
      x: {
        stacked: true,
        grid: { display: false },
        title: {
          display: true,
          text: "Month",
        },
      },
      y: {
        stacked: true,
        beginAtZero: true,
        grid: { display: false },
        title: {
          display: true,
          text: "Count/Days",
        },
      },
    },
  };

  leaveEmployeeWiseChartOptions: ChartOptions<"bar"> = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: "y",
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context) => {
            return `${context.raw} days`;
          },
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        grid: { display: false },
        title: {
          display: true,
          text: "Days Taken",
        },
      },
      y: {
        grid: { display: false },
        ticks: { autoSkip: false },
        title: {
          display: true,
          text: "Employees",
        },
      },
    },
  };

  // Leave Type Distribution (Pie)
  leaveTypeChartOptions: ChartOptions<"pie"> = {
    responsive: true,
    maintainAspectRatio: false,
    aspectRatio: 1.5,
    plugins: {
      legend: {
        position: "right",
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const label = context.label || "";
            const value = context.raw as number;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            // const percentage = Math.round((value / total) * 100);
            return `${label}: ${value} days`;
          },
        },
      },
    },
  };

  leaveStatusChartOptions: ChartOptions<"pie"> = {
    responsive: true,
    maintainAspectRatio: false,
    aspectRatio: 1.5,
    plugins: {
      legend: {
        position: "right",
      },
      tooltip: {
        callbacks: {
          label: (context) => {
            const label = context.label || "";
            const value = context.raw as number;
            const total = context.dataset.data.reduce((a, b) => a + b, 0);
            const percentage = Math.round((value / total) * 100);
            return `${label}: ${value} leaves (${percentage}%)`;
          },
        },
      },
    },
  };

  isLeaveChartStacked = true;

  leaveTypeColors: { [key: string]: string } = {
    "Medical Leave": "#3b82f6", // Blue
    "Casual Leave": "#10b981", // Green
    "Annual leave": "#f59e0b", // Orange
    "LOP- Loss of Pay": "#dc3545", // Red
  };

  upcomingDeadlineServices: CompanyService[] = [];
  isDeadlineServicesLoading = true;
  isDeadlinePanelCollapsed = true;

  noCompanyDetailStats?: {
    numberOfCompaniesWithoutDetails?: number;
  } = {
    numberOfCompaniesWithoutDetails: 0,
  };

  constructor(
    private router: Router,
    private dashboardService: DashboardService,
    private authService: AuthService,
    private fcmService: FcmService,
    private routerStratergy: CustomReuseStrategy,
    private eventBus: EventBusService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId || "-1";

    this.loadStats();
    this.loadInReviewStats();
    this.loadNoReportsStats();
    this.loadNoCompanyDetailStats();
    if (this.authService.getUser() != undefined || null) {
      this.getUserDetail();
    }
    this.setDeviceTokenIfNeeded();

    if (this.showInvoiceChartsForAdmins()) {
      this.loadInvoiceInsights();
    }
    if (this.showServiceChartsForAdmins()) {
      this.loadServiceInsights();
    }

    if (this.showInvoiceChartsForEmployee()) {
      this.loadInvoiceInsightsForEmployee();
    }

    if (this.showServiceChartsForEmployee()) {
      this.loadServiceInsightsForEmployee();
    }
    if (this.showLeaveChartsForAdmins()) {
      this.loadLeaveInsights();
    }

    if (this.showLeaveChartsForEmployee()) {
      this.loadLeaveInsightsForEmployee();
    }

    this.loadUpcomingDeadlineServices();
  }

  initializeServiceCharts(): void {
    // this.setupServiceCharts();
  }

  toggleChartStacking() {
    this.isStacked = !this.isStacked;
    this.monthWiseServicesChartOptions.scales.x.stacked = this.isStacked;
    this.monthWiseServicesChartOptions.scales.y.stacked = this.isStacked;
    this.monthWiseServicesChartOptions = {
      ...this.monthWiseServicesChartOptions,
    };
  }

  toggleInvoiceChartStacking() {
    this.isInvoiceChartStacked = !this.isInvoiceChartStacked;

    if (this.monthWiseChartOptions.scales) {
      this.monthWiseChartOptions.scales["x"]!.stacked =
        this.isInvoiceChartStacked;
      this.monthWiseChartOptions.scales["y"]!.stacked =
        this.isInvoiceChartStacked;
    }

    this.monthWiseChartOptions = { ...this.monthWiseChartOptions };
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "superadmin" ||
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin" ||
      this.role?.toLowerCase() === "hr&marketingadmin"
    );
  }

  isAdminOrSuperAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "superadmin" ||
      this.role?.toLowerCase() === "admin"
    );
  }

  isAccountingAdmin(): boolean {
    return this.role?.toLowerCase() === "accountingadmin";
  }

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() === "superadmin";
  }

  isEmployee(): boolean {
    return (
      this.role?.toLowerCase() === "employee" ||
      this.role?.toLowerCase() === "proadmin" ||
      this.role?.toLowerCase() === "accountingadmin" ||
      this.role?.toLowerCase() === "reviewadmin" ||
      this.role?.toLowerCase() === "proadmin"
    );
  }

  isRestrictedEmployee(): boolean {
    return this.role?.toLowerCase() === "restrictedemployee";
  }

  showServiceChartsForAdmins(): boolean {
    return this.isAdmin();
  }

  showInvoiceChartsForAdmins(): boolean {
    return this.isAdminOrSuperAdmin();
  }

  showInvoiceChartsForEmployee(): boolean {
    return this.isEmployee();
  }

  showServiceChartsForEmployee(): boolean {
    return this.isEmployee() || this.isRestrictedEmployee();
  }

  showLeaveChartsForAdmins(): boolean {
    return this.isAdmin();
  }

  showLeaveChartsForEmployee(): boolean {
    return this.isEmployee() || this.isRestrictedEmployee();
  }

  showAuditReportStats(): boolean {
    return (
      this.role?.toLowerCase() === "superadmin" ||
      this.role?.toLowerCase() === "accountingadmin" ||
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin" ||
      this.role?.toLowerCase() === "employee" ||
      this.role?.toLowerCase() === "restrictedemployee" ||
      this.role?.toLowerCase() === "proadmin"
    );
  }

  loadStats() {
    this.isLoading = true;
    this.dashboardService
      .getStats(this.isAdmin() ? null : this.employeeId)
      .subscribe({
        next: (data) => {
          this.stats = data;
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again!!!";
        },
      });
  }

  loadInReviewStats() {
    this.dashboardService.getInReviewStats().subscribe({
      next: (data) => {
        this.inReviewStats = data;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  loadNoReportsStats() {
    this.dashboardService.getNoReportsStats().subscribe({
      next: (data) => {
        this.noReportsStats = data;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  loadNoCompanyDetailStats() {
    this.dashboardService.getNoCompanyDetailStats().subscribe({
      next: (data) => {
        this.noCompanyDetailStats = data;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  loadInvoiceInsights() {
    this.isInvoiceInsightLoading = true;
    this.dashboardService.getInvoiceInsights().subscribe({
      next: (data) => {
        this.invoiceInsights = data;
        this.setupInvoiceCharts();
        this.isInvoiceInsightLoading = false;
      },
      error: (error) => {
        this.isInvoiceInsightLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  loadServiceInsights() {
    this.isServiceInsightLoading = true;
    this.dashboardService.getServiceInsights().subscribe({
      next: (data) => {
        this.isServiceInsightLoading = false;
        this.serviceInsights = data;
        this.setupServiceCharts();
      },
      error: (error) => {
        this.isServiceInsightLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  loadInvoiceInsightsForEmployee() {
    this.isInvoiceInsightLoading = true;
    this.dashboardService.getInvoiceInsightsForEmployee().subscribe({
      next: (data) => {
        this.invoiceInsights = data;
        this.setupInvoiceCharts();
        this.isInvoiceInsightLoading = false;
      },
      error: (error) => {
        this.isInvoiceInsightLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  loadServiceInsightsForEmployee() {
    this.isServiceInsightLoading = true;
    this.dashboardService.getServiceInsightsForEmployee().subscribe({
      next: (data) => {
        this.isServiceInsightLoading = false;
        this.serviceInsights = data;
        this.setupServiceCharts();
      },
      error: (error) => {
        this.isServiceInsightLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  loadLeaveInsightsForEmployee() {
    this.isLeaveInsightLoading = true;
    this.dashboardService.getLeaveInsightsForEmployee().subscribe({
      next: (data) => {
        this.isLeaveInsightLoading = false;
        this.leaveInsights = data;
        this.setupLeaveCharts();
      },
      error: (error) => {
        this.isLeaveInsightLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  loadLeaveInsights() {
    this.isLeaveInsightLoading = true;
    this.dashboardService.getLeaveInsights().subscribe({
      next: (data) => {
        this.isLeaveInsightLoading = false;
        this.leaveInsights = data;
        this.setupLeaveCharts();
      },
      error: (error) => {
        this.isLeaveInsightLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  navigateToServicesEndingThisWeek() {
    this.routerStratergy.clearAllRouteCache();
    const url = "list-services";

    this.router
      .navigate([url], {
        state: { isEndingThisWeek: true, isFromHome: true },
      })
      .then(() => {
        // window.location.reload();
      });
  }

  navigateToServicesEndingThisWeekWithToDo() {
    this.routerStratergy.clearAllRouteCache();
    const url = `list-services`;
    this.router
      .navigate([url], {
        state: {
          isEndingThisWeek: true,
          isEndingThisWeekWithStatus: "TODO",
          isFromHome: true,
        },
      })
      .then(() => {
        // window.location.reload();
      });
  }

  navigateToServicesEndingThisWeekWithInProgress() {
    this.routerStratergy.clearAllRouteCache();
    const url = `list-services`;
    this.router
      .navigate([url], {
        state: {
          isEndingThisWeek: true,
          isEndingThisWeekWithStatus: "INPROGRESS",
          isFromHome: true,
        },
      })
      .then(() => {
        // window.location.reload();
      });
  }

  navigateToServicesEndingThisWeekWithCompleted() {
    this.routerStratergy.clearAllRouteCache();
    const url = `list-services`;
    this.router
      .navigate([url], {
        state: {
          isEndingThisWeek: true,
          isEndingThisWeekWithStatus: "COMPLETED",
          isFromHome: true,
        },
      })
      .then(() => {
        // window.location.reload();
      });
  }

  navigateToServicesOverdueThisWeek() {
    this.routerStratergy.clearAllRouteCache();
    const url = `list-services`;
    this.router
      .navigate([url], {
        state: {
          isEndingThisWeek: true,
          isEndingThisWeekWithStatus: "OVERDUE",
          isFromHome: true,
        },
      })
      .then(() => {
        // window.location.reload();
      });
  }

  navigateToServicesEndingThisMonth() {
    this.routerStratergy.clearAllRouteCache();
    const url = `list-services`;
    this.router
      .navigate([url], {
        state: { isEndingThisMonth: true, isFromHome: true },
      })
      .then(() => {
        // window.location.reload();
      });
  }

  navigateToServicesEndingThisMonthWithToDo() {
    this.routerStratergy.clearAllRouteCache();
    const url = `list-services`;
    this.router
      .navigate([url], {
        state: {
          isEndingThisMonth: true,
          isEndingThisMonthWithStatus: "TODO",
          isFromHome: true,
        },
      })
      .then(() => {
        // window.location.reload();
      });
  }

  navigateToServicesEndingThisMonthWithInProgress() {
    this.routerStratergy.clearAllRouteCache();
    const url = `list-services`;
    this.router
      .navigate([url], {
        state: {
          isEndingThisMonth: true,
          isEndingThisMonthWithStatus: "INPROGRESS",
          isFromHome: true,
        },
      })
      .then(() => {
        // window.location.reload();
      });
  }

  navigateToServicesEndingThisMonthWithCompleted() {
    this.routerStratergy.clearAllRouteCache();
    const url = `list-services`;
    this.router
      .navigate([url], {
        state: {
          isEndingThisMonth: true,
          isEndingThisMonthWithStatus: "COMPLETED",
          isFromHome: true,
        },
      })
      .then(() => {
        // window.location.reload();
      });
  }

  navigateToInReviewServices() {
    this.routerStratergy.clearAllRouteCache();
    const url = `list-services`;
    this.router
      .navigate([url], {
        state: {
          isForInReview: true,
        },
      })
      .then(() => {
        // window.location.reload();
      });
  }

  navigateToNoReportAuditServices() {
    this.routerStratergy.clearAllRouteCache();
    const url = `services-without-reports`;
    this.router
      .navigate([url], {
        state: {
          isAuditReport: true,
        },
      })
      .then(() => {});
  }

  navigateToNoReportServices() {
    this.routerStratergy.clearAllRouteCache();
    const url = `services-without-reports`;
    this.router
      .navigate([url], {
        state: {
          isAuditReport: false,
        },
      })
      .then(() => {});
  }

  navigateToNoDetailsCompany() {
    this.routerStratergy.clearAllRouteCache();
    const url = `companies`;
    this.router
      .navigate([url], {
        state: {
          showOnlyPendingDetails: true,
        },
      })
      .then(() => {
        //  window.location.reload();
      });
  }

  navigateToEmployees() {
    const url = `employees`;
    this.router.navigate([url]);
  }

  navigateToServices() {
    const url = `services`;
    this.router.navigate([url]);
  }

  navigateToClients() {
    const url = `companies`;
    this.router.navigate([url]);
  }

  navigateToUsers() {
    const url = `users`;
    this.router.navigate([url]);
  }

  getUserDetail() {
    this.authService.getUserDetail(this.authService.getUser()?.id).subscribe({
      next: (response) => {
        const currentUser = this.authService.getUser();
        if (currentUser) {
          const user = toUser(response);
          currentUser.role = user.role;
          currentUser.employeeId = user.employeeId;
          this.authService.clearUser();
          this.authService.saveUser(currentUser);
          if (this.role !== user.role?.toLowerCase()) {
            this.eventBus.emit({
              type: "UPDATE_NAV_ITEMS",
            });
          }
        }
      },
      error: (error) => {},
    });
  }

  getStatusOrDateColor(
    status: string | undefined,
    date: Date | string | undefined,
  ): string | undefined {
    if (date) {
      const today = new Date();
      const dateInLocal = new Date(date);
      today.setHours(23, 59, 59, 999);
      if (dateInLocal < today && status !== "COMPLETED") {
        return "red";
      }
    }

    switch (status) {
      case "INPROGRESS":
        return "orange";
      case "COMPLETED":
        return "green";
      case "TODO":
        return "grey";
      default:
        return undefined;
    }
  }

  getPhasePercentage(percentage?: number): string {
    if (percentage) {
      return `${percentage}%`;
    } else {
      return "--";
    }
  }

  setDeviceTokenIfNeeded() {
    this.fcmService.requestPermissionAndRegisterToken();
  }

  setupInvoiceCharts(): void {
    if (!this.invoiceInsights?.data) return;

    // Month-wise Chart
    this.monthWiseChartData = {
      labels: this.invoiceInsights?.data?.monthWise?.map((item) => item.month),
      datasets: [
        {
          label: "Paid",
          data: this.invoiceInsights?.data?.monthWise?.map((item) =>
            parseFloat(item.paidAmount),
          ),
          backgroundColor: "#10b981", // Green, matching "Completed" widget
        },
        {
          label: "Unpaid",
          data: this.invoiceInsights?.data?.monthWise?.map((item) =>
            parseFloat(item.unpaidAmount),
          ),
          backgroundColor: "#dc3545", // Red, matching "Overdue" widget
        },
        {
          label: "Partially Paid",
          data: this.invoiceInsights?.data?.monthWise?.map((item) =>
            parseFloat(item.partiallyPaidAmount),
          ),
          backgroundColor: "#f59e0b", // Orange, matching "In progress" widget
        },
      ],
    };

    // Employee-wise Chart
    this.employeeWiseChartData = {
      labels: this.invoiceInsights?.data?.employeeWise?.map(
        (item) => `${item.employee?.firstName} ${item.employee?.lastName}`,
      ),
      datasets: [
        {
          label: "Paid",
          data: this.invoiceInsights?.data?.employeeWise?.map((item) =>
            parseFloat(`${item.totalPaidAmount}` || "0"),
          ),
          backgroundColor: "#10b981", // Green
        },
        {
          label: "Unpaid",
          data: this.invoiceInsights?.data?.employeeWise?.map((item) =>
            parseFloat(item.unpaidAmount),
          ),
          backgroundColor: "#dc3545", // Red
        },
        {
          label: "Partially Paid",
          data: this.invoiceInsights?.data?.employeeWise?.map((item) =>
            parseFloat(item.partiallyPaidAmount),
          ),
          backgroundColor: "#f59e0b", // Orange
        },
      ],
    };

    // Top Companies Chart
    this.topCompaniesChartData = {
      labels: this.invoiceInsights?.data?.topCompanies?.map(
        (item) => item.company.name,
      ),
      datasets: [
        {
          data: this.invoiceInsights?.data?.topCompanies?.map((item) =>
            parseFloat(item.totalInvoiceAmount),
          ),
          backgroundColor: [
            "#3b82f6",
            "#10b981",
            "#f59e0b",
            "#dc3545",
            "#5D9CEC",
          ], // Match dashboard colors
        },
      ],
    };
  }

  setupServiceCharts(): void {
    if (!this.serviceInsights?.data) return;

    // Month-wise Services Chart (Stacked Bar Chart)
    this.monthWiseServicesChartData = {
      labels: this.serviceInsights?.data?.monthWise?.map((item) => item.month),
      datasets: [
        {
          label: "Completed",
          data: this.serviceInsights?.data?.monthWise?.map(
            (item) => item.completedServices,
          ),
          backgroundColor: "#10b981", // Green
        },
        {
          label: "In Progress",
          data: this.serviceInsights?.data?.monthWise?.map(
            (item) => item.inProgressServices,
          ),
          backgroundColor: "#f59e0b", // Blue
        },
        {
          label: "Overdue",
          data: this.serviceInsights?.data?.monthWise?.map(
            (item) => item.overdueServices,
          ),
          backgroundColor: "#dc3545", // Red
        },
        {
          label: "To Do",
          data: this.serviceInsights?.data?.monthWise?.map(
            (item) => item.todoServices,
          ),
          backgroundColor: "#868f96", // Orange
        },
      ],
    };

    this.monthWiseServicesChartOptions = {
      responsive: true,
      scales: {
        x: { stacked: true, grid: { display: false } },
        y: { stacked: true, beginAtZero: true, grid: { display: false } },
      },
      plugins: {},
    };

    // Category-wise Services Chart (Doughnut Chart)
    this.categoryWiseChartData = {
      labels: this.serviceInsights?.data?.categoryWise?.map(
        (item) => item.category?.name,
      ),
      datasets: [
        {
          data: this.serviceInsights?.data?.categoryWise?.map(
            (item) => item.totalServices,
          ),
          backgroundColor: [
            "#3b82f6", // Blue
            "#10b981", // Green
            "#f59e0b", // Orange
            "#dc3545", // Red
            "#8b5cf6", // Purple
          ],
          borderWidth: 1,
        },
      ],
    };

    // Employee-wise Services Chart (Bar Chart)
    this.employeeWiseServicesChartData = {
      labels: this.serviceInsights?.data?.employeeWise?.map(
        (item) => `${item.employee?.firstName} ${item.employee?.lastName}`,
      ),
      datasets: [
        {
          label: "Total Services",
          data: this.serviceInsights?.data?.employeeWise?.map(
            (item) => item.totalServices,
          ),
          backgroundColor: "#3b82f6", // Blue
        },
        {
          label: "Completed",
          data: this.serviceInsights?.data?.employeeWise?.map(
            (item) => item.completedServices,
          ),
          backgroundColor: "#10b981", // Green
        },
        {
          label: "Overdue",
          data: this.serviceInsights?.data?.employeeWise?.map(
            (item) => item.overdueServices,
          ),
          backgroundColor: "#dc3545", // Red
        },
      ],
    };

    this.employeeWiseServicesChartOptions = {
      responsive: true,
      scales: {
        x: { stacked: false },
        y: { stacked: false },
      },
      plugins: {},
    };

    // Company-wise Services Chart (Pie Chart)
    this.companyWiseChartData = {
      labels: this.serviceInsights?.data?.companyWise?.map(
        (item) => item.company.name,
      ),
      datasets: [
        {
          data: this.serviceInsights?.data?.companyWise?.map(
            (item) => item.totalServices,
          ),
          backgroundColor: [
            "#3b82f6", // Blue
            "#10b981", // Green
            "#f59e0b", // Orange
            "#dc3545", // Red
            "#8b5cf6", // Purple
          ],
          borderWidth: 1,
        },
      ],
    };
  }

  setupLeaveCharts(): void {
    if (!this.leaveInsights?.data) return;

    // Define color mapping for leave types
    const leaveTypeColors: Record<string, string> = {
      "Medical Leave": "#3b82f6", // Blue
      "Casual Leave": "#f59e0b", // Green
      "Annual leave": "#10b981", // Orange
      "LOP- Loss of Pay": "#dc3545", // Red
    };

    // Get all unique leave types from the data
    const leaveTypes = this.leaveInsights.data.leaveTypes;

    // Month-wise Leave Chart by Type (Stacked Bar)
    this.leaveMonthWiseChartData = {
      labels: this.leaveInsights?.data?.monthWise?.map((item) => item.month),
      datasets: leaveTypes.map((leaveType) => ({
        label: leaveType.leaveTypeName,
        data: this.leaveInsights?.data?.monthWise?.map((month) => {
          const type = month?.leaveTypes?.find(
            (lt) => lt.leaveTypeId === leaveType.leaveTypeId,
          );
          return type ? Number(type.totalDaysTaken) : 0;
        }),
        backgroundColor: leaveTypeColors[leaveType.leaveTypeName] || "#8884d8",
      })),
    };

    // Month-wise chart options
    this.leaveMonthWiseChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "top",
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              const label = context.dataset.label || "";
              const value = context.raw as number;
              return `${label}: ${value} days`;
            },
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          grid: { display: false },
        },
        y: {
          stacked: true,
          beginAtZero: true,
          grid: { display: false },
        },
      },
    };

    // Employee-wise Leave Chart by Type (Stacked Horizontal Bar)
    this.leaveEmployeeWiseChartData = {
      labels: this.leaveInsights?.data?.employeeWise?.map(
        (item) => `${item?.employee?.firstName} ${item?.employee?.lastName}`,
      ),
      datasets: leaveTypes.map((leaveType) => ({
        label: leaveType?.leaveTypeName,
        data: this.leaveInsights?.data?.employeeWise?.map((employee) => {
          const type = employee?.leaveTypes?.find(
            (lt) => lt.leaveTypeId === leaveType.leaveTypeId,
          );
          return type ? Number(type.totalDaysTaken) : 0;
        }),
        backgroundColor: leaveTypeColors[leaveType.leaveTypeName] || "#8884d8",
      })),
    };

    // Employee-wise chart options
    this.leaveEmployeeWiseChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      indexAxis: "y",
      plugins: {
        legend: {
          position: "right",
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              const label = context.dataset.label || "";
              const value = context.raw as number;
              return `${label}: ${value} days`;
            },
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          beginAtZero: true,
          grid: { display: false },
          title: {
            display: true,
            text: "Days",
          },
        },
        y: {
          stacked: true,
          grid: { display: false },
          ticks: { autoSkip: false },
          title: {
            display: true,
            text: "",
          },
        },
      },
    };

    // Leave Type Distribution (Pie)
    this.leaveTypeChartData = {
      labels: leaveTypes.map((item) => item.leaveTypeName),
      datasets: [
        {
          data: leaveTypes.map((item) => Number(item.totalDaysTaken)),
          backgroundColor: leaveTypes.map(
            (lt) => leaveTypeColors[lt.leaveTypeName] || "#8884d8",
          ),
        },
      ],
    };

    // Pie chart options
    this.leaveTypeChartOptions = {
      responsive: true,
      maintainAspectRatio: false,
      aspectRatio: 1.5,
      plugins: {
        legend: {
          position: "right",
        },
        tooltip: {
          callbacks: {
            label: (context) => {
              const label = context.label || "";
              const value = context.raw as number;
              return `${label}: ${value} days`;
            },
          },
        },
      },
    };
  }

  get employeeChartHeight(): string {
    const labelsCount = this.employeeWiseChartData?.labels?.length || 0;
    const heightPerLabel = 20; // px per employee
    return `${Math.max(200, labelsCount * heightPerLabel)}px`;
  }

  getMonthWiseServiceTitle(): string {
    let month = "";
    if (
      this.serviceInsights?.data?.monthWise &&
      this.serviceInsights?.data?.monthWise.length > 0
    ) {
      const length = this.serviceInsights?.data?.monthWise.length;
      month = `(${this.serviceInsights?.data?.monthWise[0].month} - ${
        this.serviceInsights?.data?.monthWise[length - 1].month
      })`;
    }
    return `MONTH-WISE SERVICES (LAST 12 MONTHS)`;
  }

  getMonthWiseInvoiceTitle(): string {
    let month = "";
    if (
      this.invoiceInsights?.data?.monthWise &&
      this.invoiceInsights?.data?.monthWise.length > 0
    ) {
      const length = this.invoiceInsights?.data?.monthWise.length;
      month = `(${this.invoiceInsights?.data?.monthWise[0].month} - ${
        this.invoiceInsights?.data?.monthWise[length - 1].month
      })`;
    }
    return `MONTH-WISE INVOICES (LAST 12 MONTHS)`;
  }

  toggleLeaveChartStacking() {
    this.isLeaveChartStacked = !this.isLeaveChartStacked;

    if (this.leaveEmployeeWiseChartOptions.scales) {
      this.leaveEmployeeWiseChartOptions.scales["x"]!.stacked =
        this.isLeaveChartStacked;
      this.leaveEmployeeWiseChartOptions.scales["y"]!.stacked =
        this.isLeaveChartStacked;
    }

    // Force update
    this.leaveEmployeeWiseChartOptions = {
      ...this.leaveEmployeeWiseChartOptions,
    };
  }

  isBirthday(): boolean {
    return true;
  }

  loadUpcomingDeadlineServices() {
    this.isDeadlineServicesLoading = true;
    let pagination: Pagination = {
      totalPages: 0,
      totalRecords: 0,
      currentPage: 1,
      pageSize: 99999,
    };
    this.dashboardService.getUpcomingDeadlineServices(pagination).subscribe({
      next: (res) => {
        this.upcomingDeadlineServices = res?.data ?? [];
        this.isDeadlineServicesLoading = false;
      },
      error: () => {
        this.isDeadlineServicesLoading = false;
      },
    });
  }

  getDeadlineBadgeClass(days: number | undefined): string {
    if (days === undefined || days === null) return "badge-warning";
    if (days < 0) return "badge-overdue"; // past deadline
    if (days === 0) return "badge-overdue"; // due today
    if (days === 1) return "badge-critical";
    return "badge-warning";
  }

  getDeadlineLabel(days: number | undefined): string {
    if (days === undefined || days === null) return "—";
    if (days < 0) return `${Math.abs(days)}d Overdue`;
    if (days === 0) return "Due Today";
    if (days === 1) return "1 Day Left";
    return `${days} Days Left`;
  }

  navigateToServiceDetails(serviceId?: string, companyId?: string) {
    this.routerStratergy.clearAllRouteCache();
    const url = `companies/${companyId}/service/${serviceId}`;
    this.router.navigate([url], {
      state: {
        isFromDashboard: true,
      },
    });
  }

  navigateToServicesTotal() {
    this.routerStratergy.clearAllRouteCache();
    const url = "list-services";

    this.router
      .navigate([url], {
        state: { isTotal: true, isFromHome: true },
      })
      .then(() => {
        // window.location.reload();
      });
  }

  navigateToServicesTotalWithToDo() {
    this.routerStratergy.clearAllRouteCache();
    const url = `list-services`;
    this.router
      .navigate([url], {
        state: {
          statuses: [{ name: "To Do", type: "TODO" }],
          isFromHome: true,
        },
      })
      .then(() => {
        // window.location.reload();
      });
  }

  navigateToServicesTotalWithInProgress() {
    this.routerStratergy.clearAllRouteCache();
    const url = `list-services`;
    this.router
      .navigate([url], {
        state: {
          statuses: [{ name: "In Progress", type: "INPROGRESS" }],
          isFromHome: true,
        },
      })
      .then(() => {
        // window.location.reload();
      });
  }

  navigateToServicesTotalWithCompleted() {
    this.routerStratergy.clearAllRouteCache();
    const url = `list-services`;
    this.router
      .navigate([url], {
        state: {
          statuses: [{ name: "Completed", type: "COMPLETED" }],
          isFromHome: true,
        },
      })
      .then(() => {
        // window.location.reload();
      });
  }
}
