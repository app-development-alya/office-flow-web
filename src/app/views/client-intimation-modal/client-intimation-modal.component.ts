import { Component, Inject, inject, Optional } from "@angular/core";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialogRef,
  MatDialogTitle,
  MatDialogContent,
  MatDialogActions,
} from "@angular/material/dialog";
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { ClientIntimationChecklist } from "../../model/client-intimation-checklist";
import { AccountingService } from "../vat-checklist-modal/accounting-service";
import { MatRadioModule } from "@angular/material/radio";

@Component({
  selector: "app-client-intimation-modal",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatProgressBarModule,
    MatCheckboxModule,
    MatDialogTitle,
    MatDialogContent,
    MatDialogActions,
    NgbAlertModule,
    MatRadioModule,
  ],
  templateUrl: "./client-intimation-modal.component.html",
  styleUrl: "./client-intimation-modal.component.scss",
})
export class ClientIntimationModalComponent {
  readonly dialogRef = inject(MatDialogRef<ClientIntimationModalComponent>);

  form: FormGroup;
  isLoading = false;
  alertMessage: string | null = null;
  alertType: "success" | "danger" = "danger";

  checklist: ClientIntimationChecklist | null = null;
  companyServiceId: string = "";

  constructor(
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private fb: FormBuilder,
    private accountingService: AccountingService,
  ) {
    this.checklist = data?.checklist || null;
    this.companyServiceId = data?.companyServiceId || "";

    this.form = this.fb.group({
      hasIntimatedClient: [
        this.checklist?.hasIntimatedClient ?? null,
        Validators.required,
      ],
      notes: [this.checklist?.notes ?? ""],
    });
  }

  // Update submit():
  submit() {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.alertMessage = null;

    const v = this.form.value;

    this.accountingService
      .submitClientIntimationChecklist({
        companyServiceId: this.companyServiceId,
        hasIntimatedClient: v.hasIntimatedClient === 1,
        notes: v.notes?.trim() || null,
      })
      .subscribe({
        next: () => {
          this.alertType = "success";
          this.alertMessage = "Client intimation checklist saved successfully!";
          setTimeout(
            () => this.dialogRef.close({ success: v.hasIntimatedClient === 1 }),
            1200,
          );
        },
        error: (error: any) => {
          this.alertType = "danger";
          this.alertMessage =
            error?.error?.message || "Failed to save checklist.";
          this.isLoading = false;
        },
        complete: () => (this.isLoading = false),
      });
  }

  onCancel() {
    this.dialogRef.close({ success: false });
  }

  allConfirmed(): boolean {
    const v = this.form.value;
    return v.hasIntimatedClient;
  }
}
