import { Component, OnInit, ChangeDetectorRef, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { MatTableModule } from "@angular/material/table";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatSelectModule } from "@angular/material/select";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatDialog } from "@angular/material/dialog";
import { MatSnackBar } from "@angular/material/snack-bar";
import { CompanyManager } from "../../companies/company.manager";
import { InvoiceEditRequestReviewComponent } from "../invoice-edit-request-review/invoice-edit-request-review.component";
import { MatButtonToggleModule } from "@angular/material/button-toggle";

@Component({
  selector: "app-invoice-edit-requests",
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatFormFieldModule,
    MatPaginatorModule,
    MatProgressBarModule,
    MatButtonToggleModule,
  ],
  templateUrl: "./invoice-edit-requests.component.html",
  styleUrl: "./invoice-edit-requests.component.scss",
})
export class InvoiceEditRequestsComponent implements OnInit {
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  statuses = ["PENDING", "APPROVED", "REJECTED", "SUPERSEDED"];
  status = "PENDING";
  rows: any[] = [];
  isLoading = false;
  pageIndex = 0;
  pageSize = 10;
  totalRecords = 0;
  columns = [
    "invoiceNumber",
    "requestedByName",
    "requestedAt",
    "status",
    "reviewedByName",
    "actions",
  ];

  constructor(
    private manager: CompanyManager,
    private cdr: ChangeDetectorRef,
  ) {}

  ngOnInit() {
    this.load();
  }

  load() {
    this.isLoading = true;
    this.manager
      .listEditRequests({
        status: this.status,
        page: this.pageIndex + 1,
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (res) => {
          this.rows = res.data ?? [];
          this.totalRecords = res.pagination?.totalRecords ?? 0;
          this.isLoading = false;
          this.cdr.detectChanges();
        },
        error: (e) => {
          this.isLoading = false;
          this.snackBar.open(e?.message || "Failed to load requests", "Close", {
            duration: 5000,
          });
        },
      });
  }

  onPage(e: PageEvent) {
    this.pageIndex = e.pageIndex;
    this.pageSize = e.pageSize;
    this.load();
  }

  open(row: any) {
    this.dialog
      .open(InvoiceEditRequestReviewComponent, {
        width: "95vw",
        maxHeight: "92vh",
        data: { requestId: row.id },
      })
      .afterClosed()
      .subscribe((changed) => {
        if (changed) this.load();
      });
  }

  skeletonRows = Array.from({ length: 8 });
  skeletonCols = ["a", "b", "c", "d", "e", "f"];

  onStatusChange(value: string) {
    this.status = value;
    this.pageIndex = 0;
    this.load();
  }

  initials(name?: string): string {
    return (name ?? "")
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("");
  }
}
