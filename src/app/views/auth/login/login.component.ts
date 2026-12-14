import { Component, inject, OnInit } from "@angular/core";
import { Router } from "@angular/router";
import { AuthService } from "../auth.service";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { CommonModule } from "@angular/common";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatInputModule } from "@angular/material/input";
import { MatCardModule } from "@angular/material/card";
import { MatButtonModule } from "@angular/material/button";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { toUser } from "../../../model/user";
import { v4 as uuidv4 } from "uuid";
import { SipService } from "src/app/common/services/sip-service";

@Component({
  selector: "app-login",
  templateUrl: "./login.component.html",
  styleUrls: ["./login.component.scss"],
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
export class LoginComponent implements OnInit {
  loginForm: FormGroup;
  isLoading = false;
  alertMessage: string | null = null;
  alertType: string = "danger";
  private sip = inject(SipService); // new
  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router,
  ) {
    const userRole = this.authService.getUser()?.role?.toLowerCase();
    if (userRole !== undefined && userRole !== null) {
      this.navigateBasedOnRole(userRole);
    }

    this.loginForm = this.fb.group({
      email: ["", Validators.required],
      password: ["", Validators.required],
    });
  }

  ngOnInit(): void {}

  submit() {
    if (this.loginForm.invalid) return;
    this.isLoading = true;
    this.alertMessage = null;
    const { email, password } = this.loginForm.value;

    this.authService.login(email, password).subscribe({
      next: (response) => {
        const user = toUser(response);
        this.authService.clearUser();
        user.currentDeviceId = uuidv4();
        this.authService.saveUser(user);
        this.sip.start();
        this.navigateBasedOnRole(user.role?.toLowerCase());
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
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

  onSignUp() {
    this.router.navigate(["register"]);
  }

  onResetPassword() {
    this.router.navigate(["reset-password"]);
  }
}
