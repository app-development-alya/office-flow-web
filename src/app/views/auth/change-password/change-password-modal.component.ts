import { Component, inject } from "@angular/core";
import { Router } from "@angular/router";
import { AuthService } from "../auth.service";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { CommonModule } from "@angular/common";
import {
  AbstractControlOptions,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from "@angular/forms";
import { MatInputModule } from "@angular/material/input";
import { MatCardModule } from "@angular/material/card";
import { MatButtonModule } from "@angular/material/button";
import { MatProgressSpinner } from "@angular/material/progress-spinner";
import {
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from "@angular/material/dialog";
import { MatProgressBarModule } from "@angular/material/progress-bar";

@Component({
  selector: "app-register",
  templateUrl: "./change-password-modal.component.html",
  styleUrls: ["./change-password-modal.component.scss"],
  standalone: true,
  imports: [
    CommonModule,
    MatInputModule,
    MatCardModule,
    MatButtonModule,
    MatProgressSpinner,
    NgbAlertModule,
    ReactiveFormsModule,
    MatProgressBarModule,
    MatDialogActions,
    MatDialogClose,
    MatDialogTitle,
    MatDialogContent,
  ],
})
export class ChangePasswordModalComponent {
  readonly dialogRef = inject(MatDialogRef<ChangePasswordModalComponent>);
  changePasswordForm: FormGroup;
  isLoading = false;
  alertMessage: string | null = null;
  alertType: string = "danger";

  constructor(private fb: FormBuilder, private authService: AuthService) {
    this.changePasswordForm = this.fb.group(
      {
        currentPassword: ["", [Validators.required, Validators.minLength(6)]],
        password: ["", [Validators.required, Validators.minLength(6)]],
        repeatPassword: ["", Validators.required],
      },
      {
        validators: this.passwordMatchValidator,
      } as AbstractControlOptions
    );
  }

  // Check for specific error types
  private passwordMatchValidator(
    formGroup: FormGroup
  ): ValidationErrors | null {
    const password = formGroup.get("password")?.value;
    const repeatPassword = formGroup.get("repeatPassword")?.value;

    return password && repeatPassword && password !== repeatPassword
      ? ({ passwordMismatch: true } as FormErrors)
      : null;
  }

  changePassword() {
    if (this.changePasswordForm.invalid) return;
    this.isLoading = true;
    const { currentPassword, repeatPassword } = this.changePasswordForm.value;

    this.authService.changePassword(currentPassword, repeatPassword).subscribe({
      next: () => {
        this.isLoading = false;
        this.alertType = "success";
        this.alertMessage = "Password has been changed successfully";
      },
      error: (error) => {
        this.isLoading = false;
        this.alertType = "danger";
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }
  onCancel() {
    this.dialogRef.close();
  }
}

export interface FormErrors {
  passwordMismatch?: boolean;
}
