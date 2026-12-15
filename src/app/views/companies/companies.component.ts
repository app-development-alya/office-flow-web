import {
  Component,
  AfterViewInit,
  ChangeDetectorRef,
  OnInit,
  inject,
  ViewChild,
  ElementRef,
} from "@angular/core";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatDialog } from "@angular/material/dialog";
import { Router } from "@angular/router";
import { Company, CompanyDraft, DOC_TYPE_LABELS } from "../../model/company";
import { CompanyManager } from "./company.manager";
import { ConfirmDialogComponent } from "../confirm-dialog/confirm-dialog.component";
import { MatTableModule } from "@angular/material/table";
import { MatButton, MatIconButton } from "@angular/material/button";
import { CompanyModalComponent } from "./company-modal/company-modal.component";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { CommonModule } from "@angular/common";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { NgIf } from "@angular/common";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { Pagination } from "../../model/company-service";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import {
  startWith,
  map,
  Observable,
  takeUntil,
  Subject,
  Subscription,
} from "rxjs";
import { Region } from "../../model/region";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { RegionService } from "../regions/region.service";
import { MatChipInputEvent, MatChipsModule } from "@angular/material/chips";
import { MatSelectModule } from "@angular/material/select";
import { AuthService } from "../auth/auth.service";
import { toUser } from "../../model/user";
import * as XLSX from "xlsx";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { Country, COUNTRIES } from "../../../app/model/country";
import { EventBusService } from "../../../app/common/event-bus-service";
import { differenceInDays } from "date-fns";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { DocmanClient } from "../../model/docman";
import { DocmanService } from "../docman-sync/docman.service";
import { KYCManager } from "./company-detail/kyc-detail/kyc-manager";
import { HttpEventType } from "@angular/common/http";
import { FormsModule } from "@angular/forms";
import { MatButtonToggleModule } from "@angular/material/button-toggle";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { INDUSTRY_TYPES } from "../../model/activity";
import { MatBadge } from "@angular/material/badge";
import { Service } from "../../model/service";
import { ServiceCategory } from "../../model/service-category";
import { AIManager } from "../ai-chat/ai-manager";
import { AiFeaturesService } from "../../common/services/ai-features.service";
import { FEATURES } from "../../common/features";
type KycLevel = "red" | "orange" | "blue" | "green";
@Component({
  selector: "app-companies",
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
    MatSlideToggleModule,
    MatDatepickerModule,
    MatProgressSpinnerModule,
    FormsModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    MatBadge,
    MatIconButton,
  ],
  templateUrl: "./companies.component.html",
  styleUrls: ["./companies.component.scss"],
})
export class CompaniesComponent implements OnInit {
  readonly features = FEATURES;
  @ViewChild("regionInput") regionInput?: ElementRef<HTMLInputElement>;
  @ViewChild("industryInput") industryInput!: ElementRef<HTMLInputElement>;
  @ViewChild("kycFileInput") kycFileInput?: ElementRef<HTMLInputElement>;
  companyForm: FormGroup;
  selectedCompany!: Company;
  dialog = inject(MatDialog);
  displayedColumns: string[] = [
    "name",
    "address",
    "email",
    "phone",
    "kycStatus",
    "actions",
  ];
  dataSource: Company[] = [];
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
  isWithNoServices?: boolean;
  activityStatus: "active" | "inactive" | undefined;

  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedRegions: Region[] = [];
  get regionInputControl(): FormControl {
    return this.companyForm.get("regionInput") as FormControl;
  }
  filteredRegions: Observable<Region[]> = new Observable<Region[]>();
  regions: Region[] = [];
  docmanClients: DocmanClient[] = []; //docman clients list
  docmanSearchControl = new FormControl("");
  filteredDocmanClients: DocmanClient[] = [];
  role: string | null = null;
  countries: Country[] = COUNTRIES;
  isMobile = false;
  showMoreFields = false;
  isDocmanLoading = false;
  sameAsAddressRegistered = false;
  sameAsAddressBusiness = false;
  sameAsTradingName = false;

  idVerificationTypes: string[] = [
    "PASSPORT",
    "NATIONAL_ID",
    "DRIVING_LICENSE",
    "VOTER_ID",
  ];

  private destroy$ = new Subject<void>();
  private companiesSub: Subscription | null = null;
  kycDocument: any = {
    file: null,
    type: null,
    expiry: null,
    description: "",
  };
  kycTypes: { name: string; type: string }[] = [
    { name: "Passport", type: "PASSPORT" },
    { name: "National ID", type: "NATIONAL_ID" },
    { name: "Driving License", type: "DRIVING_LICENSE" },
    { name: "Voter ID", type: "VOTER_ID" },

    { name: "Utility Bill", type: "UTILITY_BILL" },
    { name: "Bank Statement", type: "BANK_STATEMENT" },
    { name: "Rental Agreement", type: "RENTAL_AGREEMENT" },
    { name: "Tenancy Contract", type: "TENANCY_CONTRACT" },
    { name: "Residence Certificate", type: "RESIDENCE_CERTIFICATE" },

    { name: "Trade License", type: "TRADE_LICENSE" },
    {
      name: "Certificate of Incorporation",
      type: "CERTIFICATE_OF_INCORPORATION",
    },
    { name: "Memorandum of Association", type: "MEMORANDUM_OF_ASSOCIATION" },
    { name: "Board Resolution", type: "BOARD_RESOLUTION" },
    { name: "Shareholder Register", type: "SHAREHOLDER_REGISTER" },
    { name: "Bank Reference Letter", type: "BANK_REFERENCE_LETTER" },
    { name: "Audited Financials", type: "AUDITED_FINANCIALS" },
    { name: "Tax Return", type: "TAX_RETURN" },
    { name: "Photograph", type: "PHOTO" },
    { name: "Signature Specimen", type: "SIGNATURE" },
    { name: "Establishment Card", type: "ESTABLISHMENT_CARD" },
    { name: "Other", type: "OTHER" },
  ];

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
    "Dubai Science Park (DSP)",
    "Dubai Silicon Oasis Authority (DSOA)",
    "Dubai South",
    "Dubai World Central (DWC)",
    "Dubai World Trade Centre",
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
  serviceFilter: "all" | "active" | "inactive" | "noservice" = "all";

