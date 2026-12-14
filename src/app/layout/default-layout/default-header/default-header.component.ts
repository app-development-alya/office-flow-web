import {
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Input,
  ViewChild,
} from "@angular/core";
import {
  AvatarComponent,
  ColorModeService,
  ContainerComponent,
  DropdownComponent,
  DropdownHeaderDirective,
  DropdownItemDirective,
  DropdownMenuDirective,
  DropdownToggleDirective,
  HeaderComponent,
  HeaderNavComponent,
  HeaderTogglerDirective,
  SidebarToggleDirective,
  TextColorDirective,
  ThemeDirective,
} from "@coreui/angular";
import { CommonModule, NgStyle, NgTemplateOutlet } from "@angular/common";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { IconDirective } from "@coreui/icons-angular";
import { AuthService } from "../../../views/auth/auth.service";
import { toUser, User } from "../../../model/user";
import { MatDialog } from "@angular/material/dialog";
import { ChangePasswordModalComponent } from "../../../views/auth/change-password/change-password-modal.component";
import { MatIcon } from "@angular/material/icon";
import { ConfirmDialogComponent } from "../../../views/confirm-dialog/confirm-dialog.component";
import { MatBadgeModule } from "@angular/material/badge";
import { MatButtonModule } from "@angular/material/button";
import { UserNotificationService } from "../../../views/notifications/user-notification-service";
import { UserNotification } from "../../../model/notification";
import { timeAgo } from "../../../common/date.format";
import { CustomReuseStrategy } from "../../../common/route-reuse-strategy";
import { SearchComponent } from "./search/search.component";
import { EventBusService } from "../../../../app/common/event-bus-service";
import { delay, filter, map, Subscription, tap } from "rxjs";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { HttpEventType } from "@angular/common/http";
import { NgZone } from "@angular/core";
import { BirthdayWishComponent } from "../../../../app/views/birthday-wish/birthday-wish.component";
import { MessageComponent } from "../../../../app/views/message/message.component";
import { MessageService } from "../../../../app/views/message/message-service";
import { Employee } from "../../../model/employe";
import { EmployeeService } from "../../../views/employees/employee.service";
import { SipService } from "src/app/common/services/sip-service";

@Component({
  selector: "app-default-header",
  templateUrl: "./default-header.component.html",
  standalone: true,
  imports: [
    ContainerComponent,
    HeaderTogglerDirective,
    SidebarToggleDirective,
    IconDirective,
    HeaderNavComponent,
    NgTemplateOutlet,
    ThemeDirective,
    DropdownComponent,
    DropdownToggleDirective,
    TextColorDirective,
    AvatarComponent,
    DropdownMenuDirective,
    DropdownHeaderDirective,
    DropdownItemDirective,
    NgStyle,
    MatIcon,
    MatBadgeModule,
    MatButtonModule,
    CommonModule,
    SearchComponent,
    RouterLink,
    BirthdayWishComponent,
  ],
})
export class DefaultHeaderComponent extends HeaderComponent {
  @ViewChild("fileInput") fileInput!: ElementRef<HTMLInputElement>;
  user?: User | null = null;
  dialog = inject(MatDialog);
  public notificationDropdownOpen = false;
  isLoading = false;
  dataSource: UserNotification[] = [];
  newNotificationsCount = 0;
  newMessageCount = 0;
  private subscription: Subscription;

  readonly activatedRoute: ActivatedRoute = inject(ActivatedRoute);
  readonly colorModeService = inject(ColorModeService);
  readonly colorMode = this.colorModeService.colorMode;
  readonly destroyRef: DestroyRef = inject(DestroyRef);
  isUploading = false;

  readonly colorModes = [
    { name: "light", text: "Light", icon: "cilSun" },
    { name: "dark", text: "Dark", icon: "cilMoon" },
    { name: "auto", text: "Auto", icon: "cilContrast" },
  ];

