import { CommonModule } from "@angular/common";
import { Component, ElementRef, inject, ViewChild } from "@angular/core";
import {
  FormGroup,
  FormBuilder,
  Validators,
  ReactiveFormsModule,
  FormControl,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatNativeDateModule } from "@angular/material/core";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectChange, MatSelectModule } from "@angular/material/select";
import { CompanyService } from "../../../model/company-service";
import { Employee } from "../../../model/employe";
import { Period, Phase, Status } from "../../../model/service";
import { dateRangeValidator } from "../../../common/validator";

import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { CompanyManager } from "../company.manager";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatCardModule } from "@angular/material/card";
import { MatDialog } from "@angular/material/dialog";
import { ServiceCommentsModalComponent } from "./service-comments-modal/service-comments-modal.component";
import { ServiceComment } from "../../../model/service-comment";
import { AuthService } from "../../auth/auth.service";
import { MatChipsModule } from "@angular/material/chips";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
} from "@angular/material/autocomplete";
import { map, Observable, startWith } from "rxjs";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import {
  RoleGroupKey,
  Schedule,
  ServiceTimeLog,
} from "../../../model/schedule";
import { GroupedSchedules } from "../../todays-schedule/todays-schedule.component";
import jsPDF from "jspdf";
import { convertMinutesToTime } from "../../../common/time";
import { ActivatedRoute, Router } from "@angular/router";
import { EmployeeService } from "../../employees/employee.service";
import { Location } from "@angular/common";
import { CompanyDocumentsComponent } from "../company-detail/documents/company-documents/company-documents.component";
import { ServiceActivityLogModalComponent } from "./service-activity-log-modal/service-activity-log-modal.component";
import { ServiceReportsComponent } from "./service-reports/service-reports.component";
import { Company } from "../../../../app/model/company";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { DocmanService } from "../../docman-sync/docman.service";
import { MatProgressSpinner } from "@angular/material/progress-spinner";
import { VatChecklistModalComponent } from "../../vat-checklist-modal/vat-checklist-modal.component";
import { AccountingService } from "../../vat-checklist-modal/accounting-service";
import { VatChecklist } from "../../../model/vat-checklist";
import { formatDate, formatDateToDMY } from "../../../common/date.format";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { MatTooltipModule } from "@angular/material/tooltip";
import { ClientIntimationModalComponent } from "../../client-intimation-modal/client-intimation-modal.component";
import { ClientIntimationChecklist } from "../../../model/client-intimation-checklist";
import { ServiceReferral } from "../../../model/service-referral";
import { ReferToDialogComponent } from "./referto-dialog/refer-to-dialog.component";

@Component({
  selector: "app-company-service-modal",
  standalone: true,
  imports: [
    CommonModule,
    MatButtonModule,
    MatIconModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    ReactiveFormsModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatProgressBarModule,
    MatCardModule,
    MatChipsModule,
    MatSelectModule,
    MatAutocompleteModule,
    NgbAlertModule,
    MatProgressSpinner,
    MatTooltipModule,
  ],
  providers: [MatNativeDateModule],
  templateUrl: "./company-service-detail.component.html",
  styleUrls: ["./company-service-detail.component.scss"],
})
export class CompanyServiceDetailComponent {
  @ViewChild("employeeSearch")
  employeeSearchInput?: ElementRef<HTMLInputElement>;
  company?: Company;
  newService?: CompanyService;
  period = Period;
  employees: Employee[] = [];
  selectedEmployee?: Employee;
  selectedStatus?: Status;
  selectedPhase?: Phase;
  isStartAndEndDateValid = true;
  isFromAndToDateValid = true;

  serviceForm!: FormGroup;
  isFormValid = true;
  disableEditDate = true;
  detailUrl = "";
  isFromCompanyDetails = false;
  isFromListServices = false;
  isFromInReviewServices = false;
  alertMessage: string | null = null;
  alertType: string = "info";
  isLoading = false;
  dialog = inject(MatDialog);
  comments: ServiceComment[] = [];
  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;
  isSidebarOpen: boolean = false;
  role: string | null = null;
  vatCheckList?: VatChecklist;

  filteredEmployees: Observable<Employee[]> = new Observable<Employee[]>();
  selectedEmployees: Employee[] = [];
  autocompleteTrigger?: MatAutocompleteTrigger;

  @ViewChild("participantsInput")
  participantsInput?: ElementRef<HTMLInputElement>;

  get participantsInputControl(): FormControl {
    return this.serviceForm?.get("participantsInput") as FormControl;
  }
  separatorKeysCodes: number[] = [ENTER, COMMA];

  schedules: Schedule[] = [];
  groupedSchedules: GroupedSchedules = {};
  fileURL: string | null = null;
  colors: string[] = [
    "#007bff",
    "#28a745",
    "#ffc107",
    "#dc3545",
    "#6f42c1",
    "#fd7e14",
    "#20c997",
  ];

  isDocmanLoading = false;
  shouldShowVATRegistration = false;
  isVatChecklistNeeded = false;
  filteredEmployeeList: Employee[] = [];
  filteredReviewerList: Employee[] = [];

