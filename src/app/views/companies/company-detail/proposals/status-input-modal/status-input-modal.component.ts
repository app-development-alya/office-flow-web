import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { Component, Inject } from "@angular/core";
import {
  FormGroup,
  FormControl,
  Validators,
  FormBuilder,
  ReactiveFormsModule,
} from "@angular/forms";
import { MatDialogRef, MAT_DIALOG_DATA } from "@angular/material/dialog";
import { Observable } from "rxjs";
import { Region } from "../../../../../model/region";
import { ConfirmDialogComponent } from "../../../../confirm-dialog/confirm-dialog.component";
import { RegionService } from "../../../../regions/region.service";
import { Proposal } from "../../../../../model/proposal";
import { CommonModule } from "@angular/common";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";

@Component({
  selector: "app-status-input-modal",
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
  templateUrl: "./status-input-modal.component.html",
  styleUrl: "./status-input-modal.component.scss",
})
export class StatusInputModalComponent {
  inputForm: FormGroup;
  confirmButtonTitle = "Confirm";
  cancelButtonTitle = "Cancel";
  inputControl = new FormControl("", [Validators.required]);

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
    private fb: FormBuilder
  ) {
    if (data.submitButtonTitle)
      this.confirmButtonTitle = data.submitButtonTitle;
    if (data.cancelButtonTitle) this.cancelButtonTitle = data.cancelButtonTitle;
    this.proposal = data.proposal;
    this.inputForm = this.fb.group({
      status: [data.proposal.status || 0, [Validators.required]],
      remarks: [data.proposal.remarks],
    });
  }

  onConfirm(): void {
    this.proposal.status = this.inputForm.value.status;
    this.proposal.remarks = this.inputForm.value.remarks;
    this.dialogRef.close(this.proposal);
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  onStatusChange() {}
}