  legalTypes: string[] = [
    "Free Zone Co. with Limited Liability",
    "Limited Liability Company(LLC)",
    "Sole Establishment",
    "Free Zone Company (FZCO)",
    "Limited Liability Company - Single Owner(LLC - SO)",
    "DWC-LLC",
    "FZE (Limited Liability)",
    "Natural Person",
    "Civil Company",
    "Branch of a Foreign Company",
    "Branch of a Local Company",
    "Offshore Company",
    "Public Joint Stock Company (PJSC)",
    "Private Joint Stock Company (PrJSC)",
  ];
  filteredLegalTypes!: Observable<string[]>;
  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;
  isSidebarOpen: boolean = false;
  industryTypes: string[] = INDUSTRY_TYPES;
  selectedIndustryTypes: string[] = [];
  industryInputControl = new FormControl("");
  filteredIndustryTypes!: Observable<string[]>;
  private industryOptionJustSelected = false;
  skeletonRows = Array.from({ length: 10 });
  isLoadingClients = false;
  services: Service[] = [];
  selectedServiceIds: (string | number)[] = [];
  filterPanelOpen = false;
  serviceInputControl = new FormControl("");
  filteredServices!: Observable<Service[]>;
  @ViewChild("serviceInput") serviceInput!: ElementRef<HTMLInputElement>;
  selectedServices: Service[] = [];
  pendingServiceFilter: "all" | "active" | "inactive" | "noservice" = "all";
  pendingSelectedServices: Service[] = [];
  showOnlyPendingDetails: boolean = false;
  pendingSelectedCategory: ServiceCategory | null = null;
  private readonly kycRank: Record<KycLevel, number> = {
    red: 0,
    orange: 1,
    blue: 2,
    green: 3,
  };

  aiManager = inject(AIManager);
  /** Which AI features to show: none until a super admin sets up AI */
  readonly aiFeatures = inject(AiFeaturesService);
  isGeneratingCompanyDraft = false;
  companyAiWarnings: string[] = [];
  companyDuplicate: CompanyDraft["duplicate"] = null;
  companyDrafted = false;
  companyDocType: string | null = null;
  companyDocExpiry: Date | null = null;
  canOfferKyc = false;

  private readonly KYC_TYPE_BY_DOC: Record<string, string> = {
    trade_licence: "TRADE_LICENSE",
    certificate_of_incorporation: "CERTIFICATE_OF_INCORPORATION",
    moa: "MEMORANDUM_OF_ASSOCIATION",
    ejari: "TENANCY_CONTRACT",
    vat_certificate: "OTHER",
  };

  private readonly AI_FILE_MAX = 5 * 1024 * 1024;

  kycFromDraft = false;

  private readonly KYC_MATCH_WARNING =
    "Could not match a KYC document type. Please select it.";

