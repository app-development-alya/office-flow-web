import { CommonModule } from "@angular/common";
import { Component, Inject, inject, Optional } from "@angular/core";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatDatepickerModule } from "@angular/material/datepicker";
import {
  MatDialogTitle,
  MatDialogContent,
  MatDialogModule,
  MatDialog,
  MatDialogRef,
  MAT_DIALOG_DATA,
} from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatIcon } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatTableModule } from "@angular/material/table";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import {
  ContactPerson,
  KYCCompliance,
} from "../../../../../model/kyccompliance";
import { Company } from "../../../../../model/company";
import { formatDate } from "../../../../company-services/list-services/list-services.component";
import { CompanyManager } from "../../../company.manager";

@Component({
  selector: "app-generate-kyc-compliance",
  standalone: true,
  imports: [
    MatInputModule,
    MatButtonModule,
    ReactiveFormsModule,
    MatProgressBarModule,
    CommonModule,
    MatIcon,
    MatTableModule,
    MatDatepickerModule,
    MatSlideToggleModule,
    MatExpansionModule,
    MatCardModule,
    NgbAlertModule,
    MatDialogModule,
    MatSelectModule,
  ],
  templateUrl: "./generate-kyc-compliance.component.html",
  styleUrl: "./generate-kyc-compliance.component.scss",
})
export class GenerateKycComplianceComponent {
  form!: FormGroup;
  initialData: any;
  readonly dialogRef = inject(MatDialogRef<GenerateKycComplianceComponent>);
  proposalForm!: FormGroup;
  dialog = inject(MatDialog);
  countries = ["UAE", "India", "USA", "UK", "Germany"]; // extend as needed
  isLoading = false;
  alertMessage: string | null = null;
  company?: Company;
  constructor(
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private companyService: CompanyManager,
  ) {
    this.company = data.company;
  }
  ngOnInit() {
    this.form = new FormBuilder().group({
      entityName: [this.company?.name || "", Validators.required],
      legalType: [this.company?.legalType || ""],
      tradingName: [this.company?.tradingName || ""],
      incorporationDate: [this.company?.incorporationDate || ""], // can be Date or string
      incorporationPlace: [this.company?.incorporationPlace || ""],
      registrationAuthority: [this.company?.registrationAuthority || ""],
      licenseNumber: [this.company?.licenseNumber || ""],
      registeredAddress: [this.company?.registeredAddress || ""],
      businessAddress: [
        this.company?.businessAddress || "",
        Validators.required,
      ],
      industryType: [this.company?.industryType || ""],
      natureOfBusiness: [this.company?.natureOfBusiness || ""],
      operatingCountries: [""],
      customerNationalities: [""],
      supplierNationalities: [""],
    });

    this.initialData = this.form.getRawValue();
  }

  onSubmit() {
    if (this.form.valid) {
      const data = this.form.value;

      const compliance = this.buildKYCComplianceFromForm(this.form.value);
      const current = this.form.value;

      const updatedCompany: Company = {
        ...this.company,
        ...current,
        name: current.entityName?.trim() || this.company!.name,
        phoneNumber:
          current.phoneNumber?.replace(/\s+/g, "") || this.company!.phoneNumber,
        email: current.email?.replace(/\s+/g, "") || this.company!.email,
      };
      const hasChanges = Object.keys(updatedCompany).some(
        (key) => (updatedCompany as any)[key] !== (this.company as any)[key],
      );

      if (hasChanges) {
        this.isLoading = true;
        this.companyService.updateCompany(updatedCompany).subscribe({
          next: () => {
            this.isLoading = false;
            this.dialogRef.close(compliance);
          },
          error: (error) => {
            this.isLoading = false;
            this.alertMessage =
              error.message || "Update failed, please try again.";
          },
        });
      } else {
        this.dialogRef.close(compliance);
      }
    } else {
      this.form.markAllAsTouched();
    }
  }

  onCancel() {
    this.dialogRef.close();
  }

  closeAlert() {
    this.alertMessage = null;
  }
  hasChanges(): boolean {
    const current = this.form.getRawValue();
    return JSON.stringify(current) !== JSON.stringify(this.initialData);
  }

  buildKYCComplianceFromForm(formValue: any): KYCCompliance {
    return {
      entityName: formValue.entityName ?? "",
      legalType: formValue.legalType ?? "",
      tradingName: formValue.tradingName ?? "",
      incorporationDate: formatDate(formValue.incorporationDate ?? ""),
      incorporationPlace: formValue.incorporationPlace ?? "",
      registrationAuthority: formValue.registrationAuthority ?? "",
      licenseNumber: formValue.licenseNumber ?? "",
      registeredAddress: formValue.registeredAddress ?? "",
      businessAddress: formValue.businessAddress ?? "",
      industryType: formValue.industryType ?? "",
      natureOfBusiness: formValue.natureOfBusiness ?? "",
      operatingCountries: formValue.operatingCountries
        ? formValue.operatingCountries.split(",").map((c: string) => c.trim())
        : [],
      customerNationalities: formValue.customerNationalities
        ? formValue.customerNationalities
            .split(",")
            .map((c: string) => c.trim())
        : [],
      supplierNationalities: formValue.supplierNationalities
        ? formValue.supplierNationalities
            .split(",")
            .map((c: string) => c.trim())
        : [],
      transactionChannels: formValue.transactionChannels
        ? formValue.transactionChannels.split(",").map((c: string) => c.trim())
        : [],
      contactPerson: {
        name:
          formValue.contactPerson?.name ?? this.company?.contactPerson ?? "",
        email: formValue.contactPerson?.email ?? this.company?.email ?? "",
        phone:
          formValue.contactPerson?.phone ?? this.company?.phoneNumber ?? "",
        managerName: formValue.contactPerson?.managerName ?? "",
      },
      parentCompany: formValue.parentCompany ?? "",
      isSanctioned: formValue.isSanctioned ?? false,
      pepStatus: {
        shareholder: formValue.pepStatus?.shareholder ?? false,
        director: formValue.pepStatus?.director ?? false,
        owner: formValue.pepStatus?.owner ?? false,
        localSponsor: formValue.pepStatus?.localSponsor ?? false,
        keyManagement: formValue.pepStatus?.keyManagement ?? false,
        officer: formValue.pepStatus?.officer ?? false,
        agent: formValue.pepStatus?.agent ?? false,
      },
      isInSanctionList: formValue.isInSanctionList ?? false,
      sanctionListDetails: formValue.sanctionListDetails ?? "",
      ubo: {
        fullName: formValue.ubo?.fullName ?? "",
        gender: formValue.ubo?.gender ?? "",
        nationality: formValue.ubo?.nationality ?? "",
        dob: formValue.ubo?.dob ?? "",
        countryOfBirth: formValue.ubo?.countryOfBirth ?? "",
        dualCitizenship: formValue.ubo?.dualCitizenship ?? "",
        residentialAddress: formValue.ubo?.residentialAddress ?? "",
        homeCountryAddress: formValue.ubo?.homeCountryAddress ?? "",
        uaeAddress: formValue.ubo?.uaeAddress ?? "",
        mobileNumber: formValue.ubo?.mobileNumber ?? "",
        email: formValue.ubo?.email ?? "",
        bankName: formValue.ubo?.bankName ?? "",
        bankBranchAddress: formValue.ubo?.bankBranchAddress ?? "",
        iban: formValue.ubo?.iban ?? "",
      },
    };
  }
}
