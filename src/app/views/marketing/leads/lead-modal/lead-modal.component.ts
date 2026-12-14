import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { CommonModule } from "@angular/common";
import { Component, inject, Inject, Optional } from "@angular/core";
import {
  FormGroup,
  FormControl,
  FormBuilder,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import {
  MatDialogRef,
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogContent,
  MatDialogTitle,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { Observable, startWith, map } from "rxjs";
import { validateEmails } from "../../../../../app/common/email.format";
import { Company } from "../../../../../app/model/company";
import {
  COUNTRIES,
  Country,
  findCountryByPhoneNumber,
} from "../../../../../app/model/country";
import { Lead } from "../../../../../app/model/lead";
import { CompanyModalComponent } from "../../../../../app/views/companies/company-modal/company-modal.component";
import { LeadManager } from "../leads.manager";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";

@Component({
  selector: "app-lead-modal",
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
  ],
  templateUrl: "./lead-modal.component.html",
  styleUrl: "./lead-modal.component.scss",
})
export class LeadModalComponent {
  readonly dialogRef = inject(MatDialogRef<CompanyModalComponent>);
  company?: Company;
  leadForm: FormGroup;

  isLoading = false;
  alertMessage: string | null = null;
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
  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: Lead,
    private leadService: LeadManager,
  ) {
    this.company = data;
    let country = findCountryByPhoneNumber(this.company.phoneNumber ?? "");

    this.leadForm = this.fb.group({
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
      source: [this.company.source ?? null, Validators.required],
      referredBy: [this.company.referredBy ?? null],
      registrationAuthority: [this.company.registrationAuthority ?? null],
      nationality: [this.company.contactPersonNationality ?? null],
    });
  }

  ngOnInit() {
    this.leadForm.get("countryCode")?.valueChanges.subscribe((selectedCode) => {
      const phoneControl = this.leadForm.get("phoneNumber");
      if (!phoneControl) return;

      const phoneValue = phoneControl.value || "";

      // Check if phone number already starts with the country code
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

    if (this.company?.source === "Referral") {
      this.leadForm.get("referredBy")?.setValidators([Validators.required]);
      this.leadForm.get("referredBy")?.updateValueAndValidity();
    }

    this.filteredNationalities = this.leadForm
      .get("nationality")!
      .valueChanges.pipe(
        startWith(""),
        map((value) => this._filterNationalities(value)),
      );

    this.filteredAuthorities = this.leadForm
      .get("registrationAuthority")!
      .valueChanges.pipe(
        startWith(""),
        map((value) => this.filterAuthorities(value || "")),
      );
  }

  private filterAuthorities(value: string): string[] {
    const filterValue = value.toLowerCase();

    return this.authorities.filter((authority) =>
      authority.toLowerCase().includes(filterValue),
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

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {
    let lead = this.leadForm.value;
    lead.phoneNumber = this.leadForm.value.phoneNumber.replace(/\s+/g, "");
    lead.registrationAuthority =
      this.leadForm.get("registrationAuthority")?.value ?? null;
    lead.contactPersonNationality =
      this.leadForm.get("nationality")?.value ?? null;

    this.updateLead(lead);
  }

  updateLead(lead: Lead) {
    lead.email = lead?.email?.replace(/\s/g, "");
    this.isLoading = true;
    this.leadService.updateLead(lead).subscribe({
      next: () => {
        this.isLoading = false;
        this.dialogRef.close(lead);
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again.";
      },
    });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  get isReferral(): boolean {
    return this.leadForm.get("source")?.value === "Referral";
  }
}
