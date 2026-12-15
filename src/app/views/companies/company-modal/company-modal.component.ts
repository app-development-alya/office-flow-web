import {
  Component,
  ElementRef,
  inject,
  Inject,
  Optional,
  ViewChild,
} from "@angular/core";
import {
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from "@angular/material/dialog";
import { MatInputModule } from "@angular/material/input";
import { MatButtonModule } from "@angular/material/button";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
} from "@angular/forms";
import { Company } from "../../../model/company";
import { ReactiveFormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { startWith, map, Observable } from "rxjs";
import { Region } from "../../../model/region";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { RegionService } from "../../regions/region.service";
import { MatChipInputEvent, MatChipsModule } from "@angular/material/chips";
import { MatIconModule } from "@angular/material/icon";
import { MatSelectModule } from "@angular/material/select";
import { validateEmails } from "../../../common/email.format";
import { MAT_DIALOG_DATA } from "@angular/material/dialog";
import {
  Country,
  COUNTRIES,
  findCountryByPhoneNumber,
} from "../../../../app/model/country";
import { CompanyManager } from "../company.manager";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { DocmanClient, DocmanCompany } from "../../../model/docman";
import { DocmanService } from "../../docman-sync/docman.service";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { INDUSTRY_TYPES } from "../../../model/activity";
import { FEATURES } from "../../../common/features";

@Component({
  selector: "app-company-modal",
  standalone: true,
  imports: [
    MatButtonModule,
    MatDialogActions,
    MatDialogTitle,
    MatDialogContent,
    MatInputModule,
    ReactiveFormsModule,
    CommonModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    NgbAlertModule,
    MatDatepickerModule,
    MatProgressSpinnerModule,
    MatProgressBarModule,
    MatCheckboxModule,
  ],
  templateUrl: "./company-modal.component.html",
  styleUrl: "./company-modal.component.scss",
})
export class CompanyModalComponent {
  readonly features = FEATURES;
  @ViewChild("regionInput") regionInput?: ElementRef<HTMLInputElement>;
  @ViewChild("industryInput") industryInput!: ElementRef<HTMLInputElement>;
  readonly dialogRef = inject(MatDialogRef<CompanyModalComponent>);
  company?: Company;
  companyForm: FormGroup;

  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedRegions: Region[] = [];
  get regionInputControl(): FormControl {
    return this.companyForm.get("regionInput") as FormControl;
  }
  filteredRegions: Observable<Region[]> = new Observable<Region[]>();
  regions: Region[] = [];
  isLoading = false;
  alertMessage: string | null = null;
  countries: Country[] = COUNTRIES;
  docmanClients: DocmanClient[] = [];
  isDocmanLoading = false;
  docmanSearchControl = new FormControl("");
  filteredDocmanClients: DocmanClient[] = [];
  showMoreFields = false;
  sameAsAddressRegistered = false;
  sameAsAddressBusiness = false;
  sameAsTradingName = false;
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

  industryTypes: string[] = INDUSTRY_TYPES;
  selectedIndustryTypes: string[] = [];
  industryInputControl = new FormControl("");
  filteredIndustryTypes!: Observable<string[]>;
  private industryOptionJustSelected = false;

  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: Company,
    private regionService: RegionService,
    private companyService: CompanyManager,
    private docmanManager: DocmanService,
  ) {
    this.company = data;
    let country = findCountryByPhoneNumber(this.company.phoneNumber ?? "");

    let docmanClientId = this.company.docmanClient?.id || "";

    this.companyForm = this.fb.group({
      id: [this.company.id],
      name: [this.company.name, Validators.required],
      address: [this.company.address, Validators.required],
      email: [
        this.company.email,
        [Validators.required, validateEmails.bind(this)],
      ],
      countryCode: [country?.code, Validators.required],
      phoneNumber: [this.company.phoneNumber, Validators.required],
      contactPerson: [this.company.contactPerson, Validators.required],
      docmanClientId: [docmanClientId],
      trnNumber: [this.company.trnNumber],
      regionInput: [""],
      legalType: [this.company.legalType, Validators.required],
      tradingName: [this.company.tradingName],
      incorporationDate: [this.company.incorporationDate],
      incorporationPlace: [this.company.incorporationPlace],
      registrationAuthority: [
        this.company.registrationAuthority,
        Validators.required,
      ],
      licenseNumber: [this.company.licenseNumber],
      registeredAddress: [this.company.registeredAddress],
      businessAddress: [this.company.businessAddress],
      industryType: [this.company.industryType],
      natureOfBusiness: [this.company.natureOfBusiness],
      financialYearStartDate: [
        this.company.financialYearStartDate,
        Validators.required,
      ],
      financialYearEndDate: [
        this.company.financialYearEndDate,
        Validators.required,
      ],
    });

    if (this.company.industryType) {
      this.selectedIndustryTypes = String(this.company.industryType)
        .split(",")
        .map((v) => v.trim())
        .filter((v) => v.length > 0);
    }

    // Pre-check "Same as ..." if the existing data already matches, so the
    // checkboxes reflect reality when editing a company instead of looking
    // unchecked next to identical values.
    if (
      this.company.registeredAddress &&
      this.company.registeredAddress === this.company.address
    ) {
      this.sameAsAddressRegistered = true;
      this.companyForm.get("registeredAddress")?.disable();
    }
    if (
      this.company.businessAddress &&
      this.company.businessAddress === this.company.address
    ) {
      this.sameAsAddressBusiness = true;
      this.companyForm.get("businessAddress")?.disable();
    }
    if (
      this.company.tradingName &&
      this.company.tradingName === this.company.name
    ) {
      this.sameAsTradingName = true;
      this.companyForm.get("tradingName")?.disable();
    }

    if (FEATURES.docman) this.loadDocmanCompany();
    this.loadRegions();
    if (FEATURES.docman) this.loadDocmanClients();
  }

  toggleMoreFields() {
    this.showMoreFields = !this.showMoreFields;
  }

  ngOnInit() {
    this.companyForm
      .get("countryCode")
      ?.valueChanges.subscribe((selectedCode) => {
        const phoneControl = this.companyForm.get("phoneNumber");
        if (!phoneControl) return;

        const phoneValue = phoneControl.value || "";

        // Check if phone number already starts with the country code
        if (!phoneValue.startsWith(selectedCode)) {
          phoneControl.setValue(`${selectedCode}`);
        }
      });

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

    this.filteredIndustryTypes = this.industryInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this.filterIndustryTypes(value || "")),
    );
  }

  private filterLegalTypes(value: string): string[] {
    const filterValue = value.toLowerCase();
    return this.legalTypes.filter((type) =>
      type.toLowerCase().includes(filterValue),
    );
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

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {
    let company = this.companyForm.getRawValue();
    company.regions = this.selectedRegions;
    company.phoneNumber = this.companyForm.value.phoneNumber.replace(
      /\s+/g,
      "",
    );
    this.updateCompany(company);
  }

  updateCompany(company: Company) {
    company.email = company?.email?.replace(/\s/g, "");
    this.isLoading = true;
    this.companyService.updateCompany(company).subscribe({
      next: () => {
        this.dialogRef.close(company);
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again.";
      },
    });
  }

  loadRegions() {
    this.isLoading = true;
    this.regionService.getAllRegions().subscribe({
      next: (regions) => {
        this.isLoading = false;
        this.regions = regions.data || [];
        this.filteredRegions = this.regionInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filter(value)),
        );

        this.selectedRegions = this.regions.filter((region: Region) =>
          this.data?.regions?.some(
            (dataRegion: Region) => dataRegion.id === region.id,
          ),
        );
        this.regionInputControl.setValue(this.selectedRegions);
      },
      error: () => {
        this.isLoading = false;
      },
    });
  }

  loadDocmanClients() {
    this.isDocmanLoading = true;
    this.docmanManager.getAllDocmanClients().subscribe({
      next: (clients) => {
        this.isDocmanLoading = false;
        this.docmanClients = clients || [];
        this.filteredDocmanClients = [...this.docmanClients];
        const selectedId = this.companyForm.get("docmanClientId")?.value;
        if (selectedId) {
          const selectedClient = this.docmanClients.find(
            (c) => c.id === selectedId,
          );
          if (selectedClient) {
            this.docmanSearchControl.setValue(selectedClient.username);
          }
        }
        this.docmanSearchControl.valueChanges.subscribe(
          (search: string | null) => {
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
          },
        );
      },
      error: (error) => {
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

  onDocmanFocus() {
    this.filteredDocmanClients = [...this.docmanClients];
  }

  loadDocmanCompany() {
    this.isDocmanLoading = true;
    let id = this.company?.id || null;
    this.docmanManager.getDocmanCompanyData(id).subscribe({
      next: (docmanCompany: DocmanCompany) => {
        if (this.company) {
          this.company.docmanClient = docmanCompany?.clients?.[0] || null;
          this.company.docmanCompanyId = docmanCompany?.id;
          this.companyForm.patchValue({
            docmanClientId: this.company.docmanClient?.id || "",
          });

          const selectedId = this.companyForm.get("docmanClientId")?.value;
          if (selectedId) {
            const selectedClient = this.docmanClients.find(
              (c) => c.id === selectedId,
            );
            if (selectedClient) {
              this.docmanSearchControl.setValue(selectedClient.username);
            }
          }
        }
        this.isDocmanLoading = false;
      },
      error: (error) => {
        console.error("Error fetching Docman company data:", error);
        this.isDocmanLoading = false;
      },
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

  closeAlert() {
    this.alertMessage = null;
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

  private filterIndustryTypes(value: string): string[] {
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
    this.industryOptionJustSelected = true;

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

  onIndustryInputBlur(): void {
    setTimeout(() => {
      if (this.industryOptionJustSelected) {
        this.industryOptionJustSelected = false;
        return;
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
    }, 150);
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
}