  constructor(
    private router: Router,
    private changeDetectorRef: ChangeDetectorRef,
    private companyService: CompanyManager,
    private fb: FormBuilder,
    private regionService: RegionService,
    private authService: AuthService,
    private eventBus: EventBusService,
    private docmanManager: DocmanService,
    private kycManager: KYCManager,
  ) {
    this.companyForm = this.fb.group({
      name: ["", Validators.required],
      address: ["", Validators.required],
      email: ["", [Validators.required, this.validateEmails.bind(this)]],
      countryCode: ["+971", Validators.required],
      phoneNumber: ["+971", [Validators.required]],
      contactPerson: ["", [Validators.required]],
      docmanClientId: [""],
      regionInput: [""],
      trnNumber: [""],
      legalType: ["", Validators.required],
      tradingName: [""],
      incorporationDate: [""],
      incorporationPlace: [""],
      registrationAuthority: ["", [Validators.required]],
      licenseNumber: [""],
      registeredAddress: [""],
      businessAddress: [""],
      industryType: [""],
      natureOfBusiness: [""],
      financialYearStartDate: ["", Validators.required],
      financialYearEndDate: ["", Validators.required],
    });

    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    if (this.authService.getUser() != undefined) {
      this.getUserDetail();
    }

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });

    if (history.state.showOnlyPendingDetails) {
      // this.filter.statuses = history.state.statuses;
      this.showOnlyPendingDetails =
        history.state.showOnlyPendingDetails || false;
    }
  }

  toggleFilterPanel() {
    if (!this.filterPanelOpen) {
      // opening — seed the panel from whatever's currently applied
      this.pendingServiceFilter = this.serviceFilter;
      this.pendingSelectedServices = [...this.selectedServices];
    }
    this.filterPanelOpen = !this.filterPanelOpen;
  }

  ngOnInit() {
    this.checkMobileView();
    this.companyForm
      .get("countryCode")
      ?.valueChanges.subscribe((selectedCode) => {
        const phoneControl = this.companyForm.get("phoneNumber");
        if (!phoneControl) return;

        const phoneValue = phoneControl.value || "";

        if (!phoneValue.startsWith(selectedCode)) {
          phoneControl.setValue(`${selectedCode}`);
        }
      });
    this.docmanSearchControl.valueChanges.subscribe((search: string | null) => {
      const searchStr =
        typeof search === "string" ? search.trim().toLowerCase() : "";
      const matchingClient = this.docmanClients.find(
        (c) => c.username.toLowerCase() === searchStr,
      );
      this.companyForm
        .get("docmanClientId")
        ?.setValue(matchingClient ? matchingClient.id : null, {
          emitEvent: false,
        });
      this.filteredDocmanClients = this.docmanClients.filter((client) =>
        client.username.toLowerCase().includes(searchStr),
      );
    });
    this.companyForm.get("address")?.valueChanges.subscribe((value) => {
      if (this.sameAsAddressRegistered) {
        this.companyForm.get("registeredAddress")?.setValue(value || "", {
          emitEvent: false,
        });
      }
      if (this.sameAsAddressBusiness) {
        this.companyForm.get("businessAddress")?.setValue(value || "", {
          emitEvent: false,
        });
      }
    });

    this.companyForm.get("name")?.valueChanges.subscribe((value) => {
      if (this.sameAsTradingName) {
        this.companyForm.get("tradingName")?.setValue(value || "", {
          emitEvent: false,
        });
      }
    });

    this.loadCompanies();
    this.loadRegions();
    if (FEATURES.docman) this.loadDocmanClients();
    window.addEventListener("resize", this.checkMobileView.bind(this));

    this.filteredAuthorities = this.companyForm
      .get("registrationAuthority")!
      .valueChanges.pipe(
        startWith(""),
        map((value) => this.filterAuthorities(value || "")),
      );

    this.filteredLegalTypes = this.companyForm
      .get("legalType")!
      .valueChanges.pipe(
        startWith(""),
        map((value) => this.filterLegalTypes(value || "")),
      );

    this.companyForm
      .get("legalType")!
      .valueChanges.pipe(startWith(this.companyForm.get("legalType")!.value))
      .subscribe((legalType) => {
        this.updateConditionalValidators(legalType);
      });

    this.filteredIndustryTypes = this.industryInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterIndustryTypes(value || "")),
    );
    this.loadServices();
    this.loadCategories();
  }

  ngOnDestroy() {
    window.removeEventListener("resize", this.checkMobileView.bind(this));
    this.companiesSub?.unsubscribe();
    this.destroy$.next();
    this.destroy$.complete();
  }

  private filterLegalTypes(value: string): string[] {
    const filterValue = value.toLowerCase();
    return this.legalTypes.filter((type) =>
      type.toLowerCase().includes(filterValue),
    );
  }

  toggleMoreFields() {
    this.showMoreFields = !this.showMoreFields;
  }

  /**
   * Handles the "Same as Address" checkbox next to Registered Address /
   * Business Address. When checked, copies the current Address value in and
   * keeps that field in sync (read-only) while checked; unchecking hands
   * control back to the user.
   */
  onSameAsAddressChange(
    target: "registeredAddress" | "businessAddress",
    checked: boolean,
  ) {
    const targetControl = this.companyForm.get(target);
    if (!targetControl) return;

    if (target === "registeredAddress") {
      this.sameAsAddressRegistered = checked;
    } else {
      this.sameAsAddressBusiness = checked;
    }

    if (checked) {
      targetControl.setValue(this.companyForm.get("address")?.value || "");
      targetControl.disable();
    } else {
      targetControl.enable();
    }
    targetControl.markAsDirty();
    targetControl.markAsTouched();
  }

  /**
   * Handles the "Same as Name" checkbox next to Trading Name. Mirrors
   * onSameAsAddressChange: copies Name in and keeps it synced (read-only)
   * while checked; unchecking hands control back to the user.
   */
  onSameAsNameChange(target: "tradingName", checked: boolean) {
    const targetControl = this.companyForm.get(target);
    if (!targetControl) return;

    this.sameAsTradingName = checked;

    if (checked) {
      targetControl.setValue(this.companyForm.get("name")?.value || "");
      targetControl.disable();
    } else {
      targetControl.enable();
    }
    targetControl.markAsDirty();
    targetControl.markAsTouched();
  }

  checkMobileView() {
    this.isMobile = window.innerWidth < 768;
  }

  loadCompanies() {
    this.companiesSub?.unsubscribe();
    this.isLoadingClients = true;
    this.companiesSub = this.companyService
      .getCompanies(
        this.pagination,
        this.searchTerm,
        this.isWithNoServices,
        this.selectedServices.map((s) => s.id ?? ""),
        this.activityStatus,
        this.showOnlyPendingDetails,
      )
      .pipe(
        takeUntil(this.destroy$), // ← cancels previous request when destroy$ emits
      )
      .subscribe({
        next: (companies) => {
          this.isLoadingClients = false;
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
          this.isLoadingClients = false;
          this.alertMessage =
            error.message || "Something went wrong, please try again.";
          this.changeDetectorRef.detectChanges();
        },
        complete: () => {
          this.companiesSub = null;
        },
      });
  }

  onOpenModal(event: Event, company?: Company) {
    event.stopImmediatePropagation();

    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      height: `${this.maxHeight}px`,
      data: company,
    };

    const dialogRef = this.dialog.open(CompanyModalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        // this.updateCompany(result);
        this.loadCompanies();
      }
    });
  }

  onDelete(event: Event, companyToDelete: Company) {
    event.stopImmediatePropagation();
    this.openConfirmDialog(companyToDelete);
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
    this.kycFromDraft = false;
  }

  addCompany() {
    if (this.companyForm.invalid) return;

    this.isLoading = true;
    this.alertMessage = null;
    let newCompany = this.companyForm.getRawValue();
    newCompany.email = newCompany?.email?.replace(/\s/g, "");
    newCompany.regions = this.selectedRegions;

    newCompany.phoneNumber = this.companyForm.value.phoneNumber.replace(
      /\s+/g,
      "",
    );

    this.companyService.addCompany(newCompany).subscribe({
      next: (response) => {
        let updatedCompany = { ...newCompany, id: response.company.id };
        this.dataSource = [updatedCompany, ...this.dataSource];
        this.selectedRegions = [];

        if ((this.regions?.length ?? 0) <= 1) {
          this.selectedRegions = this.regions ?? [];
        }

        this.companyForm.value.phoneNumber = "";
        this.companyForm.get("registeredAddress")?.enable();
        this.companyForm.get("businessAddress")?.enable();
        this.companyForm.get("tradingName")?.enable();
        this.sameAsAddressRegistered = false;
        this.sameAsAddressBusiness = false;
        this.sameAsTradingName = false;
        this.companyForm.reset();
        this.companyForm.markAsPristine();

        if (response.company.id) {
          this.uploadKycDocuments(response.company.id);
        } else {
          this.isLoading = false;
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  updateCompany(company: Company) {
    company.email = company?.email?.replace(/\s/g, "");
    this.isLoading = true;
    this.companyService.updateCompany(company).subscribe({
      next: () => {
        this.dataSource = this.dataSource.map((comp) =>
          comp.id === company.id ? company : comp,
        );

        this.isLoading = false;
        this.changeDetectorRef.detectChanges();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again.";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  applyFilter(event: Event) {
    const input = event.target as HTMLInputElement;
    const filterValue = input.value.trim().toLowerCase();
    this.searchTerm = filterValue;

    if (this.searchTerm.length >= 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadCompanies();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadCompanies();
    }
  }

  clearSearch(input: HTMLInputElement) {
    this.searchTerm = "";
    input.value = "";
    if (this.searchTerm.length >= 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadCompanies();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadCompanies();
    }
  }

  closeAlert() {
    this.alertMessage = null;
  }

  onRowClicked(company: Company) {
    this.selectedCompany = company;
    const url = `companies/${company.id}`;
    this.router.navigate([url], { state: { company: company } });
  }

  openConfirmDialog(companyToDelete: Company): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete ${companyToDelete.name}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.companyService.deleteCompany(companyToDelete.id!).subscribe({
          next: () => {
            this.dataSource = this.dataSource.filter(
              (company) => company.id !== companyToDelete.id,
            );
            this.isLoading = false;
            this.changeDetectorRef.detectChanges();
          },
          error: (error) => {
            this.isLoading = false;
            this.alertMessage =
              error.message || "Something went wrong, please try again.";
            this.changeDetectorRef.detectChanges();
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
      this.loadCompanies();
    }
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

  loadDocmanClients() {
    console.log("Loading Docman Clients");
    this.isDocmanLoading = true;
    this.docmanManager.getAllDocmanClients().subscribe({
      next: (clients) => {
        this.docmanClients = clients || [];
        this.filteredDocmanClients = [...this.docmanClients];
        this.isDocmanLoading = false;
        this.changeDetectorRef.detectChanges();
      },
      error: (error) => {
        console.error("Error loading Docman clients:", error);
        this.isDocmanLoading = false;
      },
    });
  }

  onDocmanSelect(event: MatAutocompleteSelectedEvent) {
    const selectedId = event.option.value;
    this.companyForm.get("docmanClientId")?.setValue(selectedId);
    const selectedClient = this.docmanClients.find((c) => c.id === selectedId);
    if (selectedClient) {
      this.docmanSearchControl.setValue(selectedClient.username, {
        emitEvent: false,
      });
    }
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

    setTimeout(() => {
      if (this.regionInput) {
        this.regionInput.nativeElement.value = "";
        this.regionInput.nativeElement.blur();
      }
    });

    event.option.deselect();

    this.filteredRegions = this.regionInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value)),
    );
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() == "superadmin" ||
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin" ||
      this.role?.toLowerCase() === "proadmin" ||
      this.role?.toLowerCase() === "accountingadmin"
    );
  }

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() == "superadmin";
  }

  showNoServiceToggle(): boolean {
    return (
      this.role?.toLowerCase() == "superadmin" ||
      this.role?.toLowerCase() == "proadmin"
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

  getAllCompaniesAndExport() {
    this.isLoading = true;
    let pagination: Pagination = { ...this.pagination, pageSize: 9999999 };
    this.companyService
      .getCompanies(
        pagination,
        this.searchTerm,
        this.isWithNoServices,
        this.selectedServices.map((s) => s.id ?? ""),
        this.activityStatus,
        this.showOnlyPendingDetails,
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

  exportToExcel(companies: Company[]) {
    const companiesWithStatus = companies.map((company) => ({
      ...company,
      kyc: this.getKYCStatus(company),
      // Format date nicely for Excel
      incorporationDateFormatted: company.incorporationDate
        ? new Date(company.incorporationDate).toLocaleDateString("en-GB")
        : "",
    }));

    const exportData: CompanyExportData[] = companiesWithStatus.map(
      (company: any) => ({
        name: company.name ?? "",
        tradingName: company.tradingName ?? "",
        legalType: company.legalType ?? "",
        address: company.address ?? "",
        registeredAddress: company.registeredAddress ?? "",
        businessAddress: company.businessAddress ?? "",
        email: company.email ?? "",
        phone: company.phoneNumber ?? "",
        contactPerson: company.contactPerson ?? "",
        trnNumber: company.trnNumber ?? "",
        licenseNumber: company.licenseNumber ?? "",
        incorporationDate: company.incorporationDateFormatted ?? "",
        incorporationPlace: company.incorporationPlace ?? "",
        registrationAuthority: company.registrationAuthority ?? "",
        industryType: company.industryType ?? "",
        natureOfBusiness: company.natureOfBusiness ?? "",
        kyc: company.kyc ?? "",
      }),
    );

    // Create worksheet
    const worksheet: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([]);

    const title = [
      `${companies.length} Companies Exported on ${new Date().toLocaleDateString()}`,
    ];
    const headers = [
      "Company Name",
      "Trading Name",
      "Legal Type",
      "Address",
      "Registered Address",
      "Business Address",
      "Email",
      "Phone",
      "Contact Person",
      "TRN Number",
      "License Number",
      "Incorporation Date",
      "Incorporation Place",
      "Registration Authority",
      "Industry Type",
      "Activities",
      "KYC Status",
    ];

    XLSX.utils.sheet_add_aoa(worksheet, [title], { origin: "A1" });
    XLSX.utils.sheet_add_aoa(worksheet, [headers], { origin: "A2" });

    // Add data from row 3
    XLSX.utils.sheet_add_json(worksheet, exportData, {
      origin: "A3",
      skipHeader: true,
    });

    // Merge title across all columns
    const lastColumn = headers.length - 1;
    worksheet["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: lastColumn } }];

    // Auto column widths
    worksheet["!cols"] = [
      { wch: 50 }, // Name
      { wch: 30 }, // Trading Name
      { wch: 25 }, // Legal Type
      { wch: 50 }, // Address
      { wch: 50 }, // Registered Address
      { wch: 50 }, // Business Address
      { wch: 30 }, // Email
      { wch: 18 }, // Phone
      { wch: 25 }, // Contact Person
      { wch: 20 }, // TRN
      { wch: 20 }, // License
      { wch: 18 }, // Inc. Date
      { wch: 25 }, // Inc. Place
      { wch: 40 }, // Authority
      { wch: 25 }, // Industry
      { wch: 40 }, // Activities
      { wch: 40 }, // KYC
    ];

    const workbook: XLSX.WorkBook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Companies");

    const fileName = `companies-${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(workbook, fileName);
  }

  onFilterChange() {
    this.isWithNoServices = undefined;
    this.activityStatus = undefined;

    switch (this.serviceFilter) {
      case "noservice":
        this.isWithNoServices = true;
        break;
      case "active":
        this.activityStatus = "active";
        break;
      case "inactive":
        this.activityStatus = "inactive";
        break;
      case "all":
      default:
        // both stay undefined
        break;
    }

    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.loadCompanies();
  }

  getKYCStatus(company: Company): string {
    const today = new Date();

    // ✅ Exclude Compliance Form from regular KYC documents
    const kycDocs =
      company.documents?.filter(
        (doc) => doc.isKYC == 1 && doc.type !== "COMPLIANCE_FORM",
      ) || [];

    // GOAML documents
    const goamlDocs = company.documents?.filter((doc) => doc.isKYC == 0) || [];

    let messages: string[] = [];

    // --- KYC Checks ---
    if (kycDocs.length === 0) {
      messages.push("No KYC uploaded");
    } else {
      const expirableDocs = kycDocs.filter(
        (doc) =>
          this.idVerificationTypes.includes(doc.type) ||
          doc.type === "TENANCY_CONTRACT",
      );

      const expiredKycCount = expirableDocs.filter(
        (doc) => doc.expiry && new Date(doc.expiry) < today,
      ).length;

      const expiringSoonKycCount = expirableDocs.filter((doc) => {
        if (doc.expiry) {
          const daysToExpire = differenceInDays(new Date(doc.expiry), today);
          return daysToExpire > 0 && daysToExpire <= 30;
        }
        return false;
      }).length;

      if (expiredKycCount > 0) {
        messages.push(`${expiredKycCount} KYC document(s) expired`);
      }

      if (expiringSoonKycCount > 0) {
        messages.push(`${expiringSoonKycCount} KYC document(s) expiring soon`);
      }
    }

    // --- Compliance Form Check ---
    const complianceForm = company.documents?.find(
      (doc) => doc.isKYC == 1 && doc.type === "COMPLIANCE_FORM",
    );

    if (!complianceForm) {
      messages.push("Compliance form not uploaded");
    }

    // --- GOAML Checks ---
    if (goamlDocs.length === 0) {
      messages.push("No GOAML uploaded");
    } else {
      const validGoamlDocs = goamlDocs.filter((doc) => doc.goaml_run_by);
      if (validGoamlDocs.length === 0) {
        messages.push("GOAML uploaded but no run date");
      } else {
        const latestGoaml = validGoamlDocs.sort(
          (a, b) =>
            new Date(b.goaml_run_by!).getTime() -
            new Date(a.goaml_run_by!).getTime(),
        )[0];

        const daysSinceLastRun = differenceInDays(
          today,
          new Date(latestGoaml.goaml_run_by!),
        );

        if (daysSinceLastRun > 365) {
          messages.push("GOAML not updated for over a year");
        } else {
          messages.push(
            `GOAML last updated on ${new Date(
              latestGoaml.goaml_run_by!,
            ).toLocaleDateString()}`,
          );
        }
      }
    }

    return messages.length > 0
      ? messages.join(". ") + "."
      : "All documents are up to date.";
  }

  getKYCColor(company: Company): "green" | "orange" | "red" | "blue" {
    const today = new Date();

    const kycDocs =
      company.documents?.filter(
        (doc) => doc.isKYC == 1 && doc.type !== "COMPLIANCE_FORM",
      ) || [];
    const goamlDocs = company.documents?.filter((doc) => doc.isKYC == 0) || [];

    let danger = false;
    let warning = false;

    // --- Compliance Form Check ---
    const complianceForm = company.documents?.find(
      (doc) => doc.isKYC == 1 && doc.type === "COMPLIANCE_FORM",
    );
    const missingComplianceForm = !complianceForm; // ← track it, don't return early

    // --- Expiry check for other KYC docs only ---
    for (const doc of kycDocs) {
      if (doc.expiry) {
        const expiryDate = new Date(doc.expiry);
        const daysToExpire = differenceInDays(expiryDate, today);

        if (expiryDate < today || daysToExpire <= 30) {
          warning = true;
        }
      }
    }

    // --- GOAML Checks ---
    if (goamlDocs.length === 0) {
      danger = true;
    } else {
      const recentGoaml = goamlDocs
        .filter((doc) => doc.goaml_run_by)
        .sort(
          (a, b) =>
            new Date(b.goaml_run_by!).getTime() -
            new Date(a.goaml_run_by!).getTime(),
        )[0];

      if (recentGoaml && recentGoaml.goaml_run_by) {
        const daysSinceRun = differenceInDays(
          today,
          new Date(recentGoaml.goaml_run_by),
        );
        const monthsSinceRun = daysSinceRun / 30;

        if (monthsSinceRun > 12) {
          danger = true;
        } else if (monthsSinceRun >= 11 && monthsSinceRun <= 12) {
          warning = true;
        }
      } else {
        warning = true;
      }
    }

    // Priority: red → orange → blue → green
    if (danger) return "red";
    if (warning) return "orange";
    if (missingComplianceForm) return "blue"; // ← only reached if no red/orange
    return "green";
  }

  async openCompanyEmployees() {
    const url = `companies/employees`;
    this.router.navigate([url]);
  }

  onKycFileSelected(event: any) {
    this.kycFromDraft = false;
    const file = event.target.files[0];
    if (file) {
      this.kycDocument.file = file;
      this.kycDocument.description = file.name;
    }
  }

  private uploadKycDocuments(companyId: string) {
    const doc = this.kycDocument;

    if (!doc.file) return;

    this.isLoading = true;

    this.kycManager
      .uploadKYC(
        companyId,
        doc.description || "",
        doc.file,
        doc.type?.type || "OTHER",
        doc.expiry,
        undefined,
        true,
      )
      .subscribe({
        error: () => {
          this.isLoading = false;
          this.alertMessage = "Upload failed. Please try again.";
        },
        complete: () => {
          this.isLoading = false;
          this.togglePanel();

          // reset
          this.kycDocument = {
            file: null,
            type: null,
            expiry: null,
            description: "",
          };
        },
      });
  }

  isKycValid(): boolean {
    const doc = this.kycDocument;
    return doc.file && doc.type;
  }

  private filterAuthorities(value: string): string[] {
    const filterValue = value.toLowerCase();

    return this.authorities.filter((authority) =>
      authority.toLowerCase().includes(filterValue),
    );
  }

  private updateConditionalValidators(
    legalType: string | { type: string } | null,
  ) {
    const isNaturalPerson = legalType === "Natural Person";

    const fieldsToToggle = [
      "registrationAuthority",
      "financialYearStartDate",
      "financialYearEndDate",
    ];

    fieldsToToggle.forEach((fieldName) => {
      const control = this.companyForm.get(fieldName);
      if (!control) return;

      if (isNaturalPerson) {
        control.clearValidators();
      } else {
        control.setValidators([Validators.required]);
      }
      control.updateValueAndValidity(); // no emitEvent: false — let Material pick up the status change
    });
  }

  private _filterIndustryTypes(value: string): string[] {
    const filterValue = value.toLowerCase();
    return this.industryTypes.filter(
      (industry) =>
        industry.toLowerCase().includes(filterValue) &&
        !this.selectedIndustryTypes.includes(industry),
    );
  }

  showAddIndustryOption(): boolean {
    const value = (this.industryInputControl.value || "").trim();
    if (!value) return false;
    const existsInList = this.industryTypes.some(
      (i) => i.toLowerCase() === value.toLowerCase(),
    );
    const alreadySelected = this.selectedIndustryTypes.some(
      (i) => i.toLowerCase() === value.toLowerCase(),
    );
    return !existsInList && !alreadySelected;
  }

  selectIndustryType(event: MatAutocompleteSelectedEvent): void {
    this.industryOptionJustSelected = true; // guard flag

    const value = (event.option.value || "").trim();
    if (
      value &&
      !this.selectedIndustryTypes.some(
        (i) => i.toLowerCase() === value.toLowerCase(),
      )
    ) {
      this.selectedIndustryTypes.push(value);
      this.updateIndustryTypeFormValue();
    }
    this.industryInputControl.setValue("");
    if (this.industryInput) {
      this.industryInput.nativeElement.value = "";
    }
  }

  addIndustryTypeFromInput(event: MatChipInputEvent): void {
    const value = (event.value || "").trim();
    if (
      value &&
      !this.selectedIndustryTypes.some(
        (i) => i.toLowerCase() === value.toLowerCase(),
      )
    ) {
      this.selectedIndustryTypes.push(value);
      this.updateIndustryTypeFormValue();
    }
    event.chipInput?.clear();
    this.industryInputControl.setValue("");
  }

  removeIndustryType(industry: string): void {
    const index = this.selectedIndustryTypes.indexOf(industry);
    if (index >= 0) {
      this.selectedIndustryTypes.splice(index, 1);
      this.updateIndustryTypeFormValue();
    }
  }

  private updateIndustryTypeFormValue(): void {
    this.companyForm.patchValue({
      industryType: this.selectedIndustryTypes.join(", "),
    });
    this.companyForm.get("industryType")?.markAsTouched();
  }

  onIndustryInputBlur(): void {
    // Let optionSelected (if any) run first — it fires right after blur
    setTimeout(() => {
      if (this.industryOptionJustSelected) {
        this.industryOptionJustSelected = false;
        return; // a real option was picked, don't also add raw text
      }

      const value = (this.industryInputControl.value || "").trim();
      if (
        value &&
        !this.selectedIndustryTypes.some(
          (i) => i.toLowerCase() === value.toLowerCase(),
        )
      ) {
        this.selectedIndustryTypes.push(value);
        this.updateIndustryTypeFormValue();
      }
      this.industryInputControl.setValue("");
    }, 150); // small delay so optionSelected's flag is set before we check it
  }

  loadServices() {
    this.companyService.getAllServices().subscribe({
      next: (services) => {
        this.services = services;
        this.filteredServices = this.serviceInputControl.valueChanges.pipe(
          startWith(""),
          map((value) =>
            this.filterServiceOptions(typeof value === "string" ? value : ""),
          ),
        );
      },
    });
  }

  loadServicesByCategory() {
    this.companyService.getServices(this.selectedCategory ?? "").subscribe({
      next: (services) => {
        this.services = services;
        this.filteredServices = this.serviceInputControl.valueChanges.pipe(
          startWith(""),
          map((value) =>
            this.filterServiceOptions(typeof value === "string" ? value : ""),
          ),
        );
      },
    });
  }

  private filterServiceOptions(value: string) {
    const filterValue = value.toLowerCase();
    return this.services.filter(
      (s) =>
        s.name.toLowerCase().includes(filterValue) &&
        !this.pendingSelectedServices.includes(s) &&
        (!this.pendingSelectedCategory ||
          s.categoryId === this.pendingSelectedCategory.id),
    );
  }

  selectServiceFilter(event: MatAutocompleteSelectedEvent) {
    const service = event.option.value;
    if (!this.selectedServices.includes(service)) {
      this.selectedServices.push(service);
    }
    this.serviceInput.nativeElement.value = "";
    this.serviceInputControl.setValue("");
    this.onServiceFilterChange();
  }

  removeServiceFilter(service: Service) {
    const index = this.selectedServices.indexOf(service);
    if (index >= 0) this.selectedServices.splice(index, 1);
    this.onServiceFilterChange();
  }

  onServiceFilterChange() {
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.loadCompanies();
  }

  selectPendingService(event: MatAutocompleteSelectedEvent) {
    const service = event.option.value;
    if (!this.pendingSelectedServices.includes(service)) {
      this.pendingSelectedServices.push(service);
    }
    this.serviceInput.nativeElement.value = "";
    this.serviceInputControl.setValue("");
  }

  removePendingService(service: Service) {
    const index = this.pendingSelectedServices.indexOf(service);
    if (index >= 0) this.pendingSelectedServices.splice(index, 1);
  }

  private commitFilters() {
    this.serviceFilter = this.pendingServiceFilter;
    this.selectedServices = [...this.pendingSelectedServices];
    this.onFilterChange(); // existing — sets isWithNoServices, resets pagination, calls loadCompanies()
  }

  applyFilters() {
    this.commitFilters();
    this.filterPanelOpen = false;
  }

  clearFilters() {
    this.pendingServiceFilter = "all";
    this.pendingSelectedServices = [];
    this.showOnlyPendingDetails = false;
    this.selectedCategory = undefined;
    this.pendingSelectedCategory = null;
    this.commitFilters();
  }

  hasActiveFilters(): boolean {
    return (
      this.serviceFilter !== "all" ||
      this.selectedServices.length > 0 ||
      this.showOnlyPendingDetails == true
    );
  }

  activeFilterCount(): number {
    return (
      (this.serviceFilter !== "all" ? 1 : 0) + this.selectedServices.length
    );
  }

  // Human-readable label for the current status filter chip
  getStatusFilterLabel(): string {
    switch (this.serviceFilter) {
      case "active":
        return "Active Clients";
      case "inactive":
        return "Inactive Clients";
      case "noservice":
        return "Clients with No Services";
      default:
        return "";
    }
  }

  // Removes just the status chip, keeps service chips intact
  removeStatusFilterChip(): void {
    this.serviceFilter = "all";
    this.pendingServiceFilter = "all"; // keep panel in sync if reopened
    this.onFilterChange();
  }

  // Removes a single service chip, keeps status filter intact
  removeAppliedServiceFilter(service: Service): void {
    const index = this.selectedServices.indexOf(service);
    if (index >= 0) this.selectedServices.splice(index, 1);

    // keep pending list in sync too, in case panel is reopened without a fresh seed
    const pendingIndex = this.pendingSelectedServices.indexOf(service);
    if (pendingIndex >= 0) this.pendingSelectedServices.splice(pendingIndex, 1);

    this.onServiceFilterChange();
  }

  get appliedFilters(): AppliedFilter[] {
    const filters: AppliedFilter[] = [];

    if (this.serviceFilter !== "all") {
      filters.push({
        key: "Status",
        value: [this.getStatusFilterLabel()],
        onRemove: () => this.removeStatusFilterChip(),
      });
    }

    if (this.selectedServices.length > 0) {
      filters.push({
        key: "Services",
        value: this.selectedServices.map((s) => s.name),
        onRemove: () => this.removeAllServiceFilters(),
      });
    }

    return filters;
  }

  removeAllServiceFilters(): void {
    this.selectedServices = [];
    this.pendingSelectedServices = [];
    this.onServiceFilterChange();
  }

  categories: ServiceCategory[] = [];
  selectedCategory?: string;

  loadCategories() {
    this.companyService.getCategories().subscribe({
      next: (categories) => {
        this.categories = categories;
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  selectAllPendingServices() {
    const eligible = this.services.filter(
      (s) =>
        !this.pendingSelectedCategory ||
        s.categoryId === this.pendingSelectedCategory.id,
    );

    eligible.forEach((s) => {
      if (!this.pendingSelectedServices.includes(s)) {
        this.pendingSelectedServices.push(s);
      }
    });
  }

  onPendingCategoryChange() {
    this.serviceInputControl.setValue(this.serviceInputControl.value);
  }

  kycIssues(element: Company): { text: string; level: KycLevel }[] {
    const raw = (this.getKYCStatus(element) || "").trim().replace(/\.$/, "");
    if (!raw) return [];

    return raw
      .split(/\.\s+/) // messages are joined with ". "
      .map((s) => s.trim())
      .filter(Boolean)
      .map((text) => ({ text, level: this.kycLevel(text, element) }))
      .sort((a, b) => this.kycRank[a.level] - this.kycRank[b.level]);
  }

  private kycLevel(text: string, element: Company): KycLevel {
    const t = text.toLowerCase();

    if (t.startsWith("no goaml") || t.includes("over a year")) return "red";
    if (
      t.includes("expired") ||
      t.includes("expiring soon") ||
      t.includes("no run date") ||
      t.startsWith("no kyc") ||
      t.startsWith("compliance form")
    )
      return "orange"; // ← moved here
    if (t.startsWith("goaml last updated"))
      return this.goamlRecentLevel(element);
    if (t.startsWith("all documents")) return "green";
    return "orange";
  }

  private goamlRecentLevel(company: Company): KycLevel {
    const runs = (company.documents || [])
      .filter((d) => d.isKYC == 0 && d.goaml_run_by)
      .map((d) => new Date(d.goaml_run_by!).getTime());
    if (!runs.length) return "orange";
    const months =
      differenceInDays(new Date(), new Date(Math.max(...runs))) / 30;
    return months >= 11 ? "orange" : "green";
  }

  emailList(element: any): string[] {
    return (element?.email || "")
      .split(/[,;]/)
      .map((e: string) => e.trim())
      .filter(Boolean);
  }

  initials(name: string): string {
    const parts = (name || "?").trim().split(/\s+/);
    return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase();
  }

  trackById = (_: number, row: any) => row?.id ?? row;

  onGenerateCompanyDraft(text: string): void {
    this.kycFromDraft = false;
    const t = text.trim();
    if ((t.length < 5 && !this.companyAiFile) || this.isGeneratingCompanyDraft)
      return;
    this.isGeneratingCompanyDraft = true;
    this.companyAiWarnings = [];
    this.companyDuplicate = null;
    this.companyDocExpiry = null;
    this.canOfferKyc = false;
    this.aiManager
      .generateCompanyDraft(t.length >= 5 ? t : "", this.companyAiFile)
      .subscribe({
        next: (res) => {
          this.isGeneratingCompanyDraft = false;
          this.applyCompanyDraft(res);
        },
        error: (error) => {
          this.isGeneratingCompanyDraft = false;
          this.companyAiWarnings = [
            error.error?.message ||
              error.message ||
              "Could not generate the company draft. Please try again.",
          ];
        },
      });
  }

  private isoToDate(iso?: string): Date | null {
    const m = iso?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  }

  private applyCompanyDraft(res: CompanyDraft): void {
    const d = res.draft;
    const patch: Record<string, unknown> = {};

    (
      [
        "name",
        "contactPerson",
        "email",
        "address",
        "legalType",
        "registrationAuthority",
        "licenseNumber",
        "incorporationPlace",
        "natureOfBusiness",
        "trnNumber",
      ] as const
    ).forEach((k) => {
      if (d[k]) patch[k] = d[k];
    });

    const inc = this.isoToDate(d.incorporationDate);
    if (inc) patch["incorporationDate"] = inc;
    const fyStart = this.isoToDate(d.financialYearStartDate);
    if (fyStart) patch["financialYearStartDate"] = fyStart;
    const fyEnd = this.isoToDate(d.financialYearEndDate);
    if (fyEnd) patch["financialYearEndDate"] = fyEnd;

    // an explicit value from the text must not be overwritten by a "Same as…" sync
    if (d.tradingName) {
      this.sameAsTradingName = false;
      patch["tradingName"] = d.tradingName;
    }
    if (d.registeredAddress) {
      this.sameAsAddressRegistered = false;
      patch["registeredAddress"] = d.registeredAddress;
    }
    if (d.businessAddress) {
      this.sameAsAddressBusiness = false;
      patch["businessAddress"] = d.businessAddress;
    }

    this.companyForm.patchValue(patch);

    if (d.phoneNumber) {
      // longest matching country code first, then the full number
      const code = this.countries
        .map((c: any) => String(c.code))
        .filter((c: string) => d.phoneNumber!.startsWith(c))
        .sort((a: string, b: string) => b.length - a.length)[0];
      if (code) this.companyForm.patchValue({ countryCode: code });
      this.companyForm.patchValue({ phoneNumber: d.phoneNumber });
    }

    if (
      d.industryType &&
      !this.selectedIndustryTypes.includes(d.industryType)
    ) {
      this.selectedIndustryTypes = [
        ...this.selectedIndustryTypes,
        d.industryType,
      ];
      // TODO: mirror whatever selectIndustryType() does to the form (see note 1)
      this.companyForm.patchValue({
        industryType: this.selectedIndustryTypes.join(", "),
      });
    }

    // the form has more required fields than the API's "missing" list (legal type, FY dates)
    this.companyForm.markAllAsTouched();
    this.companyAiWarnings = res.warnings;
    this.companyDuplicate = res.duplicate;
    this.companyDrafted = true;

    this.companyDocExpiry = this.isoToDate(res.documentExpiry);
    this.companyDocType = res.documentType ?? "";
    this.canOfferKyc =
      !!this.companyAiFile &&
      !!res?.documentType &&
      Object.prototype.hasOwnProperty.call(
        this.KYC_TYPE_BY_DOC,
        res?.documentType,
      ) &&
      !this.kycDocument.file;
  }

  companyAiFile: File | null = null;

  onCompanyAiFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    input.value = ""; // allows re-picking the same file
    if (!file) return;
    if (
      !["application/pdf", "image/png", "image/jpeg", "image/webp"].includes(
        file.type,
      )
    ) {
      this.companyAiWarnings = ["Please upload a PDF, PNG, JPG or WebP file."];
      return;
    }
    if (file.size > this.AI_FILE_MAX) {
      this.companyAiWarnings = ["The file is too large (maximum 5 MB)."];
      return;
    }
    this.companyAiFile = file;
    this.companyAiWarnings = [];
  }

  clearCompanyAiFile(): void {
    this.companyAiFile = null;
  }

  useAsKyc(): void {
    const file = this.companyAiFile;
    const code = this.companyDocType
      ? this.KYC_TYPE_BY_DOC[this.companyDocType]
      : undefined;
    if (!file || !code) return;

    this.kycDocument.file = file;
    this.kycDocument.description = file.name;

    const type = this.kycTypes.find((k) => k.type === code);
    if (type) this.kycDocument.type = type;
    else
      this.companyAiWarnings = [
        ...this.companyAiWarnings,
        this.KYC_MATCH_WARNING,
      ];

    if (this.companyDocExpiry) this.kycDocument.expiry = this.companyDocExpiry;

    // mirror the file into the native picker so it shows the file name
    if (this.kycFileInput) {
      const dt = new DataTransfer();
      dt.items.add(file);
      this.kycFileInput.nativeElement.files = dt.files;
    }
    this.canOfferKyc = false;
  }

  get companyDocExpired(): boolean {
    if (!this.companyDocExpiry) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return this.companyDocExpiry < today;
  }

  docTypeLabel(t: string): string {
    return DOC_TYPE_LABELS[t] ?? t;
  }

  onUseAsKycChange(checked: boolean): void {
    if (checked) {
      this.useAsKyc();
      // stay ticked only if useAsKyc() actually applied the file
      this.kycFromDraft = !!this.kycDocument.file;
    } else {
      this.clearKycFromDraft();
    }
  }

  private clearKycFromDraft(): void {
    this.kycDocument.file = null;
    this.kycDocument.type = null;
    this.kycDocument.expiry = null;
    this.kycDocument.description = "";

    if (this.kycFileInput) {
      this.kycFileInput.nativeElement.value = "";
    }

    // remove the "could not match" warning if useAsKyc() added it
    this.companyAiWarnings = this.companyAiWarnings.filter(
      (w) => w !== this.KYC_MATCH_WARNING,
    );

    this.kycFromDraft = false;
    this.canOfferKyc = true; // bring the checkbox back
  }
}

export interface CompanyExportData {
  name: string;
  tradingName?: string;
  legalType?: string;
  address?: string;
  registeredAddress?: string;
  businessAddress?: string;
  email?: string;
  phone?: string;
  contactPerson?: string;
  trnNumber?: string;
  licenseNumber?: string;
  incorporationDate?: string;
  incorporationPlace?: string;
  registrationAuthority?: string;
  industryType?: string;
  natureOfBusiness?: string;
  kyc?: string;
}

interface AppliedFilter {
  key: string;
  value: string[];
  onRemove: () => void;
}
