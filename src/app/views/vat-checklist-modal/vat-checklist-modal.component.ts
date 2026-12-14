import { Component, Inject, inject, Optional } from "@angular/core";
import {
  AbstractControl,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialogRef,
  MatDialogTitle,
  MatDialogContent,
  MatDialogActions,
  MatDialogClose,
} from "@angular/material/dialog";

import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatRadioModule } from "@angular/material/radio";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";

import { AccountingService } from "./accounting-service";
import { VatChecklist } from "../../model/vat-checklist";
import { EmailAutocompleteDirective } from "../employees/email-autocomplete-directive";
import { Company } from "../../model/company";

@Component({
  selector: "app-vat-checklist-modal",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressBarModule,
    MatRadioModule,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    NgbAlertModule,
    EmailAutocompleteDirective,
  ],
  templateUrl: "./vat-checklist-modal.component.html",
  styleUrl: "./vat-checklist-modal.component.scss",
})
export class VatChecklistModalComponent {
  readonly dialogRef = inject(MatDialogRef<VatChecklistModalComponent>);

  vatChecklistForm: FormGroup;
  isLoading = false;
  alertMessage: string | null = null;
  alertType: "success" | "danger" = "danger";

  vatChecklist: VatChecklist | null = null;
  companyServiceId: string = "";
  company?: Company;
  constructor(
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private fb: FormBuilder,
    private accountingService: AccountingService,
  ) {
    this.vatChecklist = data.checkList || null;
    this.company = data.company;
    if (data?.companyServiceId) {
      this.companyServiceId = data.companyServiceId;
    }

    this.vatChecklistForm = this.fb.group({
      hasRegisteredForVAT: [
        this.vatChecklist?.hasRegisteredForVAT ?? null,
        Validators.required,
      ],
      revenueLast12Months: [this.vatChecklist?.revenueLast12Months ?? null],
      notes: [this.vatChecklist?.notes ?? ""],
      email: [
        this.company?.email || "",
        [Validators.required, validateEmails.bind(this)],
      ],
      cc: [this.data.employeeEmail || "", validateEmails.bind(this)],
    });

    this.vatChecklistForm
      .get("revenueLast12Months")
      ?.valueChanges.subscribe(() => {
        this.updateEmailControls();
      });
  }

  onHasRegisteredChange(value: any) {
    const revenueControl = this.vatChecklistForm.get("revenueLast12Months");
    if (value === 0) {
      revenueControl?.setValue(null);
      revenueControl?.clearValidators();
    } else {
      revenueControl?.setValidators([Validators.required, Validators.min(0)]);
    }
    revenueControl?.updateValueAndValidity();
    this.updateEmailControls();
  }

  submitChecklist() {
    if (this.vatChecklistForm.invalid) {
      this.vatChecklistForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.alertMessage = null;

    const formValue = this.vatChecklistForm.value;
    let email = formValue?.email?.replace(/\s/g, "");
    let cc = formValue?.cc?.replace(/\s/g, "");
    const payload = {
      companyServiceId: this.companyServiceId,
      hasRegisteredForVAT: formValue.hasRegisteredForVAT === 1,
      revenueLast12Months:
        formValue.hasRegisteredForVAT === 1
          ? Number(formValue.revenueLast12Months)
          : null,
      notes: formValue.notes?.trim() || null,
      email: email,
      cc: cc,
    };

    this.accountingService.submitVatChecklist(payload).subscribe({
      next: (response) => {
        this.alertType = "success";
        this.alertMessage = "VAT Checklist saved successfully!";

        setTimeout(() => {
          this.dialogRef.close({
            success: true,
            requiresDeregistration: response.requiresDeregistration,
          });
        }, 1200);
      },
      error: (error: any) => {
        this.alertType = "danger";
        this.alertMessage =
          error?.error?.message || "Failed to save VAT checklist.";
      },
      complete: () => (this.isLoading = false),
    });
  }

  onCancel() {
    this.dialogRef.close();
  }

  shouldNotifyClient(): boolean {
    const revenueControl = this.vatChecklistForm.get("revenueLast12Months");
    let revenue = revenueControl ? Number(revenueControl.value) : 0;
    return (
      revenue < 187500 &&
      this.vatChecklistForm.get("hasRegisteredForVAT")?.value === 1
    );
  }

  updateEmailControls() {
    const hasRegistered = this.vatChecklistForm.get(
      "hasRegisteredForVAT",
    )?.value;
    const revenue = this.vatChecklistForm.get("revenueLast12Months")?.value;

    const emailControl = this.vatChecklistForm.get("email");
    const ccControl = this.vatChecklistForm.get("cc");

    if (hasRegistered === 1 && revenue < 187500) {
      console.log("inside hasRegistered");
      emailControl?.setValidators([Validators.required, validateEmails]);
      ccControl?.setValidators([validateEmails]);
    } else {
      console.log("inside no need to notify");
      emailControl?.clearValidators();
      ccControl?.clearValidators();
    }

    emailControl?.updateValueAndValidity();
    ccControl?.updateValueAndValidity();
  }
}

export function validateEmails(
  control: AbstractControl,
): ValidationErrors | null {
  if (!control.value) return null;

  const emailRegex =
    /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;

  const emailList = control.value
    .split(",")
    .map((email: string) => email.trim())
    .filter((email: string) => email);

  if (!emailList.every((email: string) => emailRegex.test(email))) {
    return { invalidEmails: true };
  }

  return null;
}
