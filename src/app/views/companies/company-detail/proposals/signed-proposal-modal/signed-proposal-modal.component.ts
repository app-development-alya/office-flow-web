import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { CommonModule, NgIf } from "@angular/common";
import {
  Component,
  ElementRef,
  inject,
  Inject,
  Optional,
  ViewChild,
} from "@angular/core";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
} from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import {
  MAT_DIALOG_DATA,
  MatDialogRef,
  MatDialog,
  MatDialogModule,
} from "@angular/material/dialog";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { Observable, startWith, map } from "rxjs";

import { CompanyModalComponent } from "../../../company-modal/company-modal.component";
import { MatCardModule } from "@angular/material/card";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatGridListModule } from "@angular/material/grid-list";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatTableModule } from "@angular/material/table";
import { MatTabsModule } from "@angular/material/tabs";
import { MatTooltipModule } from "@angular/material/tooltip";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { SelectionModel } from "@angular/cdk/collections";
import {
  CompanyService,
  Pagination,
} from "../../../../../../app/model/company-service";
import { Schedule } from "../../../../../../app/model/schedule";
import { Status } from "../../../../../../app/model/service";
import { ServiceCategory } from "../../../../../../app/model/service-category";
import { ServiceFilterRequest } from "../../../../../../app/model/service-filter-request";
import { dateRangeValidator } from "../../../../../../app/common/validator";
import { AuthService } from "../../../../../../app/views/auth/auth.service";
import { CompanyManager } from "../../../company.manager";
import _ from "lodash";
import { MatListModule } from "@angular/material/list";
import { Proposal } from "../../../../../../app/model/proposal";
import { HttpEventType } from "@angular/common/http";
import { Company } from "../../../../../../app/model/company";
import { Lead } from "src/app/model/lead";

@Component({
  selector: "app-signed-proposal-modal",
  standalone: true,
  imports: [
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
    MatIcon,
    MatGridListModule,
    MatSelectModule,
    MatExpansionModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    ReactiveFormsModule,
    CommonModule,
    MatAutocompleteModule,
    MatPaginatorModule,
    MatCheckboxModule,
    MatTabsModule,
    MatDialogModule,
    MatListModule,
    MatTooltipModule,
  ],
  templateUrl: "./signed-proposal-modal.component.html",
  styleUrl: "./signed-proposal-modal.component.scss",
})
export class SignedProposalModalComponent {
  readonly dialogRef = inject(MatDialogRef<CompanyModalComponent>);
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("statusInput") statusInput?: ElementRef<HTMLInputElement>;
  @ViewChild("categoryInput") categoryInput?: ElementRef<HTMLInputElement>;
  @ViewChild("fileInput") fileInput!: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;

  selectedFile: File | null = null;
  resourceForm: FormGroup;
  uploadProgress = 0;
  isDragging = false;
  filterForm: FormGroup;
  taskForm: FormGroup;
  filterPanelOpen = false;
  linkedPanelOpen = false;
  services: CompanyService[] = [];
  proposalServices: CompanyService[] = [];
  isLoading = false;

  // Stepper state
  currentStep: 1 | 2 | 3 = 1;

  displayedColumns: string[] = [
    "select",
    "name",
    "client",
    "employee",
    "fromDate",
    "toDate",
    "status",
  ];

