import { SelectionModel } from "@angular/cdk/collections";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { Component, ElementRef, inject, ViewChild } from "@angular/core";
import {
  FormGroup,
  FormControl,
  FormBuilder,
  ReactiveFormsModule,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
} from "@angular/material/autocomplete";
import { MatDialog } from "@angular/material/dialog";
import { Router } from "@angular/router";
import { formatDate } from "date-fns";
import { map, Observable, startWith } from "rxjs";
import { timeAgo } from "../../../../app/common/date.format";
import { EventBusService } from "../../../../app/common/event-bus-service";
import { dateRangeValidator } from "../../../../app/common/validator";
import { Company } from "../../../../app/model/company";
import {
  CompanyService,
  Pagination,
} from "../../../../app/model/company-service";
import { Consultancy } from "../../../../app/model/consultancy";
import { Employee } from "../../../../app/model/employe";
import { Filter } from "../../../../app/model/filter";
import { Region } from "../../../../app/model/region";
import { Status } from "../../../../app/model/service";
import { ServiceCategory } from "../../../../app/model/service-category";
import { ServiceFilterRequest } from "../../../../app/model/service-filter-request";
import { AuthService } from "../../auth/auth.service";
import { CompanyManager } from "../../companies/company.manager";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { EmployeeService } from "../../employees/employee.service";
import { ServiceExportData } from "../../in-review-services/in-review-services.component";
import { RegionService } from "../../regions/region.service";
import { NgIf, CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatChipsModule } from "@angular/material/chips";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatGridListModule } from "@angular/material/grid-list";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { MatTabsModule } from "@angular/material/tabs";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { ServiceRequestManager } from "./service-request-manger";
import { ServiceRequest } from "../../../../app/model/service-request";
import { ServiceRequestModalComponent } from "./service-request-modal/service-request-modal.component";
import _ from "lodash";

@Component({
  selector: "app-service-requests",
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
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatPaginatorModule,
    MatTabsModule,
    MatCheckboxModule,
  ],
  templateUrl: "./service-requests.component.html",
  styleUrl: "./service-requests.component.scss",
})
export class ServiceRequestsComponent {
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("statusInput") statusInput?: ElementRef<HTMLInputElement>;
  @ViewChild("categoryInput") categoryInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;

