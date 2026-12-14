import { CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component } from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { Router } from "@angular/router";
import { UserNotification } from "../../model/notification";
import { AuthService } from "../auth/auth.service";
import { UserNotificationService } from "./user-notification-service";
import { User } from "../../model/user";
import { MatTableModule } from "@angular/material/table";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import {
  trigger,
  state,
  style,
  animate,
  transition,
} from "@angular/animations";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatInputModule } from "@angular/material/input";
import { timeAgo } from "../../common/date.format";
import { EventBusService } from "../../../app/common/event-bus-service";

@Component({
  selector: "app-notifications",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTableModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatInputModule,
    MatPaginatorModule,
  ],
  templateUrl: "./notifications.component.html",
  styleUrl: "./notifications.component.scss",
  animations: [
    trigger("expandCollapse", [
      state(
        "collapsed",
        style({
          maxHeight: "28px",
          height: "28px",
          opacity: 1,
          overflow: "hidden",
        }),
      ),
      state(
        "expanded",
        style({
          height: "*",
          maxHeight: "500px",
          opacity: 1,
        }),
      ),
      transition("collapsed <=> expanded", [animate("300ms ease-in-out")]),
    ]),
  ],
})
export class NotificationsComponent {
  displayedColumns: string[] = ["message"];
  isLoading = false;
  user?: User | null = null;
  dataSource: UserNotification[] = [];
  expandedRowId: number | null | undefined = null;
  totalPages = 0;
  page = 1;
  pageSize = 10;
  pageIndex = 0;
  totalCount = 0;
  constructor(
    private authService: AuthService,
    private router: Router,
    private notificationService: UserNotificationService,
    private eventBus: EventBusService,
  ) {
    this.user = authService.getUser();
    this.loadNotifications();
  }

  loadNotifications() {
    this.isLoading = true;
    if (this.user) {
      this.notificationService
        .getAllUserNotifications(this.user?.id ?? "", this.page, this.pageSize)
        .subscribe({
          next: (notifications) => {
            this.isLoading = false;
            this.dataSource = notifications.notifications || [];
            this.totalCount = notifications.totalCount || 0;
          },
          error: (error) => {
            this.isLoading = false;
          },
        });
    }
  }

  updateNotificationStatus(notificationToUpdate: UserNotification) {
    if (
      (notificationToUpdate.type === "DIRECTMESSAGE" &&
        notificationToUpdate.userId === this.user?.id) ||
      notificationToUpdate.type !== "DIRECTMESSAGE"
    ) {
      this.expandedRowId =
        this.expandedRowId === notificationToUpdate.id
          ? null
          : notificationToUpdate.id;
      if (notificationToUpdate.readStatus == 1) {
        return;
      }
      this.isLoading = true;
      let notificationId = notificationToUpdate.id || -1;
      notificationToUpdate.readStatus = 1;
      this.notificationService
        .updateNotificationStatus([notificationId], 1)
        .subscribe({
          next: (notifications) => {
            this.isLoading = false;
            this.dataSource = this.dataSource.map((notification) =>
              notification.id === notificationToUpdate.id
                ? notificationToUpdate
                : notification,
            );
            this.sendNotificationCountEvent();
          },
          error: (error) => {
            this.isLoading = false;
          },
        });
    } else {
    }
  }

  isExpanded(notification: UserNotification) {
    return this.expandedRowId === notification.id ? "expanded" : "collapsed";
  }

  onPageChange(event?: PageEvent) {
    if (event) {
      if (this.pageSize !== event.pageSize) {
        this.pageSize = event.pageSize;
        this.page = 1;
        this.pageIndex = 0;
      } else {
        this.page = (event.pageIndex || 0) + 1;
        this.pageIndex = event.pageIndex || 0;
      }
      this.loadNotifications();
    }
  }

  getTimeAgo(createdAt?: string): string {
    return timeAgo(createdAt!);
  }

  sendNotificationCountEvent(): void {
    this.eventBus.emit({
      type: "UPDATE_NOTIFICATION_COUNT",
    });
  }

  getNotificationTitle(notification: UserNotification): string {
    switch (notification.type) {
      case "DIRECTMESSAGE":
        if (notification.userId !== this.user?.id) {
          return "Message to " + notification.assignee;
        } else {
          return "Message from " + notification.assigner;
        }

      default:
        if (notification.title) {
          return notification.title;
        }
    }
    return notification.type ?? "";
  }
}
