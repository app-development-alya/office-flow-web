import { Component, ChangeDetectorRef, OnInit, inject, ViewChild, ElementRef } from "@angular/core";
import { CompanyManager } from "../../companies/company.manager";
import { Company } from "../../../model/company";
import { CommonModule } from "@angular/common";
import { FormsModule, ReactiveFormsModule } from "@angular/forms";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatButton } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatTableModule } from "@angular/material/table";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { AuthService } from "../../auth/auth.service";
import { EventBusService } from "../../../common/event-bus-service";
import { toUser } from "../../../model/user";
import { Pagination } from "../../../model/company-service";
import { DocmanService } from "../docman.service";
import {
  animate,
  state,
  style,
  transition,
  trigger,
} from "@angular/animations";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { MatDialog } from "@angular/material/dialog";
import { Subject, takeUntil } from "rxjs";

@Component({
  selector: "app-company-integrations",
  standalone: true,
  imports: [
    MatTableModule,
    MatButton,
    MatIcon,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    CommonModule,
    MatExpansionModule,
    MatFormField,
    MatLabel,
    MatInputModule,
    NgbAlertModule,
    MatProgressBarModule,
    ReactiveFormsModule,
    MatPaginatorModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatSlideToggleModule,
    MatDatepickerModule,
    FormsModule,
  ],
  templateUrl: "./company-integrations.component.html",
  styleUrls: ["./company-integrations.component.scss"],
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
export class CompanyIntegrationsComponent implements OnInit {
  isLoading: boolean = false;
  logs: string[] = [];
  alertMessage: string | null = null;
  displayedColumns: string[] = ["name", "email", "phone", "actions"];
  dataSource: any[] = [];
  pageIndex = 0;
  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 10,
  };
  role: string | null = null;
  expandedElement: any | null = null;
  searchTerm: string = "";
  isSyncing: boolean = false;
  searchTimeout: any;
  syncComplete: boolean = false;
  dialog = inject(MatDialog);
  private syncTimer: any;
  private destroy$ = new Subject<void>();

  @ViewChild('logContainer') logContainer!: ElementRef;
  addedLogs: any;
  constructor(
    private companyService: CompanyManager,
    private changeDetectorRef: ChangeDetectorRef,
    private authService: AuthService,
    private eventBus: EventBusService,
    private docmanManager: DocmanService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    if (this.authService.getUser()) this.getUserDetail();
  }

  ngOnInit() {
    this.addedLogs = new Set<string>();
    this.loadCompanies();
  }

  loadCompanies() {
    this.isLoading = true;
    const request$ = this.isSyncing
      ? this.docmanManager.getAllIntegratedCompanies(this.pagination)
      : this.docmanManager.getAllCompanies(this.pagination, this.searchTerm);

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
          this.syncTimer = setTimeout(() => this.loadCompanies(), 2000);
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
        console.log("Error loading companies", err);
        this.isLoading = false;
        this.alertMessage =
          err.error?.message || err.message || "Failed to load companies";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  startSync(event: Event) {
    event.stopPropagation();
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Company Sync",
        message: `Syncing may take a few minutes. Once started, leaving this page won't stop the background process.`,
      },
    });

    dialogRef.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.isSyncing = true;
      this.syncComplete = false;
      this.logs = [];
      this.addedLogs = new Set();
      this.addLog(`[${new Date().toLocaleTimeString()}] Sync process has started in the background. Please wait...`);
      this.pageIndex = 0;
      this.pagination.currentPage = 1;
      this.loadCompanies();
    });
  }

  onSearchChange() {
    clearTimeout(this.searchTimeout);
    this.searchTimeout = setTimeout(() => {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadCompanies();
    }, 300);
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
      this.loadCompanies();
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
            this.eventBus.emit({ type: "UPDATE_NAV_ITEMS" });
          }
        }
      },
      error: (error) => {
        this.alertMessage = error.message || "Something went wrong";
      },
    });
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
    return this.role?.toLowerCase() === "superadmin";
  }

  closeAlert() {
    this.alertMessage = null;
  }

  connectCompany(event: Event, element: any) {
    event.stopImmediatePropagation();
    if (element.source?.toLowerCase() === "docman") {
      this.alertMessage =
        "It is a Docman origin company and cannot be connected";
      return;
    }

    element.isConnecting = true;
    this.docmanManager
      .connectACompany({ name: element.name, id: element.id })
      .subscribe({
        next: (company) => {
          console.log("Company connected:", company);
          element.isConnecting = false;
          Object.assign(element, company.data);
        },
        error: (err) => {
          element.isConnecting = false;
          this.alertMessage = err.message || "Failed to connect company";
          this.changeDetectorRef.detectChanges();
        },
      });
  }

  canConnect(element: any): boolean {
    return (
      !element.connected || element.services?.some((s: any) => !s.connected)
    );
  }

  clearSearch() {
    this.searchTerm = "";
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.loadCompanies();
  }
  trackById(index: number, item: any) {
    return item.id;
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

  ngOnDestroy(){
    this.destroy$.next();
    this.destroy$.complete();
    clearTimeout(this.syncTimer);
  }

}