  filterForm: FormGroup;
  isFilterPanelOpen = false;
  services: ServiceRequest[] = [];
  isLoading = false;
  displayedColumns: string[] = [
    "client",
    "name",
    "user",
    "createdAt",
    "fromDate",
    "toDate",
    "remarks",
    "status",
    "actions",
  ];

  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];

  filter: ServiceFilterRequest;

  categories: ServiceCategory[] = [];
  filteredCategories: Observable<ServiceCategory[]> = new Observable<
    ServiceCategory[]
  >();
  selectedCategories: ServiceCategory[] = [];

  statuses: any[] = [
    { name: "Pending", type: 0 },
    { name: "Created", type: 1 },
    { name: "Cancelled", type: 2 },
  ];

  filteredStatuses: Observable<Status[]> = new Observable<Status[]>();
  selectedStatuses: any[] = [{ name: "Pending", type: 0 }];

  get statusInputControl(): FormControl {
    return this.filterForm?.get("statusInput") as FormControl;
  }

  dialog = inject(MatDialog);
  role: string | null = null;
  employeeId: string | null = "-1";
  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 10,
  };

  pageIndex = 0;

  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;

  isSidebarOpen: boolean = false;

  regions: Region[] = [];
  isLoadingEmployees = false;

  regionPagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 99999,
  };

  endDate: Date | null = null;
  appliedFilters: Filter[] = [];
  serviceLabel?: string | null = null;

  selectedRegions: number[] = [];

  consultancyTitle = "";
  consultancy?: Consultancy | null;
  isForInReview = false;
  selection = new SelectionModel<any>(true, []);

  currentFilter: ServiceFilterRequest;

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private employeeService: EmployeeService,
    private companyService: CompanyManager,
    private authService: AuthService,
    private regionService: RegionService,
    private companyManager: CompanyManager,
    private eventBus: EventBusService,
    private serviceRequestManager: ServiceRequestManager,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId ?? "-1";

    this.filter = {
      categories: [],
      employees: [],
      companies: [],
      startDate: null,
    };

    this.currentFilter = this.getCurrentFilterValues();

    this.filterForm = this.fb.group(
      {
        statusInput: [""],
        fromDate: new FormControl(null),
        toDate: new FormControl(null),
      },
      { validators: dateRangeValidator() },
    );

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });
  }

  ngOnInit(): void {
    this.filteredStatuses = this.statusInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterStatuses(value)),
    );

    this.getServices();
  }

  closeAlert() {
    this.alertMessage = null;
  }

  getServices() {
    this.isLoading = true;
    this.serviceRequestManager
      .getServiceRequests(this.currentFilter)
      .subscribe({
        next: (companyServices) => {
          this.services = companyServices.data || [];
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  togglePanel() {
    this.isFilterPanelOpen = !this.isFilterPanelOpen;
  }

  compareStartAndEndDates() {
    const startDate = this.filterForm.get("startDate")?.value;
    const endDate = this.filterForm.get("endDate")?.value;

    let isStartAndEndDateValid =
      !startDate || !endDate || new Date(startDate) <= new Date(endDate);

    if (!isStartAndEndDateValid) {
      this.filterForm.get("startDate")?.setErrors({ dateInvalid: true });
      this.filterForm.get("endDate")?.setErrors({ dateInvalid: true });
    } else {
      this.filterForm.get("startDate")?.setErrors(null);
      this.filterForm.get("endDate")?.setErrors(null);
    }
  }

  compareFromAndToDates() {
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

  getTimeAgo(createdAt?: string): string {
    return timeAgo(createdAt!);
  }

  onServiceRequestModal(event: Event, request: ServiceRequest) {
    event.stopImmediatePropagation();
    const dialogRef = this.dialog.open(ServiceRequestModalComponent, {
      width: `${this.maxWidth}px`,
      data: request,
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.getServices();
        this.eventBus.emit({
          type: "UPDATE_SERVICE_REQUEST_COUNT",
        });
      }
    });
  }

  clearFilterAndGetFetchServices() {
    this.clearFilter();
    this.getServices();
  }

  clearFilter() {
    this.selectedStatuses = [];
    this.filterForm?.reset({
      statusInput: "",
      fromDate: null,
      toDate: null,
    });

    this.getAppliedFilters();
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
  }

  getAppliedFilters(): Filter[] {
    this.appliedFilters = [];
    if (this.currentFilter.statuses && this.currentFilter.statuses.length > 0) {
      let statusFilter: string[] = [];
      this.currentFilter.statuses.forEach((status) => {
        statusFilter.push(status);
      });
      let filter = { key: "Statuses", value: statusFilter };
      this.appliedFilters.push(filter);
    }

    return this.appliedFilters;
  }

  getCurrentFilterValues(): ServiceFilterRequest {
    return {
      statuses: this.selectedStatuses
        .map((status) => status.type)
        .filter((type) => type !== undefined) as string[],
      fromDate: this.filterForm?.get("fromDate")?.value || null,
      toDate: this.filterForm?.get("toDate")?.value || null,
    };
  }

  capitalizeFirstLetter(text: string): string {
    if (!text) return text; // Return early if the text is empty or null
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  }

  isFilterChanged(): boolean {
    return _.isEqual(this.currentFilter, this.filter);
  }

  applyFilter() {
    this.isFilterPanelOpen = false;
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.currentFilter = this.getCurrentFilterValues();
    this.getAppliedFilters();
    this.getServices();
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
    this.statusInput?.nativeElement?.blur(); // event.stopImmediatePropagation();
    const index = this.selectedStatuses.indexOf(status);

    if (index >= 0) {
      this.selectedStatuses.splice(index, 1);
    }
    if (this.selectedStatuses.length <= 0) {
      this.currentFilter.statuses = [];
    }
  }
}