  displayedColumnForSchedule: string[] = [
    "name",
    "client",
    "employee",
    "fromDate",
    "toDate",
    "actions",
  ];

  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];

  filter: ServiceFilterRequest;
  currentFilter: ServiceFilterRequest;

  categories: ServiceCategory[] = [];
  filteredCategories: Observable<ServiceCategory[]> = new Observable<
    ServiceCategory[]
  >();
  selectedCategories: ServiceCategory[] = [];

  statuses: Status[] = [
    { name: "To Do", type: "TODO" },
    { name: "In Progress", type: "INPROGRESS" },
    { name: "Completed", type: "COMPLETED" },
  ];
  filteredStatuses: Observable<Status[]> = new Observable<Status[]>();
  selectedStatuses: Status[] = [
    { name: "To Do", type: "TODO" },
    { name: "In Progress", type: "INPROGRESS" },
  ];

  get categoryInputControl(): FormControl {
    return this.filterForm?.get("categoryInput") as FormControl;
  }

  get statusInputControl(): FormControl {
    return this.filterForm?.get("statusInput") as FormControl;
  }

  get companyInputControl(): FormControl {
    return this.filterForm?.get("companyInput") as FormControl;
  }

  dialog = inject(MatDialog);
  role: string | null = null;

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 5,
  };

  pageIndex = 0;
  selection = new SelectionModel<any>(true, []);
  employeeId: string | null = "-1";

  filteredServices: any[] = [];
  proposal?: Proposal;
  hasFileUploaded = false;
  fileURL: string | null = null;
  company?: Company;
  isProcessing = false;
  companies: Company[] = [];
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();
  selectedCompanies: Company[] = [];

  // Skeleton rows placeholder array for loading state
  skeletonRows = [1, 2, 3, 4];
  isLead = false;
  selectedCompanyId: string | null | undefined = null;

  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private authService: AuthService,
    private companyManager: CompanyManager,
  ) {
    this.proposal = data.proposal;
    this.company = data.company;
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId ?? "-1";

    this.resourceForm = this.fb.group({
      file: [null],
      selectedServices: [[], [Validators.required, Validators.minLength(1)]],
    });

    this.isLead = this.proposal?.companyId == null;

    this.selectedCompanyId = this.isLead
      ? this.proposal?.lead?.companyId
      : this.proposal?.companyId;

    this.filter = {
      companies: this.selectedCompanyId ? [this.selectedCompanyId ?? ""] : [],
      categories: [],
      statuses: this.selectedStatuses
        .map((status) => status.type)
        .filter((type) => type !== undefined) as string[],
      startDate: null,
    };

    this.filter.employees?.push(this.employeeId!);
    this.currentFilter = this.filter;

    this.filterForm = this.fb.group(
      {
        startDate: new FormControl(null),
      },
      { validators: dateRangeValidator() },
    );

    this.taskForm = this.fb.group({
      description: [null, [Validators.required]],
      remarks: [{ value: "", disabled: true }],
      timeSpend: [null, Validators.pattern("^([0-9]+h)?([0-9]+m)?$")],
    });

    // Proforma starts at step 1 (service selection), non-Proforma starts at step 1 (file upload)
    this.currentStep = 1;
  }

  // ── Getters ──────────────────────────────────────────────────────────────

  get isProforma(): boolean {
    return this.proposal?.proposalType === "Proforma";
  }

  /** Total steps: Proforma = 2 (select → confirm), others = 3 (upload → select → confirm) */
  get totalSteps(): number {
    return this.isProforma ? 2 : 3;
  }

  /** Step number for service selection (varies by proposal type) */
  get serviceStep(): number {
    return this.isProforma ? 1 : 2;
  }

  /** Step number for confirm */
  get confirmStep(): number {
    return this.isProforma ? 2 : 3;
  }

  get canProceedStep1(): boolean {
    if (this.isProforma) return true; // no file needed
    return !!this.selectedFile || this.hasFileUploaded;
  }

  get canProceedStep2(): boolean {
    return this.selection.selected.length > 0;
  }

  get modalTitle(): string {
    if (this.isProforma) return "Assign service";
    return "Upload signed proposal";
  }

  // ── Stepper navigation ───────────────────────────────────────────────────

  nextStep(): void {
    if (this.currentStep < this.totalSteps) {
      this.currentStep = (this.currentStep + 1) as 1 | 2 | 3;
    }
  }

  prevStep(): void {
    if (this.currentStep > 1) {
      this.currentStep = (this.currentStep - 1) as 1 | 2 | 3;
    }
  }

  isStepActive(step: number): boolean {
    // Map logical step to actual currentStep
    if (this.isProforma) {
      // Proforma: step 1 = service select, step 2 = confirm
      return this.currentStep === step;
    }
    // Non-Proforma: step 1 = upload, step 2 = select, step 3 = confirm
    return this.currentStep === step;
  }

  isStepDone(step: number): boolean {
    return this.currentStep > step;
  }

  onCancel() {
    this.dialogRef.close();
  }

  ngOnInit(): void {
    this.filterForm = this.fb.group(
      {
        categoryInput: [""],
        statusInput: [""],
        startDate: new FormControl(null),
        endDate: new FormControl(null),
        companyInput: [""],
      },
      { validators: dateRangeValidator() },
    );
    this.filterForm.valueChanges.subscribe(() => {
      this.currentFilter = this.getCurrentFilterValues();
    });
    this.currentFilter = { ...this.filter };

    this.getCategories();

    this.getProposalServices();
    if (!this.isProforma) {
      this.downloadFile();
    }
    this.loadCompanies();

    this.filteredStatuses = this.statusInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterStatuses(value)),
    );
    this.filteredCompanies = this.companyInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterCompanies(value)),
    );

    if (this.selectedCompanyId) {
      this.getServices();
    }
  }

  getCategories() {
    this.companyManager.getCategories().subscribe({
      next: (categories) => {
        this.categories = categories;
        this.filteredCategories = this.categoryInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterCategories(value)),
        );
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  loadCompanies() {
    this.companyManager.getAllCompanies().subscribe({
      next: (companies) => {
        this.companies = companies.data || [];
        this.filteredCompanies = this.companyInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterCompanies(value)),
        );

        this.selectedCompanies = this.companies.filter(
          (company) => company.id == this.selectedCompanyId,
        );
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong, please try again.";
      },
    });
  }

  private _filterStatuses(value: string | Status): Status[] {
    let filterValue: string;
    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "type" in value) {
      filterValue = (value as Status).name?.toLowerCase() || "";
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
    this.currentFilter = this.getCurrentFilterValues();
  }

  removeStatus(status: Status): void {
    this.statusInput?.nativeElement?.blur();
    const index = this.selectedStatuses.indexOf(status);
    if (index >= 0) {
      this.selectedStatuses.splice(index, 1);
    }
    if (this.selectedStatuses.length <= 0) {
      this.currentFilter.statuses = [];
    }
  }

  private _filterCategories(
    value: string | ServiceCategory,
  ): ServiceCategory[] {
    let filterValue: string;
    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "name" in value) {
      filterValue = (value as ServiceCategory).name.toLowerCase();
    } else {
      filterValue = "";
    }
    return this.categories.filter((category) =>
      category.name?.toLowerCase().includes(filterValue),
    );
  }

  removeCategory(category: ServiceCategory): void {
    const index = this.selectedCategories.indexOf(category);
    if (index >= 0) {
      this.selectedCategories.splice(index, 1);
    }
    this.currentFilter = this.getCurrentFilterValues();
    if (this.selectedCategories.length <= 0) {
      this.currentFilter.employees = [];
    }
  }

  selectCategory(event: MatAutocompleteSelectedEvent): void {
    const selectedCategory = this.categories.find(
      (category) => category.name.trim() === event.option.viewValue.trim(),
    );
    if (
      selectedCategory &&
      !this.selectedCategories.includes(selectedCategory)
    ) {
      this.selectedCategories.push(selectedCategory);
    }
    if (this.categoryInput && this.categoryInput.nativeElement) {
      this.categoryInputControl.setValue("");
      this.categoryInput.nativeElement.value = "";
      this.categoryInput?.nativeElement.blur();
      this.categoryInput?.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  closeAlert() {
    this.alertMessage = null;
  }

  getServices() {
    this.isLoading = true;
    this.companyManager
      .getAllCompanyServicesOfCompany(this.currentFilter, this.pagination)
      .subscribe({
        next: (companyServices) => {
          this.services = companyServices.data || [];
          this.pagination = companyServices.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  getProposalServices() {
    this.companyManager.fetchProposalServices(this.proposal?.id).subscribe({
      next: (proposalServices) => {
        this.proposalServices = proposalServices || [];
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  toggleTaskPanel() {
    this.filterPanelOpen = !this.filterPanelOpen;
  }

  toggleLinkedPanel() {
    this.linkedPanelOpen = !this.linkedPanelOpen;
  }

  applyFilter() {
    this.filterPanelOpen = false;
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.currentFilter = this.getCurrentFilterValues();
    this.selection.clear();
    this.getServices();
  }

  compareStartAndEndDates() {
    const startDate = this.filterForm.get("startDate")?.value;
    const endDate = this.filterForm.get("endDate")?.value;
    const isValid =
      !startDate || !endDate || new Date(startDate) <= new Date(endDate);
    if (!isValid) {
      this.filterForm.get("startDate")?.setErrors({ dateInvalid: true });
      this.filterForm.get("endDate")?.setErrors({ dateInvalid: true });
    } else {
      this.filterForm.get("startDate")?.setErrors(null);
      this.filterForm.get("endDate")?.setErrors(null);
    }
  }

  getCurrentFilterValues(): ServiceFilterRequest {
    let companies = this.selectedCompanies.map((company) => company.id ?? "");
    return {
      companies: companies,
      startDate: this.filterForm?.get("startDate")?.value || null,
      endDate: this.filterForm?.get("endDate")?.value || null,
      statuses: this.selectedStatuses
        .map((status) => status.type)
        .filter((type) => type !== undefined) as string[],
      categories: this.selectedCategories
        .map((category) => category.id)
        .filter((id) => id !== undefined) as string[],
    };
  }

  isFilterChanged(): boolean {
    return _.isEqual(this.currentFilter, this.filter);
  }

  clearFilter() {
    this.filterForm?.reset({
      companyInput: "",
      statusInput: "",
      categoryInput: "",
      startDate: null,
      endDate: null,
      employee: null,
    });
    this.selection.clear();
    this.selectedStatuses = [];
    this.selectedCategories = [];
    this.currentFilter = { ...this.filter };
    this.getServices();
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
    }
    this.getServices();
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

  getStatusLabel(type: string | undefined): string {
    switch (type) {
      case "INPROGRESS":
        return "In progress";
      case "COMPLETED":
        return "Completed";
      case "TODO":
        return "To do";
      default:
        return type ?? "—";
    }
  }

  isAllSelected() {
    return this.selection.selected.length === this.services.length;
  }

  selectAll() {
    if (this.isAllSelected()) {
      this.selection.clear();
    } else {
      this.services.forEach((row) => this.selection.select(row));
    }
  }

  hasSelection() {
    return this.selection.hasValue();
  }

  deleteService(event: Event, service: CompanyService) {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.companyManager
      .deleteProposalService(this.proposal?.id, service.id)
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.getProposalServices();
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  onCompanyChange() {
    const selectedValue = this.taskForm.get("companyInput")?.value;
    if (selectedValue && selectedValue === "Other") {
      this.taskForm.get("remarks")?.enable();
      this.taskForm.get("remarks")?.setValidators([Validators.required]);
    } else {
      this.taskForm.get("remarks")?.disable();
      this.taskForm.get("remarks")?.setValue("");
      this.taskForm.get("remarks")?.removeValidators([Validators.required]);
    }
    this.taskForm.get("remarks")?.updateValueAndValidity();
  }

  onOpenEditSchedule(event: Event, schedule: Schedule) {
    event.stopImmediatePropagation();
  }

  onFileSelect(event: Event): void {
    this.fileInput.nativeElement.click();
  }

  onFileChange(event: any): void {
    this.selectedFile = event.target.files[0];
  }

  removeFile(): void {
    this.selectedFile = null;
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.onFileChange({ target: { files } });
    }
  }

  getFileType() {
    return this.selectedFile?.name?.split(".").pop()?.toUpperCase();
  }

  getFileSize() {
    const bytes = this.selectedFile?.size ?? 0;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    if (bytes === 0) return "0 Byte";
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(1) + " " + sizes[i];
  }

  onUpload(): void {
    if (!this.proposal) return;

    const hasSelection = this.selection.selected.length > 0;
    const canUpload = this.isProforma
      ? hasSelection
      : this.selectedFile ||
        (hasSelection && (this.hasFileUploaded || this.selectedFile));

    if (!canUpload) return;

    const companyServiceIds = this.selection.selected.map((s) => s.id);
    this.proposal.file = this.isProforma ? null : this.selectedFile;
    this.uploadProgress = this.isProforma ? 0 : 1;
    this.isProcessing = false;

    this.companyManager
      .uploadSignedProposal(companyServiceIds, this.proposal)
      .subscribe({
        next: (event) => {
          if (!this.isProforma) {
            if (event.type === HttpEventType.UploadProgress && event.total) {
              this.uploadProgress = Math.round(
                (event.loaded / event.total) * 100,
              );
              if (this.uploadProgress >= 100) {
                this.isProcessing = true;
              }
            }
          }
        },
        error: () => {
          this.isProcessing = false;
          this.uploadProgress = 0;
          this.alertMessage = "Upload failed. Please try again.";
        },
        complete: () => {
          this.isProcessing = false;
          this.selection.clear();
          this.isLoading = false;
          this.uploadProgress = 0;
          this.selectedFile = null;
          this.hasFileUploaded = true;
          this.getProposalServices();
          if (!this.isProforma) {
            this.downloadFile();
          }
          this.onCancel();
        },
      });
  }

  downloadFile(): void {
    this.companyManager.fetchSignedProposalUrl(this.proposal?.id).subscribe({
      next: (url) => {
        this.fileURL = url.url;
        this.hasFileUploaded = true;
      },
      error: () => {
        this.hasFileUploaded = false;
      },
    });
  }

  downloadFileFromURL() {
    const link = document.createElement("a");
    link.href = this.fileURL ?? "";
    link.target = "_blank";
    link.click();
  }

  private _filterCompanies(value: string | Company): Company[] {
    let filterValue: string;
    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "name" in value) {
      filterValue = (value as Company).name.toLowerCase();
    } else {
      filterValue = "";
    }
    return this.companies.filter((company) =>
      company.name?.toLowerCase().includes(filterValue),
    );
  }

  selectCompany(event: MatAutocompleteSelectedEvent): void {
    const selectedCompany = this.companies.find(
      (company) => company.name.trim() === event.option.viewValue.trim(),
    );
    if (selectedCompany && !this.selectedCompanies.includes(selectedCompany)) {
      this.selectedCompanies.push(selectedCompany);
    }
    if (this.companyInput && this.companyInput.nativeElement) {
      this.companyInputControl.setValue("");
      this.companyInput.nativeElement.value = "";
      this.companyInput?.nativeElement.blur();
      this.companyInput?.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  removeCompany(company: Company): void {
    this.companyInput?.nativeElement?.blur();
    const index = this.selectedCompanies.indexOf(company);
    if (index >= 0) {
      this.selectedCompanies.splice(index, 1);
    }
    if (this.selectedCompanies.length <= 0) {
      this.currentFilter.companies = [];
    }
  }

  get hasActiveFilters(): boolean {
    return (
      this.selectedCompanies.length > 0 ||
      this.selectedStatuses.length > 0 ||
      this.selectedCategories.length > 0 ||
      !!this.filterForm?.get("startDate")?.value ||
      !!this.filterForm?.get("endDate")?.value
    );
  }

  get activeDateRangeLabel(): string | null {
    const start = this.filterForm?.get("startDate")?.value;
    const end = this.filterForm?.get("endDate")?.value;
    if (!start && !end) return null;
    const fmt = (d: any) => (d ? new Date(d).toLocaleDateString("en-GB") : "…");
    return `${fmt(start)} – ${fmt(end)}`;
  }

  clearDateRange(): void {
    this.filterForm.get("startDate")?.setValue(null);
    this.filterForm.get("endDate")?.setValue(null);
    this.currentFilter = this.getCurrentFilterValues();
    this.getServices();
  }

  getCompanyId(): string | null {
    return this.selectedCompanyId ?? null;
  }
}
