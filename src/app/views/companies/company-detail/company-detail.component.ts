import {
  Component,
  Input,
  OnInit,
  ChangeDetectorRef,
  inject,
  ViewChild,
  ElementRef,
  CUSTOM_ELEMENTS_SCHEMA,
} from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { Company } from "../../../model/company";
import { CompanyService, Pagination } from "../../../model/company-service";
import { ServiceCategory } from "../../../model/service-category";
import { Period, Phase, Service, Status } from "../../../model/service";
import { CompanyEmployee, Employee } from "../../../model/employe";
import { CompanyManager } from "../company.manager";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatExpansionModule, MatAccordion } from "@angular/material/expansion";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectChange, MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { MatTab, MatTabGroup } from "@angular/material/tabs";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { EmployeeService } from "../../employees/employee.service";
import { dateRangeValidator } from "../../../common/validator";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { CompanyDocumentsComponent } from "./documents/company-documents/company-documents.component";
import { ActivatedRoute, Router } from "@angular/router";
import { ServiceFilterRequest } from "../../../model/service-filter-request";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { AuthService } from "../../auth/auth.service";
import { InvoiceComponent } from "../../invoice/invoice.component";
import { CompanyModalComponent } from "../company-modal/company-modal.component";
import { ServiceReportsComponent } from "../company-service-detail/service-reports/service-reports.component";
import { Location } from "@angular/common";
import { DashboardService } from "../../home/dashboard.service";
import { ServiceInsightsResponse } from "../../../../app/model/service-insight";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { map, Observable, startWith } from "rxjs";
import { MatChipsModule } from "@angular/material/chips";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { CompanyEmployeeModalComponent } from "../company-employee/company-employee-modal/company-employee-modal.component";
import { CompanyFtaAccountComponent } from "./company-fta-account/company-fta-account.component";
import { FEATURES } from "../../../common/features";

