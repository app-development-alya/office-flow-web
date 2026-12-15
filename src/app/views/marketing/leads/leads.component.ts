import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  OnInit,
  ViewChild,
} from "@angular/core";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { MatButton, MatIconButton } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import { MatDialog } from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { Router } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Observable, startWith, map, from } from "rxjs";
import { Company } from "../../../../app/model/company";
import { Pagination } from "../../../../app/model/company-service";
import { Region } from "../../../../app/model/region";
import { toUser } from "../../../../app/model/user";
import { AuthService } from "../../auth/auth.service";
import { LeadManager } from "../../marketing/leads/leads.manager";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { RegionService } from "../../regions/region.service";
import * as XLSX from "xlsx";
import { Lead, LeadDraft } from "../../../../app/model/lead";
import { LeadModalComponent } from "./lead-modal/lead-modal.component";
import { dateRangeValidator } from "../../../../app/common/validator";
import { MatCardModule } from "@angular/material/card";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { endOfDay, startOfDay } from "date-fns";
import { Country, COUNTRIES } from "../../../../app/model/country";
import { EventBusService } from "../../../../app/common/event-bus-service";
import { EmployeeService } from "../../employees/employee.service";
import { formatDateToDMY } from "../../../common/date.format";
import { Employee } from "../../../model/employe";
import { Filter } from "../../../model/filter";
import { AIManager } from "../../ai-chat/ai-manager";
import {
  debounceTime,
  distinctUntilChanged,
  switchMap,
  tap,
  catchError,
} from "rxjs/operators";
import { of } from "rxjs"; // add to your existing rxjs import
import { CompanyManager } from "../../companies/company.manager";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { AiFeaturesService } from "../../../common/services/ai-features.service";

@Component({
  selector: "app-leads",
  standalone: true,
  imports: [
    MatTableModule,
    MatButton,
    MatIcon,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    CommonModule,
    MatExpansionModule,
    MatFormField,
    MatLabel,
    MatInputModule,
    NgbAlertModule,
    MatProgressBarModule,
    ReactiveFormsModule,
    MatPaginatorModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    FormsModule,
    MatCardModule,
    MatDatepickerModule,
    MatIconButton,
    MatProgressSpinnerModule,
  ],
  templateUrl: "./leads.component.html",
  styleUrl: "./leads.component.scss",
})
export class LeadsComponent implements OnInit {
  @ViewChild("statusInput") statusInput?: ElementRef<HTMLInputElement>;
  @ViewChild("employeeInput") employeeInput?: ElementRef<HTMLInputElement>;
  filterForm: FormGroup;
  leadForm: FormGroup;
  selectedCompany!: Company;
  dialog = inject(MatDialog);
  displayedColumns: string[] = [
    "name",
    "address",
    "email",
    "phone",
    "status",
    "source",
    "actions",
  ];
  dataSource: Lead[] = [];
  isLoading = false;
  alertMessage: string | null = null;

