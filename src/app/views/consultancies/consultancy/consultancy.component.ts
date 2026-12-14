import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  Input,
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
} from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatChipsModule } from "@angular/material/chips";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatDialog } from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";

import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectChange, MatSelectModule } from "@angular/material/select";
import { Router, ActivatedRoute } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";

import { Company } from "../../../model/company";
import { CompanyService, Pagination } from "../../../model/company-service";
import { Employee } from "../../../model/employe";
import { Service, Period, Phase } from "../../../model/service";
import { ServiceCategory } from "../../../model/service-category";
import { ServiceFilterRequest } from "../../../model/service-filter-request";
import { AuthService } from "../../auth/auth.service";
import { CompanyManager } from "../../companies/company.manager";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { EmployeeService } from "../../employees/employee.service";

import { Consultancy } from "../../../model/consultancy";
import { MatTableModule } from "@angular/material/table";
import { ConsultancyService } from "../consultancy-service";
import { MatExpansionModule } from "@angular/material/expansion";
import { RegionService } from "../../regions/region.service";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { Observable, startWith, map } from "rxjs";
import { Region } from "../../../../app/model/region";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { CompanyExportData } from "../../companies/companies.component";
import * as XLSX from "xlsx";
import { ConsultancyAgreementComponent } from "./consultancy-agreement/consultancy-agreement.component";

@Component({
  selector: "app-consultancy",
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
    MatTableModule,
    MatExpansionModule,
    NgbAlertModule,
  ],
  templateUrl: "./consultancy.component.html",
  styleUrl: "./consultancy.component.scss",
})
export class ConsultancyComponent {
  @Input() consultancy?: Consultancy;
  dialog = inject(MatDialog);

  dataSource: Company[] = [];
  selectedService?: Service;
  categories: ServiceCategory[] = [];

  selectedCategory?: string;
  selectedCategoryIndex = 0;
  displayedColumns: string[] = [
    "name",
    "address",
    "email",
    "phoneNumber",
    "contactPerson",
  ];

  services: Service[] = [];
  employees: Employee[] = [];
  period = Period;
  isLoading = false;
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

  shouldShowPhase = false;
  @ViewChild("uploader") uploader!: ElementRef<HTMLInputElement>;
  uploadProgress: number = 0;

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
  selectedCompany?: Company;
  panelOpenState = false;
  companyForm: FormGroup;
  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedRegions: Region[] = [];
  get regionInputControl(): FormControl {
    return this.companyForm.get("regionInput") as FormControl;
  }
  filteredRegions: Observable<Region[]> = new Observable<Region[]>();
  regions: Region[] = [];

