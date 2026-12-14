import { Component, OnInit } from "@angular/core";
import {
  ContainerComponent,
  RowComponent,
  ColComponent,
} from "@coreui/angular";
import { AuthService } from "../../auth/auth.service";
import { toUser, User } from "../../../model/user";
import { Router } from "@angular/router";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { CommonModule } from "@angular/common";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { EventBusService } from "../../../../app/common/event-bus-service";

@Component({
  selector: "app-page500",
  templateUrl: "./page500.component.html",
  styleUrls: ["./page500.component.scss"],
  standalone: true,
  imports: [
    ContainerComponent,
    RowComponent,
    ColComponent,
    NgbAlertModule,
    CommonModule,
    MatProgressBarModule,
  ],
})
export class Page500Component implements OnInit {
  isLoading = false;
  alertMessage: string | null = null;
  userId: string | null = null;
  currentUser?: User | null = null;

  constructor(
    private authService: AuthService,
    private router: Router,
    private eventBus: EventBusService,
  ) {}
  ngOnInit(): void {
    this.currentUser = this.authService.getUser();
    const userRole = this.authService.getUser()?.role?.toLowerCase();
    if (userRole === "user" || userRole === "consultant") {
      this.isLoading = true;
      this.authService.getUserDetail(this.currentUser?.id).subscribe({
        next: (response) => {
          const user = toUser(response);
          if (this.currentUser && user.role !== "user") {
            this.currentUser.role = user?.role ?? "user";
            this.authService.clearUser();
            this.authService.saveUser(this.currentUser);
            this.navigateBasedOnRole(user.role?.toLowerCase());
            if (userRole !== user.role?.toLowerCase()) {
              this.eventBus.emit({
                type: "UPDATE_NAV_ITEMS",
              });
            }
          }
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
    }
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
        break;
    }
  }

  closeAlert() {
    this.alertMessage = null;
  }
}