@Component({
  selector: "app-company-detail",
  templateUrl: "./company-detail.component.html",
  styleUrls: ["./company-detail.component.scss"],
  standalone: true,
  imports: [
    CommonModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatExpansionModule,
    MatAccordion,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTab,
    MatTabGroup,
    MatCardModule,
    MatProgressBarModule,
    NgbAlertModule,
    ReactiveFormsModule,
    MatPaginatorModule,
    MatAutocompleteModule,
    MatChipsModule,
    CompanyFtaAccountComponent,
  ],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class CompanyDetailComponent implements OnInit {
  readonly features = FEATURES;
  @ViewChild("employeeSearch")
  employeeSearchInput?: ElementRef<HTMLInputElement>;
  @Input() company?: Company;
  dialog = inject(MatDialog);
  COMPANY_SERVICES: CompanyService[] = [];

  dataSource: CompanyService[] = [];
  panelOpenState = false;
  isServiceEnabled: boolean | undefined = undefined;
  addButtonTitle = "Add Service";
  selectedService?: Service;
  categories: ServiceCategory[] = [];

  selectedCategory?: string;
  selectedCategoryIndex = 0;
  displayedColumns: string[] = [
    "number",
    "name",
    "fromdate",
    "todate",
    "startdate",
    "enddate",
    "employee",
    "status",
    "actions",
  ];

  services: Service[] = [];
  employees: Employee[] = [];
  period = Period;
  isLoading = false;
  isLoadingServiceStatus = false;
  isLoadingCompanyDetails = false;
  isLoadingServices = false;
  newService: CompanyService = {
    employee: undefined,
    status: undefined,
    fromDate: undefined,
    toDate: undefined,
    startDate: undefined,
    endDate: undefined,
    officialDeadline: undefined,
    service: undefined,
  };

  alertMessage: string | null = null;
  alertType: string = "info";
  isError = false;
  isFromAndToDateValid = true;
  isStartAndEndDateValid = true;
  serviceForm!: FormGroup;
  shouldShowPhase = false;
  @ViewChild("uploader") uploader!: ElementRef<HTMLInputElement>;
  uploadProgress: number = 0;
  showMore = true;

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 10,
  };

  pageIndex = 0;
  filter: ServiceFilterRequest;
  role: string | null = null;
  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;
  isSidebarOpen: boolean = false;
  selectedPhase?: Phase;
  employeeId: string | null = "-1";
  isEmployee?: boolean;
  colors: string[] = [
    "#007bff",
    "#28a745",
    "#ffc107",
    "#dc3545",
    "#6f42c1",
    "#fd7e14",
    "#20c997",
  ];
  selectedEmployees: Employee[] = [];
  companyServicesCountByCategories: ServiceInsightsResponse | null = null;
  categoryLabels: string[] = [];
  filteredEmployeeList: Employee[] = [];

  @ViewChild("participantsInput")
  participantsInput?: ElementRef<HTMLInputElement>;

  get participantsInputControl(): FormControl {
    return this.serviceForm?.get("participantsInput") as FormControl;
  }
  filteredEmployees: Observable<Employee[]> = new Observable<Employee[]>();
  separatorKeysCodes: number[] = [ENTER, COMMA];
  skeletonRows = Array.from({ length: 10 });
  constructor(
    private router: Router,
    private fb: FormBuilder,
    private changeDetectorRefs: ChangeDetectorRef,
    private companyManager: CompanyManager,
    private employeeService: EmployeeService,
    private route: ActivatedRoute,
    private authService: AuthService,
    private location: Location,
    private dashboardService: DashboardService,
  ) {
    this.buildForm();
    this.filter = {
      categories: [],
      companies: [],
      showCancelled: true,
    };
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId ?? null;
    this.isEmployee =
      this.authService.getUser()?.role?.toLowerCase() === "employee";

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });

    if (history.state.company) {
      this.company = history.state.company;
    }
  }

  buildForm() {
    this.serviceForm = this.fb.group(
      {
        service: [null, [Validators.required]],
        fromDate: [null],
        toDate: [null],
        startDate: [null],
        endDate: [null],
        officialDeadline: [null],
        timeSpend: [null, Validators.pattern("^([0-9]+h)?([0-9]+m)?$")],
        partnerAllocatedHours: [
          null,
          Validators.pattern("^([0-9]+h)?([0-9]+m)?$"),
        ],
        managerAllocatedHours: [
          null,
          Validators.pattern("^([0-9]+h)?([0-9]+m)?$"),
        ],
        staffAllocatedHours: [
          null,
          [Validators.required, Validators.pattern("^([0-9]+h)?([0-9]+m)?$")],
        ],
        employee: [null],
        status: [null],
        remarks: [null],
        phase: [null],
        participantsInput: new FormControl({
          value: "",
          disabled: false,
        }),
      },
      { validators: dateRangeValidator() },
    );
    this.filteredEmployees = this.participantsInputControl?.valueChanges?.pipe(
      startWith(""),
      map((value) => this._filterEmployees(value)),
    );
    this.updateDateValidators();
  }

  updateDateValidators() {
    if (this.newService.service?.period === this.period.Range) {
      this.serviceForm.get("fromDate")?.setValidators(Validators.required);
      this.serviceForm.get("toDate")?.setValidators(Validators.required);
    } else {
      this.serviceForm.get("fromDate")?.clearValidators();
      this.serviceForm.get("toDate")?.clearValidators();
    }

    if (!this.newService.service?.hasOfficialDeadline) {
      this.serviceForm.get("officialDeadline")?.clearValidators();
    }
    this.serviceForm.get("officialDeadline")?.updateValueAndValidity();
    this.serviceForm.get("fromDate")?.updateValueAndValidity();
    this.serviceForm.get("toDate")?.updateValueAndValidity();
  }

  ngOnInit(): void {
    const companyId = this.route.snapshot.paramMap.get("id");
    if (companyId) {
      this.newService.companyId = companyId;
      this.loadCompany(companyId);
    }
    this.loadEmployees();
    this.loadCategories();
  }

  loadCompany(companyId: string) {
    this.isLoadingCompanyDetails = true;
    this.companyManager.getCompany(companyId).subscribe({
      next: (company) => {
        this.company = company;
        this.isLoadingCompanyDetails = false;
        this.changeDetectorRefs.detectChanges();
      },
      error: (error) => {
        this.isLoading = false;
        this.isLoadingCompanyDetails = false;
        this.alertType = "danger";
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
    this.serviceForm?.reset();
  }

  loadCategories() {
    this.isLoading = true;
    this.isLoadingServiceStatus = true;
    this.isLoadingServices = true;
    this.companyManager.getCategories().subscribe({
      next: (categories) => {
        this.categories = categories;
        this.selectedCategory = categories[0]?.id;
        this.loadServices();
        this.loadCompanyServices();
        this.getCompanyServicesCountByCategories();
      },
      error: (error) => {
        this.isLoading = false;
        this.isLoadingServiceStatus = false;
        this.isLoadingServices = false;
        this.alertType = "danger";
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  loadServices() {
    this.companyManager.getServices(this.selectedCategory ?? "").subscribe({
      next: (services) => {
        this.services = services;
        this.changeDetectorRefs.detectChanges();
      },
      error: (error) => {
        this.alertType = "danger";
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  loadCompanyServices() {
    this.isLoadingServices = true;
    let companyId = this.company?.id ?? this.newService.companyId;
    if (companyId && this.selectedCategory) {
      this.filter.companies = [];
      this.filter.categories = [];
      this.filter.companies?.push(companyId);
      this.filter.categories?.push(this.selectedCategory);
      if (this.isEmployee) {
        this.filter.employees = [];
        this.filter.employees?.push(this.employeeId ?? "");
      }
      this.companyManager
        .getAllCompanyServicesOfCompany(this.filter, this.pagination)
        .subscribe({
          next: (companyServices) => {
            this.dataSource = companyServices.data || [];
            this.pagination = companyServices.pagination || {
              totalPages: 0,
              totalRecords: 0,
              currentPage: 1,
              pageSize: 10,
            };
            this.isLoadingServices = false;
            this.isLoading = false;
          },
          error: (error) => {
            this.isLoadingServices = false;
            this.isLoading = false;
            this.alertMessage =
              error.message || "Something went wrong please try again later";
          },
        });
    } else {
      this.isLoading = false;
      this.isLoadingServices = false;
    }
  }

  addService() {
    if (this.isFromAndToDateValid && this.isStartAndEndDateValid) {
      this.newService.categoryId = this.selectedCategory;
      this.newService.companyId = this.company?.id;

      if (this.serviceForm?.valid) {
        this.newService = {
          ...this.newService,
          employee: this.serviceForm.get("employee")?.value,
          status: this.serviceForm.get("status")?.value,
          fromDate: this.serviceForm.get("fromDate")?.value ?? null,
          toDate: this.serviceForm.get("toDate")?.value ?? null,
          startDate: this.serviceForm.get("startDate")?.value ?? null,
          endDate: this.serviceForm.get("endDate")?.value ?? null,
          officialDeadline:
            this.serviceForm.get("officialDeadline")?.value ?? null,
          timeSpend: this.serviceForm.get("timeSpend")?.value,
          partnerAllocatedHours: this.serviceForm.get("partnerAllocatedHours")
            ?.value,
          managerAllocatedHours: this.serviceForm.get("managerAllocatedHours")
            ?.value,
          staffAllocatedHours: this.serviceForm.get("staffAllocatedHours")
            ?.value,
          remarks: this.serviceForm.get("remarks")?.value,
          phaseId: this.serviceForm.get("phase")?.value?.id,
          docmanCompanyId: this.company?.docmanCompanyId,
          participants: this.selectedEmployees,
        };
      }

      this.isLoading = true;

      this.companyManager.addCompanyService(this.newService).subscribe({
        next: (service) => {
          this.newService.id = service.companyService.id;
          this.newService.company = this.company;
          this.isLoading = false;
          this.newService = {
            employee: undefined,
            status: undefined,
            fromDate: null,
            toDate: null,
            startDate: null,
            endDate: null,
            officialDeadline: null,
            service: undefined,
          };
          this.panelOpenState = !this.panelOpenState;
          this.loadCompanyServices();
          this.getCompanyServicesCountByCategories();
        },
        error: (error) => {
          this.isLoading = false;
          this.alertType = "danger";
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
    } else {
      this.compareStartAndEndDates();
      this.compareFromAndToDates();
    }
  }

  loadEmployees() {
    this.employeeService.getAllEmployeesForAdminWithoutRestriction().subscribe({
      next: (employees) => {
        this.employees =
          employees.data?.filter((emp) => !emp.resignation) || [];
        this.filteredEmployeeList = [...this.employees];
        this.filteredEmployees =
          this.participantsInputControl?.valueChanges?.pipe(
            startWith(""),
            map((value) => this._filterEmployees(value)),
          );
        this.changeDetectorRefs.detectChanges();
      },
      error: (error) => {
        this.alertType = "danger";
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.changeDetectorRefs.detectChanges();
      },
    });
  }

  onCategoryChange(event: any) {
    this.selectedCategoryIndex = event.index;
    this.selectedCategory = this.categories[this.selectedCategoryIndex].id;
    this.dataSource = [];
    this.isServiceEnabled = undefined;
    this.loadServices();
    this.loadCompanyServices();
    this.serviceForm?.reset();
    this.serviceForm?.markAsPristine();
    this.getServiceStatus();
  }

  onServiceChange(service: Service) {
    this.selectedService = service;
    this.newService.service = service;
    if (service?.statuses?.length) {
      let todo: Status[] = service.statuses.filter(
        (status) => status.type === "TODO",
      );
      if (todo?.length) {
        this.newService.status = todo[0];
        this.serviceForm.get("status")?.setValue(todo[0]);
      }
    }

    this.updateDateValidators();
    this.changeDetectorRefs.detectChanges();
  }

  onOpenModal(companyService: CompanyService) {
    const url = `companies/${companyService.companyId}/service/${companyService.id}`;
    this.router.navigate([url], {
      state: {
        companyService: companyService,
        employees: this.employees,
        isFromCompanyDetails: true,
      },
    });
  }

  deleteService(event: Event, serviceToDelete: CompanyService) {
    event.stopImmediatePropagation();
    this.openConfirmDialog(serviceToDelete);
  }

  closeAlert() {
    this.alertMessage = null;
    this.alertType = "info";
  }

  compareStartAndEndDates() {
    const startDateOnly = this.toDateOnly(
      this.serviceForm.get("startDate")?.value,
    );
    const endDateOnly = this.toDateOnly(this.serviceForm.get("endDate")?.value);

    console.log("startdate only", startDateOnly);
    console.log("enddate only", endDateOnly);
    this.isStartAndEndDateValid =
      !startDateOnly || !endDateOnly || startDateOnly <= endDateOnly;

    if (!this.isStartAndEndDateValid) {
      this.serviceForm.get("startDate")?.setErrors({ dateInvalid: true });
      this.serviceForm.get("endDate")?.setErrors({ dateInvalid: true });
    } else {
      this.serviceForm.get("startDate")?.setErrors(null);
      this.serviceForm.get("endDate")?.setErrors(null);
    }
    this.changeDetectorRefs.detectChanges();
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
    this.changeDetectorRefs.detectChanges();
  }

  openConfirmDialog(companyServiceToDelete: CompanyService): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete the service?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.companyManager
          .deleteCompanyService(companyServiceToDelete.id)
          .subscribe({
            next: (companyServices) => {
              this.dataSource = this.dataSource.filter(
                (companyService) =>
                  companyService.id !== companyServiceToDelete.id,
              );
              this.isLoading = false;
              this.changeDetectorRefs.detectChanges();
              this.getCompanyServicesCountByCategories();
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

  onOpenDocuments(event: Event, companyService: CompanyService) {
    event.stopImmediatePropagation();

    const dialogConfig: any = {
      height: this.maxHeight,
      width: this.maxWidth,
      data: { companyService: companyService },
    };
    this.dialog.open(CompanyDocumentsComponent, dialogConfig);
  }

  get shouldShowPhaseField(): boolean {
    const status = this.serviceForm?.get("status")?.value;
    if (!status || !status?.type) {
      return false;
    }
    const hasPhases = this.newService.service?.hasPhase ?? false;
    return hasPhases && status?.type !== "TODO";
  }

  onOpenReports(event: Event, companyService: CompanyService) {
    event.stopImmediatePropagation();
    const dialogConfig: any = {
      height: this.maxHeight,
      width: this.maxWidth,
      data: { companyService: companyService, company: this.company },
    };
    this.dialog.open(ServiceReportsComponent, dialogConfig);
  }

  onPageChange(event?: PageEvent) {
    if (event) {
      if (this.pagination.pageSize !== event.pageSize) {
        this.pagination.pageSize = event.pageSize;
        this.pagination.currentPage = 1;
        this.pageIndex = 0;
      } else {
        this.pagination.currentPage = (event.pageIndex || 0) + 1;
        this.pageIndex = event.pageIndex || 0;
      }
      this.loadCompanyServices();
    }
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

  showInvoice(): boolean {
    return (
      this.role?.toLowerCase() !== "restrictedadmin" &&
      this.role?.toLowerCase() !== "restrictedemployee"
    );
  }

  onOpenInvoices(event: Event, companyService: CompanyService) {
    event.stopImmediatePropagation();
    const dialogConfig: any = {
      maxWidth: `${this.maxWidth}px`,
      height: `${this.maxHeight}px`,
      data: {
        companyServiceId: companyService.id,
        service: companyService.service,
        company: companyService.company,
      },
      panelClass: "custom-modal-class", // Optional: Add a custom class for further styling
    };

    this.dialog.open(InvoiceComponent, dialogConfig);
  }

  onPhaseChange(event: MatSelectChange): void {
    const selectedPhase = event.value;
    this.selectedPhase = selectedPhase;
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() == "superadmin" ||
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin" ||
      this.role?.toLowerCase() === "proadmin" ||
      this.role?.toLowerCase() === "accountingadmin" ||
      this.role?.toLowerCase() === "hr&marketingadmin" ||
      this.role?.toLowerCase() == "marketingadmin"
    );
  }

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() == "superadmin";
  }

  showEnableOrDisableService(): boolean {
    return (
      this.role?.toLowerCase() === "superadmin" ||
      this.role?.toLowerCase() === "admin"
    );
  }
  navigate(url: string): void {
    this.router.navigateByUrl(url);
  }

  openInvoices() {
    let companyId = this.company?.id ?? this.newService.companyId;
    const url = `companies/${companyId}/invoices`;
    this.router.navigate([url], { state: { company: this.company } });
  }

  openGenerateReceipt() {
    let companyId = this.company?.id ?? this.newService.companyId;
    const url = `companies/${companyId}/receipts`;
    this.router.navigate([url], { state: { company: this.company } });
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

  async openProposals() {
    let companyId = this.company?.id ?? this.newService.companyId;
    const url = `companies/${companyId}/proposals`;
    this.router.navigate([url], { state: { company: this.company } });
  }

  async openKYC() {
    let companyId = this.company?.id ?? this.newService.companyId;
    const url = `companies/${companyId}/kyc`;
    this.router.navigate([url], { state: { company: this.company } });
  }

  getConsultancy(): string {
    return this.company?.consultancy?.[0]?.name || "N/A";
  }

  enableOrDisableService() {
    this.isLoading = true;
    this.companyManager
      .enableOrDisableService(
        this.company?.id ?? this.newService.companyId ?? "",
        this.selectedCategory ?? "",
        !this.isServiceEnabled,
      )
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.isServiceEnabled = !this.isServiceEnabled;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertType = "danger";
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  getServiceStatus() {
    this.isLoadingServiceStatus = true;
    this.companyManager
      .getServiceStatus(
        this.company?.id ?? this.newService.companyId ?? "",
        this.selectedCategory ?? "",
      )
      .subscribe({
        next: (response) => {
          this.isServiceEnabled = response.isEnabled;
          this.isLoadingServiceStatus = false;
        },
        error: (error) => {
          this.isLoadingServiceStatus = false;
          this.isServiceEnabled = undefined;
          this.alertType = "danger";
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  editCompany() {
    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      height: `${this.maxHeight}px`,
      data: this.company,
    };

    const dialogRef = this.dialog.open(CompanyModalComponent, dialogConfig);
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        let companyId = this.company?.id ?? this.newService.companyId;
        this.loadCompany(companyId ?? "");
      }
    });
  }

  getInitials(firstName?: string, lastName?: string): string {
    const f = firstName?.[0]?.toUpperCase() ?? "";
    const l = lastName?.[0]?.toUpperCase() ?? "";
    return f + l;
  }

  getBgColor(employeeId: string): string {
    const index = Math.abs(this.hashCode(employeeId)) % this.colors.length;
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
  showProposals() {
    if (this.isAdmin() || this.role?.toLowerCase() === "employee") {
      return true;
    } else {
      return false;
    }
  }

  goBackToClients() {
    // this.location.back();
  }

  getCompanyServicesCountByCategories() {
    let companyId = this.company?.id ?? this.newService.companyId;
    this.dashboardService
      .getCompanyServicesCountByCategories([companyId ?? ""])
      .subscribe({
        next: (response) => {
          this.companyServicesCountByCategories = response;
          this.updateCategoryLabels();
          this.getServiceStatus();
        },
        error: (error) => {
          this.isLoadingServiceStatus = false;
        },
      });
  }

  updateCategoryLabels() {
    if (
      !this.categories.length ||
      !this.companyServicesCountByCategories?.data?.categoryWise
    ) {
      this.categoryLabels = this.categories.map((c) => c.name);
      return;
    }

    this.categoryLabels = this.categories.map((category) => {
      const countData =
        this.companyServicesCountByCategories!.data.categoryWise.find(
          (item) => item.category.id === category.id,
        );

      const total = countData?.totalServices || 0;
      return `${category.name} (${total})`;
    });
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

  isRowStriked(service: CompanyService): boolean {
    return service.cancelled ?? false; // Example condition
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

  isEmpty(value: any): boolean {
    if (value == null) return true; // null or undefined
    if (typeof value === "string") {
      return value.trim() === ""; // empty or only whitespace
    }
    return false;
  }

  canCreateService(): boolean {
    if (!this.company) {
      return false;
    }

    const requiredFields: (keyof Company)[] = [
      "name",
      "address",
      "email",
      "phoneNumber",
      "contactPerson",
      "legalType",
      "registrationAuthority",
      "financialYearStartDate",
      "financialYearEndDate",
    ];

    return requiredFields.every((field) => {
      const value = this.company?.[field];
      return value !== null && value !== undefined && value !== "";
    });
  }

  getMissingRequiredFields(): string[] {
    if (!this.company) {
      return ["Company data not loaded"];
    }

    const requiredFieldLabels: { field: keyof Company; label: string }[] = [
      { field: "name", label: "Name" },
      { field: "address", label: "Address" },
      { field: "email", label: "Email" },
      { field: "phoneNumber", label: "Phone Number" },
      { field: "contactPerson", label: "Contact Person" },
      { field: "legalType", label: "Legal Type" },
      { field: "registrationAuthority", label: "Registration Authority" },
      { field: "financialYearStartDate", label: "Financial Year Start Date" },
      { field: "financialYearEndDate", label: "Financial Year End Date" },
    ];

    return requiredFieldLabels
      .filter(({ field }) => {
        const value = this.company?.[field];
        return value === null || value === undefined || value === "";
      })
      .map(({ label }) => label);
  }

  editAccountManager(event: Event) {
    event.stopImmediatePropagation();
    let companyEmployee: CompanyEmployee = {
      companyId: this.company?.id ?? this.newService.companyId,
      accountManagers: this.company?.accountManagers ?? [],
      companyName: this.company?.name ?? "",
    };
    const dialogRef = this.dialog.open(CompanyEmployeeModalComponent, {
      maxWidth: "500px",
      width: "500px",
      data: companyEmployee,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        let accountManagers = result.accountManagers;
        let accountManagerIds: string[] = accountManagers
          .map((accountManager: Employee) => accountManager.id)
          .filter((id: string): id is string => id !== undefined);

        this.employeeService
          .updateAccountManagersForCompany(
            accountManagerIds,
            companyEmployee.companyId,
          )
          .subscribe({
            next: (response) => {
              let companyId = this.company?.id ?? this.newService.companyId;
              this.loadCompany(companyId ?? "");
            },
            error: (error) => {
              this.alertMessage =
                error.message || "Something went wrong, please try again.";
            },
          });
      }
    });
  }

  getCurrentFinancialYearLabel(): string {
    if (
      !this.company?.financialYearStartDate ||
      !this.company?.financialYearEndDate
    ) {
      return "";
    }

    let start = new Date(this.company.financialYearStartDate);
    let end = new Date(this.company.financialYearEndDate);
    const today = new Date();
    const stripTime = (d: Date) =>
      new Date(d.getFullYear(), d.getMonth(), d.getDate());
    while (stripTime(end) < stripTime(today)) {
      const nextStart = new Date(end);
      nextStart.setDate(nextStart.getDate() + 1);

      const nextEnd = new Date(nextStart);
      nextEnd.setFullYear(nextEnd.getFullYear() + 1);
      nextEnd.setDate(nextEnd.getDate() - 1);

      start = nextStart;
      end = nextEnd;
    }

    const fmt = (d: Date) =>
      d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    return `${fmt(start)} - ${fmt(end)}`;
  }

  canManageFta(): boolean {
    return ["superadmin", "accountingadmin", "admin", "employee"].includes(
      this.role?.toLowerCase() ?? "",
    );
  }
}
