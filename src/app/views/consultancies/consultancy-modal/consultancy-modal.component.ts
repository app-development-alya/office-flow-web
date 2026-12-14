import { ENTER, COMMA } from "@angular/cdk/keycodes";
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
import {
  MatDialogRef,
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogContent,
  MatDialogTitle,
} from "@angular/material/dialog";
import { Observable, startWith, map } from "rxjs";
import { CompanyModalComponent } from "../../companies/company-modal/company-modal.component";
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { CompanyManager } from "../../companies/company.manager";
import { Consultancy } from "../../../model/consultancy";
import { validateEmails } from "../../../common/email.format";
import { Company } from "../../../model/company";
import {
  Country,
  COUNTRIES,
  findCountryByPhoneNumber,
} from "src/app/model/country";

@Component({
  selector: "app-consultancy-modal",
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
  ],
  templateUrl: "./consultancy-modal.component.html",
  styleUrl: "./consultancy-modal.component.scss",
})
export class ConsultancyModalComponent {
  readonly dialogRef = inject(MatDialogRef<CompanyModalComponent>);
  consultancy?: Consultancy;
  consultancyForm: FormGroup;

  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedCompanies: Company[] = [];
  get companyInputControl(): FormControl {
    return this.consultancyForm.get("companyInput") as FormControl;
  }
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();
  companies: Company[] = [];
  isLoading = false;
  alertMessage: string | null = null;
  countries: Country[] = COUNTRIES;

  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: Consultancy,
    private companyService: CompanyManager
  ) {
    this.consultancy = data;
    let country = findCountryByPhoneNumber(this.consultancy.phoneNumber ?? "");
    this.consultancyForm = this.fb.group({
      id: [this.consultancy.id],
      name: [this.consultancy.name, Validators.required],
      address: [this.consultancy.address, Validators.required],
      email: [
        this.consultancy.email,
        [Validators.required, validateEmails.bind(this)],
      ],
      countryCode: [country?.code, Validators.required],
      phoneNumber: [this.consultancy.phoneNumber, Validators.required],
      contactPerson: [this.consultancy.contactPerson, Validators.required],
      trnNumber: [this.consultancy.trnNumber],
      companyInput: [""],
    });

    this.loadCompanies();
  }

  ngOnInit() {
    this.consultancyForm
      .get("countryCode")
      ?.valueChanges.subscribe((selectedCode) => {
        const phoneControl = this.consultancyForm.get("phoneNumber");
        if (!phoneControl) return;

        const phoneValue = phoneControl.value || "";
        if (!phoneValue.startsWith(selectedCode)) {
          phoneControl.setValue(`${selectedCode}`);
        }
      });
  }

  loadCompanies() {
    this.companyService.getAllCompanies().subscribe({
      next: (companies) => {
        this.companies = companies.data || [];
        this.filteredCompanies = this.companyInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filter(value))
        );
        this.selectedCompanies = this.companies.filter((company: Company) =>
          this.data?.companies?.some(
            (dataCompany: Company) => dataCompany.id === company.id
          )
        );
        this.companyInputControl.setValue(this.selectedCompanies);
      },
      error: () => {
        this.isLoading = false;
      },
    });
  }

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {
    let consultancy = this.consultancyForm.value;
    consultancy.companies = this.selectedCompanies;
    this.dialogRef.close(consultancy);
  }

  private _filter(value: string | Company): Company[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "name" in value) {
      filterValue = (value as Company)?.name?.toLowerCase() ?? "";
    } else {
      filterValue = "";
    }

    return this.companies.filter((company) =>
      company.name?.toLowerCase().includes(filterValue)
    );
  }

  removeCompany(company: Company): void {
    const index = this.selectedCompanies.indexOf(company);

    if (index >= 0) {
      this.selectedCompanies.splice(index, 1);
    }
    this.companyInputControl.setValue(this.selectedCompanies);
    this.filteredCompanies = this.companyInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value))
    );
  }

  selectCompany(event: MatAutocompleteSelectedEvent): void {
    const selectedcompany = this.companies.find(
      (company) => company?.name?.trim() === event.option.viewValue.trim()
    );

    if (selectedcompany && !this.selectedCompanies.includes(selectedcompany)) {
      this.selectedCompanies.push(selectedcompany);
    }

    this.companyInputControl.setValue(selectedcompany);
    event.option.deselect();
    this.filteredCompanies = this.companyInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value))
    );
  }
}
