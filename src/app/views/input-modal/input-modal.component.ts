import { Component, Inject } from "@angular/core";
import { ConfirmDialogComponent } from "../confirm-dialog/confirm-dialog.component";
import { MAT_DIALOG_DATA, MatDialogRef } from "@angular/material/dialog";
import { FormControl, Validators, ReactiveFormsModule } from "@angular/forms";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatButtonModule } from "@angular/material/button";

@Component({
  selector: "app-input-modal",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
  ],
  templateUrl: "./input-modal.component.html",
  styleUrl: "./input-modal.component.scss",
})
export class InputModalComponent {
  confirmButtonTitle = "Confirm";
  cancelButtonTitle = "Cancel";
  inputControl = new FormControl("", [Validators.required]);

  constructor(
    public dialogRef: MatDialogRef<ConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA)
    public data: {
      title: string;
      placeholder?: string;
      cancelButtonTitle?: string;
      submitButtonTitle?: string;
    }
  ) {
    if (data.submitButtonTitle)
      this.confirmButtonTitle = data.submitButtonTitle;
    if (data.cancelButtonTitle) this.cancelButtonTitle = data.cancelButtonTitle;
  }

  onConfirm(): void {
    if (this.inputControl.valid) {
      this.dialogRef.close(this.inputControl.value);
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }
}
