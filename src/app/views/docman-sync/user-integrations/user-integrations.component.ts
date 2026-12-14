import { ChangeDetectorRef, Component, ElementRef, inject, ViewChild } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { MatTableModule } from "@angular/material/table";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatIconModule } from "@angular/material/icon";
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import {
  MatFormField,
  MatFormFieldModule,
  MatLabel,
} from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { DocmanService } from "../docman.service";
import { Pagination } from "../../../model/company-service";
import { User } from "../../../model/user";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { FormsModule } from "@angular/forms";
import { Subject, takeUntil } from "rxjs";

@Component({
  selector: 'app-user-integrations',
  standalone: true,
  imports: [
    MatTableModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatProgressBarModule,
    MatIconModule,
    MatButtonModule,
    CommonModule,
    MatFormFieldModule,
    MatFormField,
    MatLabel,
    MatInputModule,
    MatPaginatorModule,
    NgbAlertModule,
    FormsModule
  ],
  templateUrl: './user-integrations.component.html',
  styleUrl: './user-integrations.component.scss'
})
export class UserIntegrationsComponent {
  dialog = inject(MatDialog);
  displayedColumns: string[] = [
    "firstName",
    "lastName",
    "email",
    "role",
    "actions",
  ];
  dataSource: User[] = [];
  isLoading = false;

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 10,
  };
  pageIndex = 0;
  alertMessage: string | null = null;
  searchTerm: string = '';
  isSyncing = false;
  syncComplete: boolean = false;
  logs: string[] = [];
  addedLogs: any;
  private syncTimer: any;
  private destroy$ = new Subject<void>();

  @ViewChild('logContainer') logContainer!: ElementRef;

  constructor(private docmanManager: DocmanService, private changeDetectionRef: ChangeDetectorRef) {
  }

  ngOnInit() {
    this.addedLogs = new Set<string>();
    this.loadUsers();
  }

  openConfirmDialog(event: Event): void {
    event.stopImmediatePropagation();
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Users Sync",
        message: `Syncing may take a few minutes. Once started, leaving this page won't stop the background process.`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isSyncing = true;
        this.syncComplete = false;
        this.logs = [];
        this.addedLogs = new Set();
        this.addLog(`[${new Date().toLocaleTimeString()}] Sync process has started in the background. Please wait...`);
        this.pageIndex = 0;
        this.pagination.currentPage = 1;
        this.loadUsers();
      }
    });
  }

  loadUsers() {
    this.isLoading = true;
    const request$ = this.isSyncing
      ? this.docmanManager.getAllIntegratedUsers(this.pagination)
      : this.docmanManager.getAllUsers(this.pagination, this.searchTerm);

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
          this.syncTimer = setTimeout(() => this.loadUsers(), 2000);
          return;
        }
        if (response?.docmanAvailable === false) {
          this.alertMessage = "Failed to connect to Docman, connection status is unavailable";
        } 
        this.isLoading = false;
      },
      error: (err: any) => {
        this.isLoading = false;
        this.alertMessage = err?.message || "Failed to load users";
      }
    });
  }

  connectUser(event: Event, user: any) {
    event.stopPropagation();
    this.isLoading = true;
    user.isConnecting = true;

    this.docmanManager.connectAUser(user.id).subscribe({
      next: (res: any) => {
        user.isConnecting = false;
        user.connected = true;
        Object.assign(user, res.data);
        this.isLoading = false;
      },
      error: (err) => {
        user.isConnecting = false;
        this.isLoading = false;
        console.error(err);
      }
    });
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
      this.loadUsers();
    }
  }
  closeAlert() {
    this.alertMessage = null;
  }
  onSearchChange() {
  this.pagination.currentPage = 1;
  this.pageIndex = 0;
  this.loadUsers();
  }

  clearSearch() {
    this.searchTerm = '';
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.loadUsers();
  }
  addLog(msg: string) {
    this.logs.push(msg);

    setTimeout(() => {
      if (this.logContainer) {
        const container = this.logContainer.nativeElement;
        container.scrollTop = container.scrollHeight;
      }
    }, 0);
    this.changeDetectionRef.detectChanges();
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
    clearTimeout(this.syncTimer);
    this.destroy$.next();
    this.destroy$.complete();
  }
}
