import { Component, OnInit } from "@angular/core";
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
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { FormErrors } from "../register/register.component";

@Component({
  selector: "app-reset-password",
  templateUrl: "./reset.password.component.html",
  styleUrls: ["./reset.password.component.scss"],
  imports: [
    CommonModule,
    MatInputModule,
    MatCardModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    NgbAlertModule,
    ReactiveFormsModule,
  ],
  providers: [AuthService],
  standalone: true,
})
export class ResetPasswordComponent implements OnInit {
  resetPasswordForm: FormGroup;
  isLoading = false;
  alertMessage: string | null = null;
  alertType: string = "danger";
  isOtpGenerated = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.resetPasswordForm = this.fb.group(
      {
        email: ["", [Validators.required, Validators.email]],
        otp: [""],
        password: ["", Validators.minLength(6)],
        repeatPassword: [""],
      },
      {
        validators: this.passwordMatchValidator, // Apply the custom validator here
      } as AbstractControlOptions
    );
  }

  private passwordMatchValidator(
    formGroup: FormGroup
  ): ValidationErrors | null {
    const password = formGroup.get("password")?.value;
    const repeatPassword = formGroup.get("repeatPassword")?.value;

    return password && repeatPassword && password !== repeatPassword
      ? { passwordMismatch: true }
      : null;
  }

  ngOnInit(): void {
    this.updateFormState();
  }

  private updateFormState() {
    if (this.isOtpGenerated) {
      this.resetPasswordForm.get("otp")?.setValidators(Validators.required);
      this.resetPasswordForm
        .get("password")
        ?.setValidators([Validators.required, Validators.minLength(6)]);
      this.resetPasswordForm
        .get("repeatPassword")
        ?.setValidators(Validators.required);
    } else {
      this.resetPasswordForm.get("otp")?.clearValidators();
      this.resetPasswordForm.get("password")?.clearValidators();
      this.resetPasswordForm.get("repeatPassword")?.clearValidators();
    }
    this.resetPasswordForm.get("otp")?.updateValueAndValidity();
    this.resetPasswordForm.get("password")?.updateValueAndValidity();
    this.resetPasswordForm.get("repeatPassword")?.updateValueAndValidity();
    this.resetPasswordForm.updateValueAndValidity(); // Ensure the custom validator runs
  }

  private forgotPassword() {
    if (this.resetPasswordForm.invalid) return;
    this.isLoading = true;
    const { email } = this.resetPasswordForm.value;

    this.authService.forgotPassword(email).subscribe({
      next: () => {
        this.alertType = "success";
        this.alertMessage = "OTP has been sent to your email";
        this.isLoading = false;
        this.isOtpGenerated = true;
        this.updateFormState();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertType = "danger";
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  private resetPassword() {
    if (this.resetPasswordForm.invalid) return;
    this.isLoading = true;
    const { email, otp, password } = this.resetPasswordForm.value;

    this.authService.resetPassword(email, password, otp).subscribe({
      next: () => {
        this.isLoading = false;
        this.alertType = "success";
        this.alertMessage =
          "Password has been reset. Please navigate to Sign In page to login";
        // this.onSignIn();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertType = "danger";
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  onSignIn() {
    this.router.navigate(["login"], {
      state: { fromResetPassword: this.isOtpGenerated },
    });
  }

  submit() {
    if (this.isOtpGenerated) {
      this.resetPassword();
    } else {
      this.forgotPassword();
    }
  }
}