  readonly icons = computed(() => {
    const currentMode = this.colorMode();
    return (
      this.colorModes.find((mode) => mode.name === currentMode)?.icon ??
      "cilSun"
    );
  });

  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;
  currentStatus: "available" | "occupied" = "available"; // Default
  lastStatusChange = new Date();
  private sip = inject(SipService); // new
  constructor(
    private authService: AuthService,
    private router: Router,
    private notificationService: UserNotificationService,
    private routerStratergy: CustomReuseStrategy,
    private eventBus: EventBusService,
    private ngZone: NgZone,
    private messageService: MessageService,
    private employeeService: EmployeeService,
  ) {
    super();
    this.colorModeService.localStorageItemName.set(
      "coreui-free-angular-admin-template-theme-default",
    );
    this.colorModeService.eventName.set("ColorSchemeChange");
    this.user = authService.getUser();
    this.loadNotifications();
    this.getMessageCount();
    this.subscription = this.eventBus.on(
      "UPDATE_NOTIFICATION_COUNT",
      (payload) => {
        this.loadNotifications();
      },
    );

    this.subscription = this.eventBus.on("UPDATE_MESSAGE_COUNT", (payload) => {
      this.getMessageCount();
    });

    this.activatedRoute.queryParams
      .pipe(
        delay(1),
        map((params) => <string>params["theme"]?.match(/^[A-Za-z0-9\s]+/)?.[0]),
        filter((theme) => ["dark", "light", "auto"].includes(theme)),
        tap((theme) => {
          this.colorMode.set(theme);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe();

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = window.innerWidth - 200;
    });
  }

  ngOnInit(): void {
    this.subscription = this.eventBus.on(
      "UPDATE_NOTIFICATION_COUNT",
      (payload) => {
        this.loadNotifications();
      },
    );

    this.subscription = this.eventBus.on("UPDATE_MESSAGE_COUNT", (payload) => {
      this.getMessageCount();
    });

    this.getUserDetail();
    this.loadCurrentStatus();
  }

  logout() {
    this.openConfirmDialog();
  }

  openConfirmDialog(): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Logout",
        message: `Are you sure you want to logout?`,
        cancelButtonTitle: "Cancel",
        submitButtonTitle: "Logout",
      },
    });
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.routerStratergy.clearAllRouteCache();
        this.authService.logOut();
        this.sip.stop();
      }
    });
  }

  changePassword() {
    const dialogConfig: any = {
      maxWidth: "600px",
      width: "600px",
    };

    const dialogRef = this.dialog.open(
      ChangePasswordModalComponent,
      dialogConfig,
    );
  }

  @Input() sidebarId: string = "sidebar1";

  onNotificationClick() {
    this.notificationDropdownOpen = !this.notificationDropdownOpen;
  }

  onMessageClick() {}

  navigateToNotifications() {
    const url = `notifications`;
    this.router.navigate([url]);
  }

  loadNotifications() {
    this.isLoading = true;
    if (this.user) {
      this.notificationService
        .getTopNotifications(this.user?.id ?? "")
        .subscribe({
          next: (notifications) => {
            this.isLoading = false;
            this.dataSource = notifications.notifications ?? [];
            this.newNotificationsCount = notifications.unreadCount ?? 0;
          },
          error: (error) => {
            this.isLoading = false;
          },
        });
    }
  }

  getTimeAgo(createdAt?: string): string {
    return timeAgo(createdAt!);
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  async openSendMessagePanel() {
    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      height: `${this.maxHeight}px`,
    };

    let dialogRef = this.dialog.open(MessageComponent, dialogConfig);
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        // this.loadNotifications();
      }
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

  pickProfileImage(event: Event) {
    event.stopPropagation();
    this.fileInput.nativeElement.click();
  }

  async onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;

    const file = input.files[0];

    if (file.size > 5 * 1024 * 1024) {
      alert("Image must be less than 5MB");
      return;
    }

    this.isUploading = true; // ✅ immediately show loader

    const img = new Image();
    const reader = new FileReader();

    reader.onload = (e: any) => {
      img.src = e.target.result;

      img.onload = () => {
        const size = Math.min(img.width, img.height);
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const sx = (img.width - size) / 2;
        const sy = (img.height - size) / 2;
        ctx.drawImage(img, sx, sy, size, size, 0, 0, size, size);

        canvas.toBlob(
          (blob) => {
            if (!blob) return;
            // const croppedFile = new File([blob], file.name, { type: file.type });
            const compressedFile = new File([blob], file.name, {
              type: "image/jpeg",
            });
            // Use NgZone to ensure change detection triggers
            this.ngZone.run(() => {
              this.uploadCroppedImage(compressedFile);
            });
          },
          "image/jpeg",
          0.5,
        );
      };
    };

    reader.readAsDataURL(file);
    input.value = "";
  }

  uploadCroppedImage(file: File) {
    this.isUploading = true;
    this.authService.uploadProfileImage(file).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.Response) {
          const body = event.body;
          if (this.user) {
            this.user.imageUrl = body?.publicUrl;
          }
          this.isUploading = false;
        }
      },
      error: (err) => {
        console.error("Upload failed:", err);
        alert("Failed to upload profile image");
        this.isUploading = false;
      },
      complete: () => {},
    });
  }

  getUserDetail() {
    this.authService.getUserDetail().subscribe({
      next: (response) => {
        const currentUser = this.authService.getUser();
        if (currentUser && this.user) {
          const user = toUser(response);
          this.user.imageUrl = user.imageUrl;
          currentUser.role = user.role;
          currentUser.imageUrl = user.imageUrl;
          this.authService.saveUser(currentUser);
        }
      },
    });
  }

  getUserInitials(): string {
    if (!this.user) return "";
    const first = this.user.firstName?.[0] ?? "";
    const last = this.user.lastName?.[0] ?? "";
    return (first + last).toUpperCase();
  }

  getMessageCount() {
    this.isLoading = true;
    if (this.user) {
      this.messageService.getUnReadCount().subscribe({
        next: (count) => {
          this.newMessageCount = count ?? 0;
        },
        error: (error) => {
          this.isLoading = false;
        },
      });
    }
  }

  private loadCurrentStatus(): void {
    this.employeeService.getCurrentEmployeeStatuses().subscribe({
      next: (response) => {
        this.currentStatus = response?.data?.status;
        this.lastStatusChange = response?.data?.lastStatusChange;
      },
      error: (err) => console.error("Failed to load current status", err),
    });
  }

  toggleStatus(event: any): void {
    const newStatus = event.target.checked ? "available" : "occupied";

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Status Change",
        message: `Are you sure you want to change your status?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.updateStatus(newStatus);
      } else {
        this.loadCurrentStatus();
      }
    });
  }

  updateStatus(newStatus: "available" | "occupied"): void {
    this.employeeService.updateEmployeeStatus(newStatus).subscribe({
      next: () => {
        this.currentStatus = newStatus;
        console.log(`Status changed to ${newStatus}`);
      },
      error: (err) => {
        console.error("Failed to update status", err);
        alert("Failed to update status. Please try again.");
      },
    });
  }

  getStatusLabel(): string {
    return this.currentStatus === "available" ? "Available" : "Occupied";
  }

  getStatusColor(): string {
    return this.currentStatus === "available" ? "#28a745" : "gray";
  }

  isAvailable(): boolean {
    return this.currentStatus === "available";
  }

  getAvatarStyle() {
    const baseStyle: any = {
      width: "50px",
      height: "50px",
    };

    if (this.isAvailable()) {
      baseStyle["border"] = "3px solid " + this.getStatusColor();
    }

    return baseStyle;
  }

  navigateToEmployeeDetails() {
    const url = `employees/detail/${this.user?.employeeId}`;
    this.router.navigate([url]).then(() => {
      window.location.reload();
    });
  }
}
