import { Component, inject, Inject, Optional } from "@angular/core";
import {
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from "@angular/material/dialog";
import { MatInputModule } from "@angular/material/input";
import { MatButtonModule } from "@angular/material/button";
import { MAT_DIALOG_DATA } from "@angular/material/dialog";
import { FormBuilder, FormGroup, Validators } from "@angular/forms";

import { ReactiveFormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { CompanyService } from "../../../../model/company-service";
import { ServiceComment } from "../../../../model/service-comment";
import { MatDividerModule } from "@angular/material/divider";
import { CompanyManager } from "../../company.manager";
import { AuthService } from "../../../../views/auth/auth.service";
import { toUser } from "../../../../model/user";
import { timeAgo } from "../../../../common/date.format";
import { MatIconModule } from "@angular/material/icon";
import { EventBusService } from "src/app/common/event-bus-service";

@Component({
  selector: "app-company-modal",
  standalone: true,
  imports: [
    MatButtonModule,
    MatDialogTitle,
    MatDialogContent,
    MatInputModule,
    ReactiveFormsModule,
    CommonModule,
    MatDividerModule,
    MatIconModule,
  ],
  templateUrl: "./service-comments-modal.component.html",
  styleUrl: "./service-comments-modal.component.scss",
})
export class ServiceCommentsModalComponent {
  readonly dialogRef = inject(MatDialogRef<ServiceCommentsModalComponent>);
  companyService?: CompanyService;
  comments: ServiceComment[] = [];
  commentForm: FormGroup;
  isLoading = false;
  alertMessage?: string | null = null;
  currentUserId?: string | null = null;
  role: string | null = null;

  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private companyManager: CompanyManager,
    private authService: AuthService,
    private eventBus: EventBusService
  ) {
    this.companyService = data.companyService;
    this.comments = data.comments;
    this.commentForm = this.fb.group({
      comment: ["", Validators.required],
    });
    this.role = this.authService.getUser()?.role?.toLowerCase() || "";

    if (this.authService.getUser() != undefined || null) {
      this.getUserDetail();
    } else {
      this.currentUserId = this.authService.getUser()?.id;
    }
  }

  onCancel() {
    this.dialogRef.close();
  }

  closeDialog() {
    this.dialogRef.close(this.comments);
  }

  addComment() {
    this.isLoading = true;
    let comment = this.commentForm.get("comment")?.value;
    this.companyManager
      .addComment(
        this.companyService?.id,
        this.authService.getUser()?.id,
        comment
      )
      .subscribe({
        next: (comment) => {
          comment.firstName = this.authService.getUser()?.firstName;
          comment.lastName = this.authService.getUser()?.lastName;
          this.comments = [...this.comments, comment];
          this.commentForm.reset();
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  getUserDetail() {
    this.authService.getUserDetail().subscribe({
      next: (response) => {
        const currentUser = this.authService.getUser();
        if (currentUser) {
          const user = toUser(response);
          currentUser.role = user.role;
          currentUser.employeeId = user.employeeId ?? "-1";
          this.authService.clearUser();
          this.authService.saveUser(currentUser);
          this.currentUserId = this.authService.getUser()?.id;
          if (this.role !== user.role?.toLowerCase()) {
            this.eventBus.emit({
              type: "UPDATE_NAV_ITEMS",
            });
          }
        }
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  getTimeAgo(createdAt?: string): string {
    return timeAgo(createdAt!);
  }
}