  shouldShowClientIntimation = false;
  isClientIntimationNeeded = false;
  clientIntimationChecklist?: ClientIntimationChecklist;
  isFromDashboard = false;
  selectedReviewer?: Employee;
  proposalChecked = false;
  isProforma: boolean = false;
  isFromServiceDashboard = false;
  isFromReferelList = false;
  isFromReviewersList = false;
  refferels: ServiceReferral[] = [];
  timeLog: ServiceTimeLog | null = null;
  constructor(
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private location: Location,
    private authService: AuthService,
    private router: Router,
    private employeeService: EmployeeService,
    private route: ActivatedRoute,
    private docmanManager: DocmanService,
    private accountingService: AccountingService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    if (history.state.companyService) {
      this.newService = history.state.companyService;
    }

    this.isFromCompanyDetails = history.state.isFromCompanyDetails ?? false;
    this.isFromListServices = history.state.isFromListServices ?? false;
    this.isFromInReviewServices = history.state.isFromInReviewServices ?? false;
    this.isFromDashboard = history.state.isFromDashboard ?? false;
    this.isFromServiceDashboard = history.state.isFromServiceDashboard ?? false;
    this.isFromReferelList = history.state.isFromReferelList ?? false;
    this.isFromReviewersList = history.state.isFromReviewersList ?? false;

    if (this.isFromCompanyDetails) {
      this.detailUrl = `/companies/${this.newService?.companyId}`;
    }

    this.selectedStatus = this.newService?.service?.statuses?.find(
      (status) => status?.id === this.newService?.status?.id,
    );

    this.selectedPhase = this.newService?.service?.phases?.find(
      (phase) => phase.id === this.newService?.phaseId,
    );

    if (history.state.employees) {
      this.employees = history.state.employees;
      this.selectedEmployees = this.newService?.participants ?? [];
      this.selectedEmployee = this.employees.find(
        (employee) => employee.id === this.newService?.employee?.id,
      );
      this.selectedReviewer = this.employees.find(
        (employee) => employee.id === this.newService?.reviewer?.id,
      );
    }
    this.loadEmployees();

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });
    if (!this.showEmployeeSelction() && this.participantsInputControl) {
      this.participantsInputControl.disable();
    }

    const companyId = this.route.snapshot.paramMap.get("id");
    const serviceId = this.route.snapshot.paramMap.get("companyServiceId");
    if (!this.newService || !history.state.companyService) {
      this.isFromCompanyDetails = true;
      this.detailUrl = `/companies/${companyId}`;
    }
    if (companyId && serviceId) {
      this.isLoading = true;
      this.companyManager.getCompanyServiceById(serviceId).subscribe({
        next: (service) => {
          this.isLoading = false;
          const firstService = service.data?.[0];
          if (firstService) {
            this.newService = firstService;
            this.selectedEmployees = this.newService.participants ?? [];
            this.selectedEmployee = this.employees.find(
              (employee) => employee.id === this.newService?.employee?.id,
            );
            this.selectedStatus = this.newService.status;
            this.selectedPhase = this.newService.phase;

            this.selectedStatus = this.newService?.service?.statuses?.find(
              (status) => status?.id === this.newService?.status?.id,
            );

            this.selectedPhase = this.newService?.service?.phases?.find(
              (phase) => phase.id === this.newService?.phaseId,
            );

            this.selectedReviewer = this.employees.find(
              (employee) => employee.id === this.newService?.reviewer?.id,
            );
          }

          this.buildForm();
        },
        error: () => {
          this.buildForm();
          this.isLoading = false;
        },
      });
    }
    this.buildForm();

    if (this.newService?.companyId) {
      this.loadCompany(this.newService.companyId);
    }

    this.getVatRegistrationStatisForService();
    this.getClientIntimationStatus();
    this.downloadProposal();
    this.getServiceRefferels();
  }

  buildForm() {
    this.serviceForm = this.fb.group(
      {
        fromDate: [this.newService?.fromDate],
        toDate: [this.newService?.toDate],
        startDate: new FormControl({
          value: this.newService?.startDate,
          disabled: !this.shouldEditStartDate(this.newService),
        }),
        endDate: new FormControl({
          value: this.newService?.endDate,
          disabled: !this.shouldEditEndDate(this.newService),
        }),
        officialDeadline: [this.newService?.officialDeadline],
        timeSpend: ["", Validators.pattern("^([0-9]+h)?([0-9]+m)?$")],
        partnerAllocatedHours: [
          {
            value: this.newService?.partnerAllocatedHours,
            disabled: !this.shouldEditPartnerBudgetedTime(),
          },
          [Validators.pattern(/^([0-9]+h)?([0-9]+m)?$/)],
        ],
        managerAllocatedHours: [
          {
            value: this.newService?.managerAllocatedHours,
            disabled: !this.shouldEditManagerBudgetedTime(),
          },
          [Validators.pattern("^([0-9]+h)?([0-9]+m)?$")],
        ],
        staffAllocatedHours: [
          {
            value: this.newService?.staffAllocatedHours,
            disabled: !this.shouldEditStaffBudgetedTime(),
          },
          [Validators.pattern("^([0-9]+h)?([0-9]+m)?$")],
        ],
        employee: new FormControl({
          value: this.selectedEmployee,
          disabled: !this.showEmployeeSelction(),
        }),
        status: [this.selectedStatus ?? null],
        phase: [this.selectedPhase ?? null],
        participantsInput: new FormControl({
          value: "",
          disabled: !this.showEmployeeSelction(),
        }),
        remarks: [this.newService?.remarks],
        reviewer: new FormControl({
          value: this.selectedReviewer,
          disabled: !this.showEmployeeSelction(),
        }),
      },
      { validators: dateRangeValidator() },
    );
    if (this.participantsInputControl) {
      this.filteredEmployees =
        this.participantsInputControl?.valueChanges?.pipe(
          startWith(""),
          map((value) => this._filterEmployees(value)),
        );
    }

    this.updateDateValidators();
    this.getComments();

    this.serviceForm.get("status")?.valueChanges.subscribe(() => {
      this.updateReviewerValidator();
    });
    this.updateReviewerValidator();
    this.updateStatusAndPhaseDisabledState();
  }

  loadCompany(companyId: string) {
    this.companyManager.getCompany(companyId).subscribe({
      next: (company) => {
        this.company = company;
      },
      error: (error) => {
        this.alertType = "danger";
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  updateDateValidators() {
    if (this.newService?.service?.period === this.period.Range) {
      this.serviceForm.get("fromDate")?.setValidators(Validators.required);
      this.serviceForm.get("toDate")?.setValidators(Validators.required);
    } else {
      this.serviceForm.get("fromDate")?.clearValidators();
      this.serviceForm.get("toDate")?.clearValidators();
    }

    this.serviceForm.get("fromDate")?.updateValueAndValidity();
    this.serviceForm.get("toDate")?.updateValueAndValidity();
  }

  compareStartAndEndDates() {
    const startDateOnly = this.toDateOnly(
      this.serviceForm.get("startDate")?.value,
    );
    const endDateOnly = this.toDateOnly(this.serviceForm.get("endDate")?.value);

    this.isStartAndEndDateValid =
      !startDateOnly || !endDateOnly || startDateOnly <= endDateOnly;

    if (!this.isStartAndEndDateValid) {
      this.serviceForm.get("startDate")?.setErrors({ dateInvalid: true });
      this.serviceForm.get("endDate")?.setErrors({ dateInvalid: true });
    } else {
      this.serviceForm.get("startDate")?.setErrors(null);
      this.serviceForm.get("endDate")?.setErrors(null);
    }
  }

  private toDateOnly(date: any): Date | null {
    if (!date) return null;
    const d = new Date(date);
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  compareFromAndToDates() {
    const fromDate = this.serviceForm.get("fromDate")?.value;
    const toDate = this.serviceForm.get("toDate")?.value;

    this.isFromAndToDateValid =
      !fromDate || !toDate || new Date(fromDate) <= new Date(toDate);

    if (!this.isFromAndToDateValid) {
      this.serviceForm.get("fromDate")?.setErrors({ dateInvalid: true });
      this.serviceForm.get("toDate")?.setErrors({ dateInvalid: true });
    } else {
      this.serviceForm.get("fromDate")?.setErrors(null);
      this.serviceForm.get("toDate")?.setErrors(null);
    }
  }

  updateService() {
    if (this.serviceForm.valid) {
      let newStatus = this.serviceForm.get("status")?.value;
      this.newService = {
        ...this.newService,
        employee: this.serviceForm.get("employee")?.value,
        status: this.serviceForm.get("status")?.value,
        fromDate: this.serviceForm.get("fromDate")?.value
          ? new Date(this.serviceForm.get("fromDate")?.value)
          : null,
        toDate: this.serviceForm.get("toDate")?.value
          ? new Date(this.serviceForm.get("toDate")?.value)
          : null,
        startDate: this.serviceForm.get("startDate")?.value
          ? new Date(this.serviceForm.get("startDate")?.value)
          : null,
        endDate: this.serviceForm.get("endDate")?.value
          ? new Date(this.serviceForm.get("endDate")?.value)
          : null,
        officialDeadline: this.serviceForm.get("officialDeadline")?.value
          ? new Date(this.serviceForm.get("officialDeadline")?.value)
          : null,
        timeSpend: this.serviceForm.get("timeSpend")?.value,
        partnerAllocatedHours: this.serviceForm.get("partnerAllocatedHours")
          ?.value,
        managerAllocatedHours: this.serviceForm.get("managerAllocatedHours")
          ?.value,
        staffAllocatedHours: this.serviceForm.get("staffAllocatedHours")?.value,
        remarks: this.serviceForm.get("remarks")?.value,
        phaseId: this.serviceForm.get("phase")?.value?.id,
        phase: this.serviceForm.get("phase")?.value,
        participants: this.selectedEmployees,
        reviewer: this.serviceForm.get("reviewer")?.value,
      };

      if (newStatus?.type !== "TODO" && this.shouldShowClientIntimation) {
        this.showClientIntimationModal(this.newService);
        return; // block save until modal is handled
      }

      if (newStatus?.type === "COMPLETED" && this.shouldShowVATRegistration) {
        this.showVatRegistrationModal(this.newService);
      } else {
        this.isLoading = true;
        this.companyManager.updateCompanyService(this.newService).subscribe({
          next: () => {
            this.isLoading = false;
            this.showAlert("Service has been updated successfully.");
          },
          error: (error) => {
            this.showAlert(
              error.message || "Something went wrong please try again later",
              "danger",
            );
          },
        });
      }
    }
  }

  get shouldShowPhaseField(): boolean {
    const status = this.serviceForm?.get("status")?.value;
    if (!status || !status?.type) {
      return false;
    }
    const hasPhases = this.newService?.service?.hasPhase ?? false;
    return hasPhases && status?.type !== "TODO";
  }

  onPhaseChange(event: MatSelectChange): void {
    const selectedPhase = event.value;
    this.selectedPhase = selectedPhase;
  }

  getStatusOrDateColor(status: string | undefined): string | undefined {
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

  openComments() {
    const dialogConfig: any = {
      maxWidth: "600px",
      width: "600px",
      data: { companyService: this.newService, comments: this.comments },
    };
    const dialogRef = this.dialog.open(
      ServiceCommentsModalComponent,
      dialogConfig,
    );

    dialogRef.beforeClosed().subscribe((result) => {
      if (result) {
        this.comments = result;
      } else {
        this.getComments();
      }
    });
  }

  getComments() {
    this.companyManager.getComments(this.newService?.id).subscribe({
      next: (comments) => {
        this.comments = comments ?? [];
      },
    });
  }

  openInvoices() {
    if (this.newService?.company) {
      this.newService.company.consultancy = this.company?.consultancy;
    }
    const url = `companies/${this.newService?.company?.id}/invoice/${this.newService?.id}`;
    this.router.navigate([url], {
      state: {
        companyService: this.newService,
        isFromCompanyDetails: this.isFromCompanyDetails,
        isFromListServices: this.isFromListServices,
        isFromInReviewServices: this.isFromInReviewServices,
      },
    });
  }

  showInvoice(): boolean {
    return (
      this.role?.toLowerCase() !== "restrictedadmin" &&
      this.role?.toLowerCase() !== "restrictedemployee"
    );
  }

  showEmployeeSelction(): boolean {
    return this.isAdmin() || this.isSuperAdmin();
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin" ||
      this.role?.toLowerCase() === "proadmin" ||
      this.role?.toLowerCase() === "hr&marketingadmin" ||
      this.role?.toLowerCase() === "accountingadmin"
    );
  }

  isPROAdmin(): boolean {
    return this.role?.toLowerCase() === "proadmin";
  }

  isAccountingdmin(): boolean {
    return this.role?.toLowerCase() === "accountingadmin";
  }

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() === "superadmin";
  }

  private _filterEmployees(value: string | Employee): Employee[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (
      typeof value === "object" &&
      value !== null &&
      "firstName" in value
    ) {
      filterValue = `${(value as Employee).firstName} ${
        (value as Employee).lastName
      }`.toLowerCase();
    } else {
      filterValue = "";
    }

    return this.employees.filter((employee) =>
      `${employee.firstName} ${employee.lastName}`
        .toLowerCase()
        .includes(filterValue),
    );
  }

  removeEmployee(employee: Employee): void {
    const index = this.selectedEmployees.indexOf(employee);

    if (index >= 0) {
      this.selectedEmployees.splice(index, 1);
    }
  }

  selectEmployee(event: MatAutocompleteSelectedEvent): void {
    const selectedEmployee = this.employees.find(
      (employee) =>
        `${employee.firstName} ${employee.lastName}`.trim() ===
        event.option.viewValue.trim(),
    );
    if (
      selectedEmployee &&
      !this.selectedEmployees.includes(selectedEmployee)
    ) {
      this.selectedEmployees.push(selectedEmployee);
    }

    if (this.participantsInput && this.participantsInput.nativeElement) {
      this.participantsInputControl.setValue("");
      this.participantsInput.nativeElement.value = "";
      this.participantsInput?.nativeElement.blur();
      this.participantsInput?.nativeElement.focus();
    }
  }

  shouldEditStartDate(service?: CompanyService): boolean {
    return (
      this.isSuperAdmin() ||
      this.isAccountingdmin() ||
      service?.startDate == null
    );
  }

  shouldEditEndDate(service?: CompanyService): boolean {
    return (
      this.isSuperAdmin() || this.isAccountingdmin() || service?.endDate == null
    );
  }

  shouldEditPartnerBudgetedTime(): boolean {
    if (this.isSuperAdmin()) {
      return true;
    }
    if (
      (this.isAdmin() || this.isPROAdmin() || this.isAccountingdmin()) &&
      this.newService?.partnerAllocatedHours == null
    ) {
      return true;
    }
    return false;
  }

  shouldEditManagerBudgetedTime(): boolean {
    if (this.isSuperAdmin() || this.isAccountingdmin()) {
      return true;
    }
    if (
      (this.isAdmin() || this.isPROAdmin() || this.isAccountingdmin()) &&
      this.newService?.managerAllocatedHours == null
    ) {
      return true;
    }
    return false;
  }

  shouldEditStaffBudgetedTime(): boolean {
    if (this.isSuperAdmin() || this.isAccountingdmin()) {
      return true;
    }
    if (
      (this.isAdmin() || this.isPROAdmin() || this.isAccountingdmin()) &&
      this.newService?.staffAllocatedHours == null
    ) {
      return true;
    }
    return false;
  }

  loadEmployees() {
    this.isLoading = true;
    this.employeeService.getAllEmployeesForAdminWithoutRestriction().subscribe({
      next: (employees) => {
        this.isLoading = false;
        this.employees =
          employees.data?.filter((emp) => !emp.resignation) || [];
        this.filteredEmployeeList = [...this.employees];
        this.filteredReviewerList = [...this.employees];
        if (this.participantsInputControl) {
          this.filteredEmployees =
            this.participantsInputControl.valueChanges.pipe(
              startWith(""),
              map((value) => this._filterEmployees(value)),
            );
        }

        this.selectedEmployee = this.employees.find(
          (employee) => employee.id === this.newService?.employee?.id,
        );

        this.selectedReviewer = this.employees.find(
          (employee) => employee.id === this.newService?.reviewer?.id,
        );

        this.serviceForm.patchValue({
          employee: this.selectedEmployee,
        });
        this.serviceForm.patchValue({
          reviewer: this.selectedReviewer,
        });
      },
      error: (error) => {
        this.isLoading = false;
        this.alertType = "danger";
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  getSchedules() {
    this.isLoading = true;
    this.companyManager
      .getEmployeeTimeSpendForService(this.newService?.id)
      .subscribe({
        next: (res) => {
          this.timeLog = res.data ?? null;

          const hasLogs =
            !!this.timeLog &&
            (["partner", "manager", "staff"] as RoleGroupKey[]).some(
              (k) => this.timeLog![k].employees.length > 0,
            );

          if (!hasLogs) {
            this.alertMessage = "No Schedules added yet for this service";
          } else {
            this.generateLetterPDF();
          }
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  groupSchedulesByEmployee(schedules: Schedule[]): void {
    schedules?.forEach((schedule) => {
      const employeeId = schedule.employeeId;
      if (!this.groupedSchedules[employeeId ?? ""]) {
        this.groupedSchedules[employeeId ?? ""] = [];
      }
      this.groupedSchedules[employeeId ?? ""].push(schedule);
    });
  }

  getTotalTimeSpend(employeeId?: string): string {
    let timeSpend = "";
    const schedules: Schedule[] = this.groupedSchedules[employeeId ?? ""] || [];
    const totalMinutes = schedules.reduce((acc, schedule) => {
      const timeInMinutes =
        typeof schedule.timeSpendInMinutes === "string"
          ? parseInt(schedule.timeSpendInMinutes, 10)
          : schedule.timeSpendInMinutes || 0;

      return acc + timeInMinutes;
    }, 0);

    timeSpend = fmtTime(totalMinutes);
    return timeSpend;
  }

  async generateLetterPDF() {
    if (!this.timeLog) return;

    const pdf = new jsPDF();
    const headerUrl = "assets/logo.png";

    try {
      const headerDataURL = await this.getImageAsDataURL(headerUrl);

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const bottomLimit = pageHeight - 20;
      const topMargin = 20;

      // ---------- Helpers ----------
      const ensureSpace = (y: number, needed: number): number => {
        if (y + needed > bottomLimit) {
          pdf.addPage();
          return topMargin;
        }
        return y;
      };

      const fmtTime = (minutes?: number | string | null): string => {
        const mins = Number(minutes) || 0;
        return mins > 0 ? convertMinutesToTime(mins) : "00:00";
      };

      // "Feb 12 2026"
      const fmtDate = (value?: string): string => {
        const d = new Date(value ?? "");
        if (isNaN(d.getTime())) return "";
        return d
          .toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          })
          .replace(",", "");
      };

      const GREEN: [number, number, number] = [22, 140, 60];
      const RED: [number, number, number] = [200, 30, 30];

      // ---------- Header ----------
      const headerHeight = 16;
      pdf.addImage(headerDataURL, "JPEG", 10, 10, 110, headerHeight);

      const companyInfo = [
        "Office No. 1802, Silver Tower",
        "Marasi Drive, Business Bay",
        "Dubai, United Arab Emirates",
        "P.O Box: 19389",
        "TRN 105397535300003",
        "info@alyaauditors.com",
      ];

      const textYPosition = 5 + headerHeight + 12;
      const leftMargin = 10;
      const lineSpacing = 4;
      pdf.setTextColor(0, 0, 0);
      companyInfo.forEach((line, index) => {
        pdf.setFontSize(8);
        pdf.setFont("helvetica", "normal");
        pdf.text(line, leftMargin, textYPosition + index * lineSpacing);
      });

      const title = "Work Hours Report";
      pdf.setFontSize(12);
      pdf.setFont("helvetica", "bold");
      const titleX = (pdfWidth - pdf.getTextWidth(title)) / 2;
      const titleY = textYPosition + companyInfo.length * lineSpacing + 5;
      pdf.text(title, titleX, titleY);

      const lineY = titleY + 5;
      pdf.setLineWidth(0.5);
      pdf.line(10, lineY, pdfWidth - 10, lineY);

      // ---------- Client details ----------
      let y = lineY + 10;
      pdf.setFontSize(10);

      const clientName = this.newService?.company?.name;
      const serviceName = this.newService?.service?.name;

      pdf.setFont("helvetica", "bold");
      pdf.text("Client Name:", 10, y);
      pdf.setFont("helvetica", "italic");
      pdf.text(clientName ?? "", 40, y);
      y += 5;

      pdf.setFont("helvetica", "bold");
      pdf.text("Service:", 10, y);
      pdf.setFont("helvetica", "italic");
      pdf.text(serviceName ?? "", 40, y);

      if (this.newService?.fromDate && this.newService.toDate) {
        const period = `${formatDateToDMY(this.newService.fromDate)} - ${formatDateToDMY(this.newService.toDate)}`;
        y += 5;
        pdf.setFont("helvetica", "bold");
        pdf.text("Period:", 10, y);
        pdf.setFont("helvetica", "italic");
        pdf.text(period, 40, y);
      }

      y += 15;

      // ---------- Shared data ----------
      const sections: { key: RoleGroupKey; label: string }[] = [
        { key: "partner", label: "Partner" },
        { key: "manager", label: "Manager" },
        { key: "staff", label: "Staff" },
      ];

      const grandTotal = sections.reduce(
        (sum, s) => sum + (this.timeLog![s.key].usedInMinutes || 0),
        0,
      );
      const totalBudget = sections.reduce(
        (sum, s) => sum + (this.timeLog![s.key].allocatedInMinutes || 0),
        0,
      );

      // ---------- Budget vs Actual Hours (above employee details) ----------
      if (totalBudget > 0) {
        const bCol1 = 20; // Role
        const bCol2 = 80; // Budgeted
        const bCol3 = 115; // Used
        const bCol4 = 155; // Difference

        pdf.setTextColor(0, 0, 0);
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(11);
        pdf.text("Budget vs Actual Hours", bCol1, y);
        y += 8;

        pdf.setFontSize(10);
        pdf.text("Role", bCol1, y);
        pdf.text("Budgeted", bCol2, y);
        pdf.text("Used", bCol3, y);
        pdf.text("Difference", bCol4, y);
        pdf.setLineWidth(0.3);
        pdf.line(10, y + 2, pdfWidth - 10, y + 2);
        y += 8;

        const drawBudgetRow = (
          label: string,
          budget: number,
          used: number,
          bold = false,
        ) => {
          const diff = budget - used; // negative = over budget
          pdf.setFont("helvetica", bold ? "bold" : "normal");
          pdf.setTextColor(0, 0, 0);
          pdf.text(label, bCol1, y);
          pdf.text(fmtTime(budget), bCol2, y);
          pdf.text(fmtTime(used), bCol3, y);

          const over = diff < 0;
          const [r, g, b] = over ? RED : GREEN;
          pdf.setTextColor(r, g, b);
          pdf.setFont("helvetica", "bold");
          pdf.text(`${over ? "-" : ""}${fmtTime(Math.abs(diff))}`, bCol4, y);
          pdf.setTextColor(0, 0, 0);
          y += 8;
        };

        for (const { key, label } of sections) {
          const g = this.timeLog[key];
          drawBudgetRow(label, g.allocatedInMinutes || 0, g.usedInMinutes || 0);
        }

        pdf.line(10, y - 5, pdfWidth - 10, y - 5);
        drawBudgetRow("Total", totalBudget, grandTotal, true);

        pdf.setFont("helvetica", "italic");
        pdf.setFontSize(8);
        pdf.setTextColor(110, 110, 110);
        pdf.text(
          "Difference = Budgeted - Used. Green: within budget. Red: over budget.",
          bCol1,
          y - 2,
        );
        pdf.setTextColor(0, 0, 0);
        y += 10;
      }

      // ---------- Employee table header ----------
      const col1X = 10; // S/N
      const col2X = 20; // Name / Date
      const col3X = 100; // Designation
      const col4X = 160; // Time Spent

      y = ensureSpace(y, 30);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(11);
      pdf.text("Employee Time Details", col2X, y);
      y += 8;

      pdf.setFontSize(10);
      pdf.text("S/N", col1X, y);
      pdf.text("Employee Name", col2X, y);
      pdf.text("Designation", col3X, y);
      pdf.text("Time Spent", col4X, y);
      pdf.line(10, y + 2, pdfWidth - 10, y + 2);
      y += 10;

      // ---------- Role sections ----------
      let serialNumber = 1;

      for (const { key, label } of sections) {
        const group = this.timeLog[key];
        if (!group.employees.length) continue;

        y = ensureSpace(y, 25);
        pdf.setFillColor(238, 238, 238);
        pdf.rect(10, y - 5, pdfWidth - 20, 8, "F");
        pdf.setFont("helvetica", "bold");
        pdf.setFontSize(10);
        pdf.text(label, col2X, y);
        pdf.text(fmtTime(group.usedInMinutes), col4X, y);
        y += 9;

        for (const emp of group.employees) {
          y = ensureSpace(y, 16);
          pdf.setFont("helvetica", "bold");
          pdf.setFontSize(10);
          pdf.text(String(serialNumber), col1X, y);
          pdf.text(
            `${emp.employeeFirstName ?? ""} ${emp.employeeLastName ?? ""}`.trim(),
            col2X,
            y,
          );
          pdf.setFont("helvetica", "normal");
          pdf.text(emp.designation || "", col3X, y);
          pdf.setFont("helvetica", "bold");
          pdf.text(fmtTime(emp.totalTimeSpendInMinutes), col4X, y);
          y += 6;

          pdf.setFont("helvetica", "normal");
          pdf.setFontSize(9);
          pdf.setTextColor(90, 90, 90);
          for (const entry of emp.entries) {
            y = ensureSpace(y, 6);
            pdf.text(fmtDate(entry.loggedAt), col2X + 5, y);
            pdf.text(fmtTime(entry.timeSpendInMinutes), col4X, y);
            y += 5;
          }
          pdf.setTextColor(0, 0, 0);
          y += 4;

          serialNumber++;
        }

        y += 3;
      }

      // ---------- Grand total ----------
      y = ensureSpace(y, 12);
      pdf.setLineWidth(0.3);
      pdf.line(10, y - 4, pdfWidth - 10, y - 4);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10);
      pdf.text("Total:", col2X, y);
      pdf.text(fmtTime(grandTotal), col4X, y);
      y += 15;

      // ---------- Declaration ----------
      y = ensureSpace(y, 25);
      pdf.setFont("helvetica", "bold");
      pdf.setFontSize(10);
      pdf.text("Declaration:", leftMargin, y);

      pdf.setFont("helvetica", "normal");
      pdf.text(
        "We certify that the recorded time accurately reflects the actual hours worked for the service provided and that all details are true and correct to the best of our knowledge.",
        leftMargin,
        y + 5,
        { maxWidth: 190 },
      );

      pdf.save(`${clientName}-${serviceName}.pdf`);
    } catch (error) {
      this.isLoading = false;
      console.error(error);
    }
  }

  getImageAsDataURL(imageSource: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = imageSource;

      img.onload = () => {
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d");

        if (!context) {
          reject("Unable to get canvas context.");
          return;
        }

        canvas.width = img.width;
        canvas.height = img.height;

        context.drawImage(img, 0, 0);
        const dataURL = canvas.toDataURL("image/jpeg", 0.7);
        resolve(dataURL);
      };

      img.onerror = (error) => {
        reject("Error loading image: " + error);
      };
    });
  }

  goBack() {
    this.location.back();
  }

  clearHistoryState() {
    this.router.navigate([""], {
      state: {
        isFromCompanyDetails: false,
        isFromListServices: false,
        isFromCompanyInvoices: false,
        isFromInvoices: false,
      },
    });
  }

  onOpenReports() {
    const dialogConfig: any = {
      height: this.maxHeight,
      width: this.maxWidth,
      data: { companyService: this.newService, company: this.company },
    };
    this.dialog.open(ServiceReportsComponent, dialogConfig);
  }

  onOpenDocuments() {
    const dialogConfig: any = {
      height: this.maxHeight,
      width: this.maxWidth,
      data: { companyService: this.newService },
    };
    this.dialog.open(CompanyDocumentsComponent, dialogConfig);
  }

  downloadProposal(): void {
    this.companyManager
      .fetchSignedProposalUrlByCompanyService(this.newService?.id)
      .subscribe({
        next: (response) => {
          this.fileURL = response.url;
          this.isProforma = response.isProforma ?? false;
          this.proposalChecked = true;
          this.updateStatusAndPhaseDisabledState();
        },
        error: () => {
          this.proposalChecked = true;
          this.updateStatusAndPhaseDisabledState();
        },
      });
  }

  downloadFileFromURL() {
    const link = document.createElement("a");
    link.href = this.fileURL ?? "";
    link.target = "_blank";
    link.click();
  }

  getActivityLog() {
    const dialogConfig: any = {
      width: this.maxWidth,
      data: { companyService: this.newService },
    };
    this.dialog.open(ServiceActivityLogModalComponent, dialogConfig);
  }
  getConsultancy(): string {
    return this.company?.consultancy?.[0]?.name || "N/A";
  }
  closeAlert() {
    this.alertMessage = null;
    this.alertType = "info";
  }

  getInitials(firstName?: string, lastName?: string): string {
    const f = firstName?.[0]?.toUpperCase() ?? "";
    const l = lastName?.[0]?.toUpperCase() ?? "";
    return f + l;
  }

  getBgColor(employeeId?: string): string {
    const index = Math.abs(this.hashCode(employeeId!)) % this.colors.length;
    return this.colors[index];
  }

  getTextColor(bgColor: string): string {
    const r = parseInt(bgColor.substr(1, 2), 16);
    const g = parseInt(bgColor.substr(3, 2), 16);
    const b = parseInt(bgColor.substr(5, 2), 16);

    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 125 ? "black" : "white";
  }

  hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return hash;
  }

  getDocmanLink(event?: any) {
    event.stopImmediatePropagation();
    this.isDocmanLoading = true;
    this.docmanManager
      .getMagicLink(
        this.authService.getUser()?.employeeId,
        this.newService?.id ?? "",
      )
      .subscribe({
        next: (response) => {
          console.log("magic link response", response);
          window.open(response.magic_link, "_blank");
          this.isDocmanLoading = false;
        },
        error: (error) => {
          console.log("error getting magic link", error);
          this.alertType = "danger";
          this.alertMessage =
            error.message || "Something went wrong please try again later";
          this.isDocmanLoading = false;
        },
      });
  }

  showVatRegistrationModal(companyService?: CompanyService) {
    const dialogConfig: any = {
      width: this.maxHeight,
      maxWidth: this.maxWidth,
      data: {
        companyServiceId: this.newService?.id,
        checkList: this.vatCheckList,
        company: this.company,
        employeeEmail: this.newService?.employee?.email,
      },
    };
    const dialogRef = this.dialog.open(
      VatChecklistModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (result && companyService) {
        this.isLoading = true;
        this.companyManager.updateCompanyService(companyService).subscribe({
          next: () => {
            this.isLoading = false;
            this.getVatRegistrationStatisForService();
          },
          error: (error) => {
            this.isLoading = false;
            this.alertType = "danger";
            this.alertMessage =
              error.message || "Something went wrong please try again later";
          },
        });
      }
    });
  }

  getVatRegistrationStatisForService() {
    this.isLoading = true;
    const serviceId =
      this.route.snapshot.paramMap.get("companyServiceId") ?? "";
    if (this.newService?.id || serviceId) {
      this.accountingService
        .validateAccountingCompletion(this.newService?.id ?? serviceId)
        .subscribe({
          next: (response) => {
            this.isLoading = false;
            this.shouldShowVATRegistration =
              response.shouldShowVATRegistration ?? false;
            this.vatCheckList = response.checklist;
            this.isVatChecklistNeeded = response.isVatChecklistNeeded ?? false;
          },
          error: (error) => {
            this.isLoading = false;
            this.alertType = "danger";
            this.alertMessage =
              error.message || "Something went wrong please try again!!!";
          },
        });
    }
  }

  onEmployeeSearch(event: Event): void {
    const input = (event.target as HTMLInputElement).value.toLowerCase();
    this.filteredEmployeeList = this.employees.filter((emp) =>
      `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(input),
    );
  }

  onEmployeeDropdownOpen(isOpen: boolean): void {
    setTimeout(() => {
      if (this.employeeSearchInput) {
        this.employeeSearchInput.nativeElement.value = "";
        this.employeeSearchInput.nativeElement.focus();
      }
    });
    if (isOpen) {
      this.filteredEmployeeList = [...this.employees];
    }
  }

  cancelService(): void {
    this.openConfirmDialog();
  }

  openConfirmDialog(): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirmation",
        message: `Are you sure you want to ${this.newService?.cancelled ? "enable" : "cancel"} the service?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.companyManager.cancelCompanyService(this.newService).subscribe({
          next: (companyServices) => {
            if (this.newService) {
              this.newService.cancelled = !this.newService?.cancelled;
            }

            this.isLoading = false;
          },
          error: (error) => {
            this.isLoading = false;
            this.alertType = "danger";
            this.alertMessage =
              error.message || "Something went wrong please try again later";
          },
        });
      }
    });
  }

  getClientIntimationStatus() {
    const serviceId =
      this.route.snapshot.paramMap.get("companyServiceId") ?? "";
    if (this.newService?.id || serviceId) {
      this.accountingService
        .validateClientIntimation(this.newService?.id ?? serviceId)
        .subscribe({
          next: (response) => {
            this.shouldShowClientIntimation =
              response.shouldShowClientIntimation ?? false;
            this.isClientIntimationNeeded =
              response.isClientIntimationNeeded ?? false;
            this.clientIntimationChecklist = response.checklist;
          },
          error: () => {},
        });
    }
  }

  showClientIntimationModal(companyService?: CompanyService) {
    const dialogConfig: any = {
      maxWidth: "400px",
      data: {
        companyServiceId: this.newService?.id,
        checklist: this.clientIntimationChecklist,
      },
    };
    const dialogRef = this.dialog.open(
      ClientIntimationModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (result?.success && companyService) {
        this.companyManager.updateCompanyService(companyService).subscribe({
          next: () => {
            this.isLoading = false;
            this.getVatRegistrationStatisForService();
          },
          error: (error) => {
            this.isLoading = false;
            this.alertType = "danger";
            this.alertMessage =
              error.message || "Something went wrong please try again later";
          },
        });
      }
      this.getClientIntimationStatus();
    });
  }

  showAlert(message: string, type: string = "success", autoDismiss = true) {
    this.alertMessage = message;
    this.alertType = type;

    if (autoDismiss) {
      setTimeout(() => {
        this.closeAlert();
      }, 3000); // 3 seconds
    }
  }

  onReviewerDropdownOpen(opened: boolean) {
    if (opened) {
      this.filteredReviewerList = this.employees; // same source list as employee dropdown
    }
  }

  onReviewerSearch(event: Event) {
    const searchTerm = (event.target as HTMLInputElement).value.toLowerCase();
    this.filteredReviewerList = this.employees.filter((emp) =>
      `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(searchTerm),
    );
  }

  shouldShowReviewerField(): boolean {
    const selectedStatus = this.serviceForm.get("status")?.value;
    console.log("selected STatus", selectedStatus);
    return selectedStatus?.name === "MR Review"; // match whatever type value your backend actually uses
  }

  updateReviewerValidator(): void {
    const reviewerControl = this.serviceForm.get("reviewer");
    const status = this.serviceForm.get("status")?.value;

    if (status?.name === "MR Review") {
      reviewerControl?.setValidators([Validators.required]);
    } else {
      reviewerControl?.clearValidators();
    }
    reviewerControl?.updateValueAndValidity();
  }

  private updateStatusAndPhaseDisabledState(): void {
    const hasProposal =
      (this.fileURL && this.fileURL.trim() !== "") || this.isProforma == true;
    console.log("hasProposal", hasProposal);
    const statusControl = this.serviceForm.get("status");
    const phaseControl = this.serviceForm.get("phase");

    if (hasProposal) {
      statusControl?.enable({ emitEvent: true });
      phaseControl?.enable({ emitEvent: true });
    } else {
      statusControl?.disable({ emitEvent: true });
      phaseControl?.disable({ emitEvent: true });
    }
  }

  getOverflowNames(participants: Employee[]): string {
    return participants
      .slice(4)
      .map((p) => `${p.firstName} ${p.lastName}`)
      .join(", ");
  }

  getImageUrl(employeeId?: string): string | null {
    const employee = this.employees.find((emp) => emp.id === employeeId);
    return employee?.imageUrl || null;
  }

  getServiceRefferels() {
    const serviceId =
      this.route.snapshot.paramMap.get("companyServiceId") ?? "";
    if (this.newService?.id || serviceId) {
      this.companyManager
        .getServiceReferrals(this.newService?.id ?? serviceId)
        .subscribe({
          next: (response) => {
            this.refferels = response.referrals;
          },
          error: () => {},
        });
    }
  }

  openReferralDialog() {
    if (this.isSuperAdmin() || this.isAdmin()) {
      const dialogConfig: any = {
        maxHeight: this.maxHeight,
        width: this.maxWidth,
        data: {
          companyService: this.newService,
          existingReferrals: this.refferels,
        },
        autoFocus: "dialog",
      };
      let ref = this.dialog.open(ReferToDialogComponent, dialogConfig);

      ref.beforeClosed().subscribe((result) => {
        this.getServiceRefferels();
      });
    }
  }

  isWorkDurationOverdue(): boolean {
    if (!this.newService?.endDate) return false;
    if (this.newService.status?.type === "COMPLETED") return false;
    return (
      new Date(this.newService.endDate) < new Date(new Date().toDateString())
    );
  }
}

// Always returns something printable, even for 0 / null / undefined / "0"
const fmtTime = (minutes?: number | string | null): string => {
  const mins = Number(minutes) || 0;
  return mins > 0 ? convertMinutesToTime(mins) : "00:00";
};