  panelOpenState = false;
  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 10,
  };

  pageIndex = 0;
  searchTerm?: string;

  role: string | null = null;
  fromDate?: Date | null = null;
  toDate?: Date | null = null;
  isFilterPanelOpen = false;
  countries: Country[] = COUNTRIES;

  sources: string[] = [
    "Google Organic",
    "Google Ads",
    "Meta Ads",
    "LindkedIn Ads",
    "Website Forms",
    "Referral",
    "Direct Calls",
    "Field Visit",
    "Lead Discovery",
  ];

  statuses: any[] = [
    { name: "Not Converted", value: 0 },
    { name: "Converted", value: 1 },
    { name: "Rejected", value: 2 },
  ];

  filteredStatuses: Observable<any[]> = new Observable<any[]>();
  selectedStatuses: any[] = [];
  currentFilter: any;

  get statusInputControl(): FormControl {
    return this.filterForm?.get("statusInput") as FormControl;
  }
  separatorKeysCodes: number[] = [ENTER, COMMA];
  regionPagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 99999,
  };

  regions: Region[] = [];
  isLoadingEmployees = false;
  selectedRegions: number[] = [];
  employees: Employee[] = [];
  filteredEmployees: Observable<Employee[]> = new Observable<Employee[]>();
  selectedEmployees: Employee[] = [];
  get employeeInputControl(): FormControl {
    return this.filterForm?.get("employeeInput") as FormControl;
  }

  appliedFilters: Filter[] = [];
  authorities: string[] = [
    "Abu Dhabi Department of Economic Development (ADDED)",
    "Abu Dhabi Global Market (ADGM)",
    "Ajman Department of Economic Development (Ajman DED)",
    "Ajman Free Zone (AFZ)",
    "Department of Economy and Tourism Dubai (DET)",
    "Dubai Airport Free Zone Authority (DAFZA)",
    "Dubai Development Authority (DDA)",
    "Dubai International Financial Centre (DIFC)",
    "Dubai Multi Commodities Centre (DMCC)",
    "Dubai South",
    "Fujairah Creative City",
    "Fujairah Department of Industry and Economy",
    "Fujairah Free Zone (FFZ)",
    "Hamriyah Free Zone Authority (HFZA)",
    "International Free Zone Authority (IFZA)",
    "Jebel Ali Free Zone Authority (JAFZA)",
    "Khalifa Economic Zones Abu Dhabi (KEZAD)",
    "Masdar City Free Zone",
    "Meydan Free Zone",
    "RAK Digital Assets Oasis (RAK DAO)",
    "Ras Al Khaimah Department of Economic Development (RAK DED)",
    "Ras Al Khaimah Economic Zone (RAKEZ)",
    "Sharjah Airport International Free Zone (SAIF Zone)",
    "Sharjah Department of Economic Development (SEDD)",
    "Sharjah Media City (SHAMS)",
    "Umm Al Quwain Department of Economic Development (UAQ DED)",
    "Umm Al Quwain Free Trade Zone (UAQ FTZ)",
  ];
  filteredAuthorities!: Observable<string[]>;
  filteredNationalities: Observable<Country[]> = new Observable<Country[]>();
  aiManager = inject(AIManager);
  /** Which AI features to show: none until a super admin sets up AI */
  readonly aiFeatures = inject(AiFeaturesService);
  isGeneratingLeadDraft = false;
  leadAiWarnings: string[] = [];
  leadDuplicate: LeadDraft["duplicate"] = null;
  leadDrafted = false;
  leadAiFile: File | null = null;
  private readonly AI_FILE_MAX = 5 * 1024 * 1024;
  private clientService = inject(CompanyManager); // <-- your actual service

  clientSearchControl = new FormControl<string | Company>("", {
    nonNullable: true,
  });
  clientResults$: Observable<Company[]> = of([]);
  isSearchingClients = false;

  clientPagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 30,
  };
  constructor(
    private router: Router,
    private changeDetectorRef: ChangeDetectorRef,
    private leadService: LeadManager,
    private fb: FormBuilder,
    private regionService: RegionService,
    private authService: AuthService,
    private eventBus: EventBusService,
    private employeeService: EmployeeService,
  ) {
    this.leadForm = this.fb.group({
      name: ["", Validators.required],
      address: ["", Validators.required],
      email: ["", [Validators.required, this.validateEmails.bind(this)]],
      countryCode: ["+971", Validators.required],
      phoneNumber: ["+971", [Validators.required]],
      contactPerson: ["", [Validators.required]],
      source: [null, Validators.required],
      referredBy: [null],
      registrationAuthority: [""],
      nationality: [null],
    });

    this.filterForm = this.fb.group(
      {
        fromDate: new FormControl(null),
        toDate: new FormControl(null),
        statusInput: [""],
        employeeInput: [""],
        regionInput: ["all"],
        source: [null],
      },
      { validators: dateRangeValidator() },
    );
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    if (this.authService.getUser() != undefined) {
      this.getUserDetail();
    }
  }

  ngOnInit() {
    const nav = this.router.getCurrentNavigation();
    const preFilter =
      nav?.extras?.state?.["preFilter"] ?? history.state?.["preFilter"];
    let formattedFromDate = undefined;
    let formattedToDate = undefined;
    if (preFilter) {
      if (preFilter.status !== undefined) {
        const match = this.statuses.find((s) => s.value === preFilter.status);
        if (match) this.selectedStatuses = [match];
      }
      if (preFilter.source) {
        this.filterForm.patchValue({ source: preFilter.source });
      }

      if (preFilter.fromDate) {
        formattedFromDate = startOfDay(preFilter.fromDate);
        this.filterForm.patchValue({ fromDate: new Date(preFilter.fromDate) });
      }
      if (preFilter.toDate) {
        formattedToDate = endOfDay(preFilter.toDate);
        this.filterForm.patchValue({ toDate: new Date(preFilter.toDate) });
      }
      if (preFilter.employees) {
        this.selectedEmployees = preFilter.employees;
      }
    }

    this.leadForm.get("countryCode")?.valueChanges.subscribe((selectedCode) => {
      const phoneControl = this.leadForm.get("phoneNumber");
      if (!phoneControl) return;

      const phoneValue = phoneControl.value || "";

      if (!phoneValue.startsWith(selectedCode)) {
        phoneControl.setValue(`${selectedCode}`);
      }
    });

    this.leadForm.get("source")?.valueChanges.subscribe((value) => {
      const referredByControl = this.leadForm.get("referredBy");
      if (value === "Referral") {
        referredByControl?.setValidators([Validators.required]);
      } else {
        referredByControl?.clearValidators();
        referredByControl?.setValue(null);
      }
      referredByControl?.updateValueAndValidity();
    });

    this.filteredStatuses = this.statusInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterStatuses(value)),
    );

    this.filteredAuthorities = this.leadForm
      .get("registrationAuthority")!
      .valueChanges.pipe(
        startWith(""),
        map((value) => this.filterAuthorities(value || "")),
      );
    this.filteredNationalities = this.leadForm
      .get("nationality")!
      .valueChanges.pipe(
        startWith(""),
        map((value) => this._filterNationalities(value)),
      );

    this.loadLeads();
    this.getEmployeesBasedOnRole();

    this.clientResults$ = this.clientSearchControl.valueChanges.pipe(
      map((v) => (typeof v === "string" ? v.trim() : "")),
      debounceTime(300),
      distinctUntilChanged(),
      tap((term) => (this.isSearchingClients = term.length >= 2)),
      switchMap((term) =>
        term.length < 2
          ? of([] as Company[])
          : this.clientService.getCompanies(this.clientPagination, term).pipe(
              // <-- your search API method
              map((res: any) => res.data ?? res ?? []),
              catchError(() => of([] as Company[])),
            ),
      ),
      tap(() => (this.isSearchingClients = false)),
    );
  }

  private _filterNationalities(value: string | Country): Country[] {
    console.log("Filtering nationalities with value:", value);
    const filterValue =
      typeof value === "string"
        ? value.toLowerCase()
        : (value?.name?.toLowerCase() ?? "");

    return this.countries.filter((country) =>
      country.name.toLowerCase().includes(filterValue),
    );
  }

  displayCountryName(country: Country | null): string {
    return country?.name ?? "";
  }
  private filterAuthorities(value: string): string[] {
    const filterValue = value.toLowerCase();

    return this.authorities.filter((authority) =>
      authority.toLowerCase().includes(filterValue),
    );
  }

  loadLeads() {
    console.log("Loading leads");
    this.isLoading = true;
    let source = this.filterForm.get("source")?.value ?? null;
    const { fromDate, toDate } = this.filterForm.value;
    let formattedFromDate = undefined;
    let formattedToDate = undefined;
    if (fromDate) {
      formattedFromDate = startOfDay(fromDate);
    }
    if (toDate) {
      formattedToDate = endOfDay(toDate);
    }
    this.leadService
      .getLeads(
        this.searchTerm,
        formattedFromDate,
        formattedToDate,
        source,
        this.selectedStatuses,
        this.selectedEmployees.map((emp) => emp.id ?? ""),
        this.pagination,
      )
      .subscribe({
        next: (companies) => {
          this.isLoading = false;
          this.dataSource = companies.data || [];
          this.pagination = companies.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };
          this.changeDetectorRef.detectChanges();
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong, please try again.";
        },
      });
    this.getAppliedFilters();
  }

  onOpenModal(event: Event, lead?: Lead) {
    event.stopImmediatePropagation();

    const dialogConfig: any = {
      width: "100vh",
      maxheight: "90vh",
      data: lead,
    };

    const dialogRef = this.dialog.open(LeadModalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadLeads();
      }
    });
  }

  onDelete(event: Event, leadToDelete: Lead) {
    event.stopImmediatePropagation();
    this.openConfirmDialog(leadToDelete);
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
  }

  addLead() {
    if (this.leadForm.invalid) return;

    this.isLoading = true;
    this.alertMessage = null;
    this.leadForm.value.email = this.leadForm?.value?.email?.replace(/\s/g, "");

    let newLead = this.leadForm.value;
    newLead.phoneNumber = this.leadForm.value.phoneNumber.replace(/\s+/g, "");
    newLead.registrationAuthority =
      this.leadForm.get("registrationAuthority")?.value ?? null;
    newLead.contactPersonNationality =
      this.leadForm.get("nationality")?.value ?? null;

    this.leadService.addLead(newLead).subscribe({
      next: () => {
        this.panelOpenState = !this.panelOpenState;
        this.isLoading = false;

        this.leadForm.value.phoneNumber = "";
        this.leadForm.reset();
        this.leadForm.markAsPristine();
        this.pagination.currentPage = 1;
        this.pageIndex = 0;
        this.loadLeads();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  applyFilter(event: Event) {
    const input = event.target as HTMLInputElement;
    const filterValue = input.value.trim().toLowerCase();
    this.searchTerm = filterValue;

    if (this.searchTerm.length > 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadLeads();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadLeads();
    }
  }

  clearSearch(input: HTMLInputElement) {
    this.searchTerm = "";
    input.value = "";
    if (this.searchTerm.length > 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadLeads();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadLeads();
    }
  }

  closeAlert() {
    this.alertMessage = null;
  }

  onRowClicked(lead: Lead) {
    this.selectedCompany = lead;
    const url = `marketing/leads/${lead.id}`;
    this.router.navigate([url], { state: { lead: lead } });
  }

  openConfirmDialog(leadToDelete: Lead): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete ${leadToDelete.name}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.leadService.deleteLead(leadToDelete.id!).subscribe({
          next: () => {
            this.isLoading = false;
            this.loadLeads();
          },
          error: (error) => {
            this.isLoading = false;
            this.alertMessage =
              error.message || "Something went wrong, please try again.";
          },
        });
      }
    });
  }

  validateEmails(control: FormControl) {
    const emailRegex =
      /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
    const emailList = control.value
      ?.split(",")
      ?.map((email: string) => email?.trim());

    if (!emailList?.every((email: string) => emailRegex?.test(email))) {
      return { invalidEmails: true };
    }
    return null;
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
      this.loadLeads();
    }
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() == "superadmin" ||
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin" ||
      this.role?.toLowerCase() === "proadmin" ||
      this.role?.toLowerCase() === "accountingadmin" ||
      this.role?.toLowerCase() == "hr&marketingadmin" ||
      this.role?.toLowerCase() == "marketingadmin"
    );
  }

  isSuperAdmin(): boolean {
    return (
      this.role?.toLowerCase() == "superadmin" ||
      this.role?.toLowerCase() == "proadmin" ||
      this.role?.toLowerCase() === "accountingadmin" ||
      this.role?.toLowerCase() == "hr&marketingadmin"
    );
  }

  getUserDetail() {
    this.authService.getUserDetail().subscribe({
      next: (response) => {
        const currentUser = this.authService.getUser();
        if (currentUser) {
          const user = toUser(response);
          currentUser.role = user.role;
          currentUser.employeeId = user.employeeId ?? "-1";
          this.authService.clearUser();
          this.authService.saveUser(currentUser);
          if (this.role !== user.role?.toLowerCase()) {
            this.eventBus.emit({
              type: "UPDATE_NAV_ITEMS",
            });
          }
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  getAllLeadsAndExport() {
    this.isLoading = true;
    let pagination = { ...this.pagination, currentPage: 1, pageSize: 999999 };
    let source = this.filterForm.get("source")?.value ?? null;
    const { fromDate, toDate } = this.filterForm.value;
    let formattedFromDate = undefined;
    let formattedToDate = undefined;
    if (fromDate) {
      formattedFromDate = startOfDay(fromDate);
    }
    if (toDate) {
      formattedToDate = endOfDay(toDate);
    }
    this.leadService
      .getLeads(
        this.searchTerm,
        formattedFromDate,
        formattedToDate,
        source,
        this.selectedStatuses,
        this.selectedEmployees.map((emp) => emp.id ?? ""),
        pagination,
      )
      .subscribe({
        next: (services) => {
          this.isLoading = false;
          this.exportToExcel(services.data || []);
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  getLeadColor(isConverted: string | number): string | undefined {
    switch (+isConverted) {
      case 1:
        return "green";
      case 2:
        return "red";
      default:
        return undefined;
    }
  }

  getLeadStatusClass(isConverted: string | number): string {
    switch (+(isConverted ?? 0)) {
      case 1:
        return "status-converted"; // Green - Converted
      case 2:
        return "status-rejected"; // Red - Not Converted
      default:
        return "status-inprogress";
    }
  }

  isFilterChanged(): boolean {
    return this.fromDate !== null || this.toDate !== null;
  }

  clearFilter() {
    this.fromDate = null;
    this.toDate = null;
    this.searchTerm = "";
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.selectedStatuses = [];
    this.selectedRegions = [];
    this.selectedEmployees = [];
    this.filterForm?.reset({
      fromDate: null,
      toDate: null,
      statusInput: "",
      employeeInput: [""],
      regionInput: ["all"],
      source: [null],
    });
    this.loadLeads();
  }

  exportToExcel(leads: Lead[]) {
    const exportData: CompanyExportData[] = leads.map((leads: Lead) => {
      return {
        name: leads.name ?? "",
        address: leads.address ?? "",
        email: leads.email ?? "",
        phone: leads.phoneNumber ?? "",
      };
    });

    const summaryRow: CompanyExportData = {
      name: "",
      address: "",
      email: "",
      phone: "",
    };

    exportData.push(summaryRow);

    // Create an empty worksheet to start from scratch
    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([]);

    // Add title and headers
    const headers = [`${leads.length} leads`];
    const contentHeaders = ["Name", "Address", "Email", "Phone"];

    XLSX.utils.sheet_add_aoa(worksheet, [headers], { origin: "A1" });
    XLSX.utils.sheet_add_aoa(worksheet, [contentHeaders], { origin: "A2" });

    // Add data starting from row A3 to avoid overwriting headers
    XLSX.utils.sheet_add_json(worksheet, exportData, {
      origin: "A3",
      skipHeader: true,
    });

    const lastColumnIndex = exportData[0]
      ? Object.keys(exportData[0]).length - 1
      : 0;
    worksheet["!merges"] = [
      { s: { r: 0, c: 0 }, e: { r: 0, c: lastColumnIndex } },
    ];

    worksheet["!cols"] = [{ wch: 50 }, { wch: 50 }, { wch: 25 }, { wch: 15 }];

    const workbook: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Services");

    XLSX.writeFile(workbook, `leads-${new Date().toISOString()}.xlsx`);
  }

  toggleFilterPanel() {
    this.isFilterPanelOpen = !this.isFilterPanelOpen;
  }

  compareStartAndEndDates() {
    const fromDate = this.filterForm.get("fromDate")?.value;
    const toDate = this.filterForm.get("toDate")?.value;

    let isStartAndEndDateValid =
      !fromDate || !toDate || new Date(fromDate) <= new Date(toDate);

    if (!isStartAndEndDateValid) {
      this.filterForm.get("fromDate")?.setErrors({ dateInvalid: true });
      this.filterForm.get("toDate")?.setErrors({ dateInvalid: true });
    } else {
      this.filterForm.get("fromDate")?.setErrors(null);
      this.filterForm.get("toDate")?.setErrors(null);
    }
  }

  applyDateFilter() {
    this.isFilterPanelOpen = !this.isFilterPanelOpen;
    this.fromDate = null;
    this.toDate = null;
    this.pagination.currentPage = 1;
    this.pageIndex = 0;

    this.loadLeads();
  }

  get isReferral(): boolean {
    return this.leadForm.get("source")?.value === "Referral";
  }

  getStatusText(isConverted: string | number): string {
    switch (+isConverted) {
      case 1:
        return "Converted";
      case 2:
        return "Rejected";
      default:
        return "Not Converted";
    }
  }

  private _filterStatuses(value: string | any): any[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "type" in value) {
      filterValue = (value as any).name?.toLowerCase() || "";
    } else {
      filterValue = "";
    }
    return this.statuses.filter((status) =>
      status.name?.toLowerCase().includes(filterValue),
    );
  }

  selectStatus(event: MatAutocompleteSelectedEvent): void {
    const selectedStatus = this.statuses.find(
      (status) =>
        status.name?.toLowerCase().trim() ===
        event.option.viewValue.toLowerCase().trim(),
    );

    if (selectedStatus && !this.selectedStatuses.includes(selectedStatus)) {
      this.selectedStatuses.push(selectedStatus);
    }
    if (this.statusInput && this.statusInput.nativeElement) {
      this.statusInputControl.setValue("");
      this.statusInput.nativeElement.value = "";
      this.statusInput?.nativeElement.blur();
      this.statusInput?.nativeElement.focus();
    }
    // this.currentFilter = this.getCurrentFilterValues();
  }

  removeStatus(status: any): void {
    this.statusInput?.nativeElement?.blur(); // event.stopImmediatePropagation();
    const index = this.selectedStatuses.indexOf(status);

    if (index >= 0) {
      this.selectedStatuses.splice(index, 1);
    }
  }

  getEmployeesBasedOnRole() {
    this.isLoadingEmployees = true;
    // this.isLoading = true;
    this.employeeService
      .getEmployeesBasedOnRole([
        "proadmin",
        "hr&marketingadmin",
        "marketingadmin",
      ])
      .subscribe({
        next: (employees) => {
          this.employees = employees.data || [];
          this.filteredEmployees = this.employeeInputControl.valueChanges.pipe(
            startWith(""),
            map((value) => this._filterEmployees(value)),
          );
          this.isLoadingEmployees = false;
          // this.isLoading = false;
        },
        error: (error) => {
          this.alertMessage =
            error.message || "Something went wrong please try again!!!";
          this.isLoadingEmployees = false;
          // this.isLoading = false;
        },
      });
  }

  loadRegions() {
    // this.isLoading = true;
    this.regionService.getRegions(this.regionPagination).subscribe({
      next: (regions) => {
        // this.isLoading = false;
        this.regions = regions.data || [];
      },
      error: (error) => {
        // this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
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
    const value = event.option.value;
    if (value === "ALL") {
      this.selectedEmployees = [...this.employees];
    } else {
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
    }

    if (this.employeeInput && this.employeeInput.nativeElement) {
      this.employeeInputControl.setValue("");
      this.employeeInput.nativeElement.value = "";
      this.employeeInput?.nativeElement.blur();
      this.employeeInput?.nativeElement.focus();
    }
  }

  isEmployeeSelected(employee: Employee): boolean {
    return this.selectedEmployees.some((e) => e.id === employee.id);
  }

  getAppliedFilters(): Filter[] {
    this.appliedFilters = [];
    if (this.selectedStatuses && this.selectedStatuses.length > 0) {
      let statusFilter: string[] = [];
      this.selectedStatuses.forEach((status) => {
        statusFilter.push(this.capitalizeFirstLetter(status.name));
      });
      let filter = { key: "Statuses", value: statusFilter };
      this.appliedFilters.push(filter);
    }

    if (this.selectedEmployees && this.selectedEmployees.length > 0) {
      let employeeFilter: string[] = [];
      this.selectedEmployees.forEach((employee) => {
        employeeFilter.push(employee.firstName ?? "");
      });
      let filter = { key: "Employees", value: employeeFilter };
      this.appliedFilters.push(filter);
    }

    let source = this.filterForm.get("source")?.value ?? null;

    if (source?.length > 1) {
      let sourceFilter: string[] = [];
      sourceFilter.push(source);
      let filter = { key: "Source", value: sourceFilter };
      this.appliedFilters.push(filter);
    }
    return this.appliedFilters;
  }
  capitalizeFirstLetter(text: any): string {
    if (!text) return text; // Return early if the text is empty or null
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  }

  getFilteredLeadLabel(): string {
    const fromDate = this.filterForm.get("fromDate")?.value;
    const toDate = this.filterForm.get("toDate")?.value;
    const totalRecords = this.pagination.totalRecords;

    if (fromDate && toDate) {
      return `${totalRecords} leads between ${formatDateToDMY(
        fromDate,
      )} and ${formatDateToDMY(toDate)}`;
    } else if (fromDate) {
      return `${totalRecords} leads starting ${formatDateToDMY(fromDate)}`;
    } else if (toDate) {
      return `${totalRecords} leads ending ${formatDateToDMY(toDate)}`;
    }

    return `${totalRecords} leads`;
  }

  // Add these to the leads component class.
  // getLeadStatusClass and getStatusText already exist and are reused as-is.

  emailList(element: any): string[] {
    return String(element?.email ?? "")
      .split(/[,;]/)
      .map((e) => e.trim())
      .filter(Boolean);
  }

  initials(name?: string | null): string {
    const parts = (name || "?").trim().split(/\s+/);
    return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase();
  }

  trackById = (_: number, row: any) => row?.id ?? row;

  onGenerateLeadDraft(text: string): void {
    const t = text.trim();
    if ((t.length < 5 && !this.leadAiFile) || this.isGeneratingLeadDraft)
      return;
    this.isGeneratingLeadDraft = true;
    this.leadAiWarnings = [];
    this.leadDuplicate = null;
    this.aiManager
      .generateLeadDraft(t.length >= 5 ? t : "", this.leadAiFile)
      .subscribe({
        next: (res) => {
          this.isGeneratingLeadDraft = false;
          this.applyLeadDraft(res);
        },
        error: (error) => {
          this.isGeneratingLeadDraft = false;
          this.leadAiWarnings = [
            error.error?.message ||
              error.message ||
              "Could not generate the lead draft. Please try again.",
          ];
        },
      });
  }

  private applyLeadDraft(res: LeadDraft): void {
    const d = res.draft;
    const patch: Record<string, unknown> = {};
    (
      [
        "name",
        "contactPerson",
        "email",
        "address",
        "registrationAuthority",
        "source",
      ] as const
    ).forEach((k) => {
      if (d[k]) patch[k] = d[k];
    });
    if (d.contactPersonNationality)
      patch["nationality"] = d.contactPersonNationality;
    this.leadForm.patchValue(patch);

    if (d.phoneNumber) {
      // longest matching country code first, then the full number
      const code = this.countries
        .map((c: any) => String(c.code))
        .filter((c: string) => d.phoneNumber!.startsWith(c))
        .sort((a: string, b: string) => b.length - a.length)[0];
      if (code) this.leadForm.patchValue({ countryCode: code });
      this.leadForm.patchValue({ phoneNumber: d.phoneNumber });
    }

    // separate patch, after source, in case a source change handler resets referredBy
    if (d.referredBy) this.leadForm.patchValue({ referredBy: d.referredBy });

    res.missing.forEach((f) => this.leadForm.get(f)?.markAsTouched());
    this.leadAiWarnings = res.warnings;
    this.leadDuplicate = res.duplicate;
    this.leadDrafted = true;
  }

  onLeadAiFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    input.value = ""; // allows re-picking the same file
    if (!file) return;
    if (
      !["application/pdf", "image/png", "image/jpeg", "image/webp"].includes(
        file.type,
      )
    ) {
      this.leadAiWarnings = ["Please upload a PDF, PNG, JPG or WebP file."];
      return;
    }
    if (file.size > this.AI_FILE_MAX) {
      this.leadAiWarnings = ["The file is too large (maximum 5 MB)."];
      return;
    }
    this.leadAiFile = file;
    this.leadAiWarnings = [];
  }

  clearLeadAiFile(): void {
    this.leadAiFile = null;
  }

  onClientSelected(event: MatAutocompleteSelectedEvent): void {
    const client = event.option.value as Company;
    this.clientSearchControl.setValue("", { emitEvent: false });

    const url = this.router.serializeUrl(
      this.router.createUrlTree([`companies/${client.id}`]),
    );
    window.open(`#${url}`, "_blank");
  }

  get clientSearchTerm(): string {
    const v = this.clientSearchControl.value;
    return typeof v === "string" ? v.trim() : "";
  }

  displayClient = (): string => "";
}

interface CompanyExportData {
  name: string;
  address: string;
  email: string;
  phone: string;
}