  constructor(
    private router: Router,
    private fb: FormBuilder,
    private changeDetectorRefs: ChangeDetectorRef,
    private companyManager: CompanyManager,
    private authService: AuthService,
    private consultancyService: ConsultancyService,
    private changeDetectorRef: ChangeDetectorRef,
    private regionService: RegionService,
  ) {
    this.filter = {
      categories: [],
      companies: [],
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
    this.companyForm = this.fb.group({
      name: [, Validators.required],
      address: [this.consultancy?.address, Validators.required],
      email: [
        this.consultancy?.email,
        [Validators.required, this.validateEmails.bind(this)],
      ],
      phoneNumber: [this.consultancy?.phoneNumber, [Validators.required]],
      contactPerson: [this.consultancy?.contactPerson, [Validators.required]],
      trnNumber: [""],
      regionInput: [""],
    });
  }

  ngOnInit(): void {
    if (history.state.consultancy) {
      this.consultancy = history.state.consultancy;
      this.dataSource = this.consultancy?.companies || [];
    }
    this.companyForm = this.fb.group({
      name: [, Validators.required],
      address: [this.consultancy?.address, Validators.required],
      email: [
        this.consultancy?.email,
        [Validators.required, this.validateEmails.bind(this)],
      ],
      phoneNumber: [this.consultancy?.phoneNumber, [Validators.required]],
      contactPerson: [this.consultancy?.contactPerson, [Validators.required]],
      trnNumber: [""],
      regionInput: [""],
    });

    this.loadRegions();
  }

  deleteService(event: Event, serviceToDelete: CompanyService) {
    event.stopImmediatePropagation();
    this.openConfirmDialog(serviceToDelete);
  }

  closeAlert() {
    this.alertMessage = null;
    this.alertType = "info";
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

  openInvoices() {
    const url = `invoices/all`;
    this.router
      .navigate([url], {
        state: { companiesFromConsultancy: this.consultancy },
      })
      .then(() => {
        window.location.reload();
      });
  }

  openServices() {
    const url = `list-services`;
    this.router
      .navigate([url], {
        state: { companiesFromConsultancy: this.consultancy },
      })
      .then(() => {
        window.location.reload();
      });
  }

  openAgreement() {
    const dialogConfig: any = {
      height: this.maxHeight,
      width: this.maxWidth,
      data: { consultancy: this.consultancy },
    };
    this.dialog.open(ConsultancyAgreementComponent, dialogConfig);
  }

  onRowClicked(company: Company) {
    this.selectedCompany = company;
    const url = `companies/${company.id}`;
    this.router.navigate([url], { state: { company: company } });
  }

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() == "superadmin";
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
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

  addCompany() {
    if (this.companyForm.invalid) return;

    this.isLoading = true;
    this.alertMessage = null;
    this.companyForm.value.email = this.companyForm?.value?.email?.replace(
      /\s/g,
      "",
    );
    let newCompany = this.companyForm.value;
    newCompany.regions = this.selectedRegions;

    this.consultancyService
      .addCompanyForConsultancy(newCompany, this.consultancy?.id ?? "")
      .subscribe({
        next: (response) => {
          this.confirmNavigateToClientsPage(response.company);
          this.isLoading = false;

          this.consultancy!.companies = [
            ...(this.consultancy?.companies ?? []),
            response.company,
          ];
          this.dataSource = [...this.consultancy!.companies];
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  confirmNavigateToClientsPage(company: Company): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Comfirm Navigation",
        message: `Client has been added successfully to ${this.consultancy?.name}. Do you want to navigate to the client page?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      this.panelOpenState = false;
      if (result) {
        this.isLoading = true;
        this.navigateToClient(company);
      }
    });
  }

  navigateToClient(company: Company) {
    const url = `companies/${company.id}`;
    this.router.navigate([url], { state: { company: company } });
  }

  loadRegions() {
    this.regionService.getAllRegions().subscribe({
      next: (regions) => {
        this.regions = regions.data || [];
        this.filteredRegions = this.regionInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filter(value)),
        );

        if ((regions?.data?.length ?? 0) <= 1) {
          this.selectedRegions = regions.data ?? [];
        } else if (regions?.data?.length ?? 0 > 1) {
          const firstRegion = regions?.data?.[0];
          if (firstRegion) {
            this.selectedRegions.push(firstRegion);
          }
        }
      },
      error: () => {},
    });
  }

  private _filter(value: string | Region): Region[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "name" in value) {
      filterValue = (value as Region)?.name?.toLowerCase() ?? "";
    } else {
      filterValue = "";
    }

    return this.regions.filter((region) =>
      region.name?.toLowerCase().includes(filterValue),
    );
  }

  removeRegion(region: Region): void {
    const index = this.selectedRegions.indexOf(region);

    if (index >= 0) {
      this.selectedRegions.splice(index, 1);
    }
    this.regionInputControl.setValue(this.selectedRegions);
    this.filteredRegions = this.regionInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value)),
    );
  }

  selectRegion(event: MatAutocompleteSelectedEvent): void {
    const selectedRegion = this.regions.find(
      (region) => region?.name?.trim() === event.option.viewValue.trim(),
    );

    if (selectedRegion && !this.selectedRegions.includes(selectedRegion)) {
      this.selectedRegions.push(selectedRegion);
    }

    this.regionInputControl.setValue(selectedRegion);
    event.option.deselect();
    this.filteredRegions = this.regionInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value)),
    );
  }

  exportToExcel() {
    const companies = this.dataSource;
    const exportData: CompanyExportData[] = companies.map(
      (company: Company) => {
        return {
          name: company.name ?? "",
          address: company.address ?? "",
          email: company.email ?? "",
          phone: company.phoneNumber ?? "",
        };
      },
    );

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
    const headers = [
      `${companies.length} companies under ${this.consultancy?.name}`,
    ];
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

    XLSX.writeFile(workbook, `companies-${new Date().toISOString()}.xlsx`);
  }

  isEmpty(value: any): boolean {
    if (value == null) return true; // null or undefined
    if (typeof value === "string") {
      return value.trim() === ""; // empty or only whitespace
    }
    return false;
  }
}
