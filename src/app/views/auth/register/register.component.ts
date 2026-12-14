import { Component } from "@angular/core";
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
import { toUser } from "../../../model/user";
import { v4 as uuidv4 } from "uuid";
import { MatSelectModule } from "@angular/material/select";
import { Country, COUNTRIES } from "../../../../app/model/country";

@Component({
  selector: "app-register",
  templateUrl: "./register.component.html",
  styleUrls: ["./register.component.scss"],
  standalone: true,
  imports: [
    CommonModule,
    MatInputModule,
    MatCardModule,
    MatButtonModule,
    MatProgressSpinner,
    NgbAlertModule,
    ReactiveFormsModule,
    MatSelectModule,
  ],
})
export class RegisterComponent {
  registerForm: FormGroup;
  isLoading = false;
  alertMessage: string | null = null;
  alertType: string = "danger";
  isOTPGenerated = false;
  firstName?: string | null = null;
  lastName?: string | null = null;
  email?: string | null = null;
  phoneNumber?: string | null = null;
  password?: string | null = null;
  countries: Country[] = COUNTRIES;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
  ) {
    this.registerForm = this.fb.group(
      {
        firstName: ["", Validators.required],
        lastName: [""],
        email: ["", [Validators.required, Validators.email]],
        countryCode: ["+971", Validators.required],
        phoneNumber: ["+971"],
        password: ["", [Validators.required, Validators.minLength(6)]],
        repeatPassword: ["", Validators.required],
      },
      {
        validators: this.passwordMatchValidator,
      } as AbstractControlOptions,
    );
  }

  ngOnInit() {
    this.registerForm
      .get("countryCode")
      ?.valueChanges.subscribe((selectedCode) => {
        const phoneControl = this.registerForm.get("phoneNumber");
        if (!phoneControl) return;

        const phoneValue = phoneControl.value || "";

        if (!phoneValue.startsWith(selectedCode)) {
          phoneControl.setValue(`${selectedCode}`);
        }
      });
  }

  // Check for specific error types
  private passwordMatchValidator(
    formGroup: FormGroup,
  ): ValidationErrors | null {
    const password = formGroup.get("password")?.value;
    const repeatPassword = formGroup.get("repeatPassword")?.value;

    return password && repeatPassword && password !== repeatPassword
      ? ({ passwordMismatch: true } as FormErrors)
      : null;
  }

  register() {
    if (this.registerForm.invalid) return;

    this.isLoading = true;
    this.alertMessage = null;

    const { otp } = this.registerForm.value;

    this.authService
      .register(
        this.email,
        this.password,
        this.firstName,
        this.lastName,
        this.phoneNumber,
        otp,
      )
      .subscribe({
        next: (response) => {
          let user = toUser(response);
          this.authService.clearUser();
          user.currentDeviceId = uuidv4();
          this.authService.saveUser(user);
          this.navigateBasedOnRole(user.role?.toLowerCase());
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
          this.alertType = "danger";
        },
        complete: () => (this.isLoading = false),
      });
  }

  verifyEmail() {
    if (this.registerForm.invalid) return;

    this.isLoading = true;
    this.alertMessage = null;

    const { email, password, firstName, lastName, phoneNumber } =
      this.registerForm.value;

    this.email = email;
    this.password = password;
    this.firstName = firstName;
    this.lastName = lastName;

    this.phoneNumber = phoneNumber.replace(/\s+/g, "");

    this.authService.verifyEmail(email).subscribe({
      next: (response) => {
        this.alertMessage =
          "An OTP has been sent to your email for verfication";
        this.alertType = "success";
        this.isLoading = false;
        this.isOTPGenerated = true;
        this.registerForm = this.fb.group({
          otp: ["", [Validators.required, Validators.minLength(6)]],
        });
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
        this.alertType = "danger";
      },
      complete: () => (this.isLoading = false),
    });
  }

  private navigateBasedOnRole(role: string | undefined) {
    switch (role) {
      case "superadmin":
      case "admin":
      case "employee":
      case "proadmin":
      case "accountingadmin":
      case "restrictedadmin":
      case "restrictedemployee":
      case "reviewadmin":
        this.router.navigateByUrl("home");
        break;
      case "hr&marketingadmin":
      case "marketingadmin":
        this.router.navigateByUrl("marketing/home");
        break;
      default:
        this.router.navigateByUrl("page500");
        break;
    }
  }

  navigateToLogin() {
    this.router.navigate(["login"]); // Adjust the path as needed
  }
}

export interface FormErrors {
  passwordMismatch?: boolean;
}
