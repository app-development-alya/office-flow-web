import { CommonModule } from "@angular/common";
import { Component, Inject } from "@angular/core";
import {
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  Validators,
  FormBuilder,
} from "@angular/forms";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import { MatDialogRef, MAT_DIALOG_DATA } from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { Proposal } from "../../../model/proposal";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";

@Component({
  selector: "app-client-status-modal",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    CommonModule,
  ],
  templateUrl: "./client-status-modal.component.html",
  styleUrl: "./client-status-modal.component.scss",
})
export class ClientStatusModalComponent {
  inputForm: FormGroup;
  confirmButtonTitle = "Confirm";
  cancelButtonTitle = "Cancel";
  inputControl = new FormControl("", [Validators.required]);
  showRemarks = false;
  proposal: Proposal;
  constructor(
    public dialogRef: MatDialogRef<ConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA)
    public data: {
      title: string;
      placeholder?: string;
      cancelButtonTitle?: string;
      submitButtonTitle?: string;
      proposal: Proposal;
    },
    private fb: FormBuilder,
  ) {
    if (data.submitButtonTitle)
      this.confirmButtonTitle = data.submitButtonTitle;
    if (data.cancelButtonTitle) this.cancelButtonTitle = data.cancelButtonTitle;
    this.proposal = data.proposal;
    this.inputForm = this.fb.group({
      clientStatus: [data.proposal.clientStatus || 0, [Validators.required]],
      clientRemarks: [data.proposal.clientRemarks || "", []],
    });

    this.updateRemarksVisibility(this.inputForm.get("clientStatus")?.value);
  }

  onConfirm(): void {
    this.proposal.clientStatus = this.inputForm.value.clientStatus;
    this.proposal.clientRemarks = this.inputForm.value.clientRemarks;
    this.dialogRef.close(this.proposal);
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  onStatusChange() {
    this.updateRemarksVisibility(this.inputForm.get("clientStatus")?.value);
  }

  private updateRemarksVisibility(status: number | null): void {
    this.showRemarks = status === 3; // 3 = Cancelled

    const remarksControl = this.inputForm.get("remarks");

    if (this.showRemarks) {
      remarksControl?.setValidators([Validators.required]);
    } else {
      remarksControl?.clearValidators();
    }

    remarksControl?.updateValueAndValidity();
  }
}
