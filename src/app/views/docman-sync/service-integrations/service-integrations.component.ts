import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject,
  signal,
  ChangeDetectionStrategy,
  ElementRef,
  ViewChild,
} from "@angular/core";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatTabsModule } from "@angular/material/tabs";
import { MatTableModule } from "@angular/material/table";
import { MatButtonModule } from "@angular/material/button";
import {
  MatAccordion,
  MatExpansionModule,
  MatExpansionPanel,
} from "@angular/material/expansion";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { FormBuilder, FormsModule, ReactiveFormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { ServiceCategory } from "../../../model/service-category";
import { Service } from "../../../model/service";
import { MatIcon } from "@angular/material/icon";
import { MatChipsModule } from "@angular/material/chips";
import { MatButtonToggleModule } from "@angular/material/button-toggle";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { ServiceManager } from "../../services/service.manager";
import { DocmanService } from "../docman.service";
import { Pagination } from "../../../model/company-service";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { AuthService } from "../../auth/auth.service";
import { toUser } from "../../../model/user";
import { EventBusService } from "../../../common/event-bus-service";
import {
  animate,
  state,
  style,
  transition,
  trigger,
} from "@angular/animations";
import { MatDialog } from "@angular/material/dialog";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { Subject, takeUntil } from "rxjs";

@Component({
  selector: "app-service-integrations",
  standalone: true,
  imports: [
    MatInputModule,
    MatTableModule,
    MatButtonModule,
    MatTabsModule,
    MatExpansionPanel,
    MatAccordion,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatFormFieldModule,
    MatSelectModule,
    CommonModule,
    MatIcon,
    MatChipsModule,
    MatButtonToggleModule,
    MatPaginatorModule,
    MatCheckboxModule,
    NgbAlertModule,
    MatProgressBarModule,
    ReactiveFormsModule,
    MatSlideToggleModule,
    MatExpansionModule,
    FormsModule,
  ],
  templateUrl: "./service-integrations.component.html",
  styleUrl: "./service-integrations.component.scss",
  animations: [
    trigger("detailExpand", [
      state("collapsed", style({ height: "0px", minHeight: "0" })),
      state("expanded", style({ height: "*" })),
      transition(
        "expanded <=> collapsed",
        animate("225ms cubic-bezier(0.4, 0.0, 0.2, 1)"),
      ),
    ]),
  ],
})
export class ServiceIntegrationsComponent {
  dataSource: Service[] = [];
  isLoading: boolean = false;

  alertMessage: string | null = null;

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 10,
  };
  role: string | null = null;
  pageIndex = 0;
  displayedColumns: string[] = ["name", "docmanCategories", "docmanStatus"];
  expandedElement: any | null = null;
  dialog = inject(MatDialog);
  isSyncing: boolean = false;
  searchTerm: string = "";
  searchTimeout: any;
  logs: string[] = [];
  syncComplete: boolean = false;
  addedLogs: any;
  private destroy$ = new Subject<void>();
  
  @ViewChild('logContainer') logContainer!: ElementRef;
  private syncTimer: any;
  constructor(
    private changeDetectionRef: ChangeDetectorRef,
    private docmanManager: DocmanService,
    private changeDetectorRef: ChangeDetectorRef,
    private authService: AuthService,
    private eventBus: EventBusService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    if (this.authService.getUser() != undefined) {
      this.getUserDetail();
    }
  }

  ngOnInit(): void {
    this.isLoading = false;
    this.addedLogs = new Set<string>();
    this.loadServices();
  }

  openConfirmDialog(event: Event): void {
    event.stopImmediatePropagation();
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Service Sync",
        message: `Syncing may take a few minutes. Once started, leaving this page won't stop the background process.`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isSyncing = true;
        this.logs = [];
        this.addedLogs = new Set();
        this.syncComplete = false;
        this.addLog(`[${new Date().toLocaleTimeString()}] Sync process has started in the background. Please wait...`);
        this.pageIndex = 0;
        this.pagination.currentPage = 1;
        this.loadServices();
      }
    });
  }
  addLog(msg: string) {
    this.logs.push(msg);

    setTimeout(() => {
      if (this.logContainer) {
        const container = this.logContainer.nativeElement;
        container.scrollTop = container.scrollHeight;
      }
    }, 0);
    this.changeDetectorRef.detectChanges();
  }
  scrollToBottom() {
    try {
      if (!this.logContainer?.nativeElement) return;

      const container = this.logContainer.nativeElement;
      container.scrollTop = container.scrollHeight;
    } catch (err) {
      console.log(err);
    }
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
          if (this.role !== user.role?.toLowerCase()) {
            this.eventBus.emit({
              type: "UPDATE_NAV_ITEMS",
            });
          }
        }
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }
  getParentCategories(categories: any[]): any[] {
    return categories?.filter((c) => c.parent === null) || [];
  }

  onPageChange(event?: PageEvent) {
    if (event) {
      if (this.pagination.pageSize !== event.pageSize) {
        this.pagination.pageSize = event.pageSize;
        this.pagination.currentPage = 1;
        this.pageIndex = 0;
      } else {
        this.pagination.currentPage = (event.pageIndex || 0) + 1;
        this.pageIndex = event.pageIndex || 0;
      }
      this.loadServices();
    }
  }
  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() == "superadmin" ||
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin" ||
      this.role?.toLowerCase() === "proadmin" ||
      this.role?.toLowerCase() === "accountingadmin"
    );
  }

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() == "superadmin";
  }
  closeAlert() {
    this.alertMessage = null;
  }
  loadServices() {
    this.isLoading = true;
    const request$ = this.isSyncing
      ? this.docmanManager.getAllIntegratedServices(this.pagination)
      : this.docmanManager.getAllServices(this.pagination, this.searchTerm);
    request$.pipe(takeUntil(this.destroy$)).subscribe({
      next: (response: any) => {
        this.dataSource = response.data || [];
        this.pagination = response.pagination || this.pagination;
        if (response.logs?.length) {
          response.logs.forEach((msg: string) => {
            if (!this.addedLogs.has(msg)) {
              this.addLog(msg);
              this.addedLogs.add(msg);
            }
          });
        }
        if (!response.syncing && this.isSyncing) {
          this.isSyncing = false;
          this.syncComplete = true;
        }
        if (response.syncing) {
          clearTimeout(this.syncTimer);
          this.syncTimer = setTimeout(() => this.loadServices(), 1000);
          return;
        }
        if (response?.docmanAvailable === false) {
          this.alertMessage =
            "Failed to connect to Docman, connection status is unavailable";
        }

        this.isLoading = false;
        this.changeDetectorRef.detectChanges();
      },
      error: (err: any) => {
        console.error("Error loading services:", err);
        this.isLoading = false;
        this.alertMessage =
          err?.error?.message || err.message || "Failed to load services";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  connectService(event: Event, element: any) {
    event.stopImmediatePropagation();
    if (element.source.toLowerCase() === "docman") {
      this.alertMessage =
        "Service is created in Docman and cannot be connected";
      return;
    }
    else {
      element.isConnecting = true;
      this.docmanManager.connectAService({ name: element.name, id: element.id }).subscribe({
        next: (service) => {
          element.isConnecting = false;
          Object.assign(element, service.data); 
        },
        error: (error) => {
          console.log(error)
          element.isConnecting = false;
          this.alertMessage =
            error.message || "Something went wrong, please try again!!!";
          this.changeDetectionRef.detectChanges();
        },
      });
    }
  }
  onSearchChange() {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadServices();
    }, 300);
  }

  clearSearch() {
    this.searchTerm = "";
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.loadServices();
  }

  ngOnDestroy(){
    clearTimeout(this.syncTimer);
    this.destroy$.next();
    this.destroy$.complete();
  }
}
