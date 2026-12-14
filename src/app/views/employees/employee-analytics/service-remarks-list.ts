import { Component, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import { MatTableModule } from "@angular/material/table";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { MatDialog, MatDialogModule } from "@angular/material/dialog";
import {
  RemarkListItem,
  REMARK_TYPES,
  REMARK_TYPE_LABELS,
  RemarkType,
  RemarksOverview,
} from "../../../model/service-dashboard";
import { DashboardService } from "../../home/dashboard.service";
import { ServiceRemarksDialogComponent } from "./service-remarks.component";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { MatIconModule } from "@angular/material/icon";
import { MatButtonModule } from "@angular/material/button";
import * as XLSX from "xlsx";

@Component({
  selector: "app-remarks-list",
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatCheckboxModule,
    MatPaginatorModule,
    MatProgressSpinnerModule,
    MatDialogModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatIconModule,
    MatButtonModule,
  ],
  templateUrl: "./service-remarks-list.html",
  styleUrl: "./service-remarks-list.scss",
})
export class RemarksListComponent implements OnInit {
  remarks: RemarkListItem[] = [];
  isLoading = true;
  isExporting = false;
  error: string | null = null;

  overview: RemarksOverview | null = null;

  remarkTypes = REMARK_TYPES;
  remarkTypeLabels = REMARK_TYPE_LABELS;
  selectedTypes = new Set<RemarkType>();

  displayedColumns = [
    "service",
    "company",
    "type",
    "remark",
    "employee",
    "assignedEmployee",
    "attachments",
  ];

  // Placeholder counts for the loading skeleton — no real data, just shape.
  skeletonRows = Array.from({ length: 8 });
  skeletonColumns = Array.from({ length: this.displayedColumns.length });

  totalRecords = 0;
  pageSize = 20;
  currentPage = 0; // mat-paginator is zero-indexed; backend `page` is 1-indexed
  private readonly typeColorPalette: string[] = [
    "#d97706", // amber
    "#dc2626", // red
    "#0891b2", // green
  ];

  remarkTypeColors: Partial<Record<RemarkType, string>> = {};
  constructor(
    private dashboardService: DashboardService,
    private dialog: MatDialog,
  ) {
    this.remarkTypes.forEach((type, i) => {
      this.remarkTypeColors[type] =
        this.typeColorPalette[i % this.typeColorPalette.length];
    });
  }

  getBadgeStyle(type: RemarkType) {
    const color = this.remarkTypeColors[type] ?? "#64748b";
    return {
      color,
      "background-color": color + "1A", // ~10% opacity tint
      "border-color": color + "40",
    };
  }

  // Overview cards: text color only, no background
  getCardTextStyle(type: RemarkType) {
    return { color: this.remarkTypeColors[type] ?? "#64748b" };
  }

  ngOnInit(): void {
    this.load();
    this.loadOverview();
  }

  load(): void {
    this.isLoading = true;
    this.error = null;
    this.dashboardService
      .getAllRemarks({
        remarkTypes: this.selectedTypes.size
          ? Array.from(this.selectedTypes)
          : undefined,
        page: this.currentPage + 1,
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (res) => {
          this.remarks = res.data;
          this.totalRecords = res.pagination.totalRecords;
          this.isLoading = false;
        },
        error: () => {
          this.error = "Couldn't load remarks.";
          this.isLoading = false;
        },
      });
  }

  // Deliberately NOT filtered by the type checkboxes — it always shows the
  // full breakdown so the cards stay meaningful as a filter toggles on/off.
  loadOverview(): void {
    this.dashboardService
      .getRemarksOverview({
        remarkTypes: this.selectedTypes.size
          ? Array.from(this.selectedTypes)
          : undefined,
      })
      .subscribe({
        next: (res) => (this.overview = res),
        error: () => {
          // Non-critical: the table still works fine without the overview.
        },
      });
  }

  toggleType(type: RemarkType): void {
    this.selectedTypes.has(type)
      ? this.selectedTypes.delete(type)
      : this.selectedTypes.add(type);
    this.currentPage = 0;
    this.load();
  }

  onPageChange(event: PageEvent): void {
    this.currentPage = event.pageIndex;
    this.pageSize = event.pageSize;
    this.load();
  }

  openDetail(row: RemarkListItem): void {
    this.dialog.open(ServiceRemarksDialogComponent, {
      width: "100vh",
      data: {
        companyServiceId: row.companyServiceId,
        serviceName: row.serviceName,
        serviceNumber: row.serviceNumber,
        companyName: row.companyName,
      },
    });
  }

  isFilterPanelOpen = false;

  togglePanel(): void {
    this.isFilterPanelOpen = !this.isFilterPanelOpen;
  }

  isFilterChanged(): boolean {
    return this.selectedTypes.size > 0;
  }

  clearFilters(): void {
    this.selectedTypes.clear();
    this.currentPage = 0;
    this.load();
  }

  exportRemarks(): void {
    this.isExporting = true;
    this.dashboardService
      .getAllRemarks({
        remarkTypes: this.selectedTypes.size
          ? Array.from(this.selectedTypes)
          : undefined,
        page: 1,
        pageSize: 99999,
      })
      .subscribe({
        next: (res) => {
          this.buildAndDownloadWorkbook(res.data);
          this.isExporting = false;
        },
        error: () => {
          this.error = "Couldn't export remarks.";
          this.isExporting = false;
        },
      });
  }

  private buildAndDownloadWorkbook(rows: RemarkListItem[]): void {
    const workbook: XLSX.WorkBook = XLSX.utils.book_new();
    const dateStamp = new Date().toISOString().slice(0, 10);

    const overviewRows: any[][] = [
      ["Total remarks (services)", this.overview?.total ?? rows.length],
      ...this.remarkTypes.map((type) => [
        this.remarkTypeLabels[type],
        this.overview?.byType[type] ?? 0,
      ]),
      [
        "Type filter applied",
        this.selectedTypes.size
          ? Array.from(this.selectedTypes)
              .map((t) => this.remarkTypeLabels[t])
              .join(", ")
          : "All",
      ],
    ];

    const addSheet = (
      sheetName: string,
      title: string,
      headers: string[],
      dataRows: any[][],
      colWidths: number[],
    ) => {
      const ws: XLSX.WorkSheet = XLSX.utils.aoa_to_sheet([]);
      XLSX.utils.sheet_add_aoa(ws, [[title]], { origin: "A1" });
      XLSX.utils.sheet_add_aoa(ws, [headers], { origin: "A2" });
      XLSX.utils.sheet_add_aoa(ws, dataRows, { origin: "A3" });
      ws["!merges"] = [
        { s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } },
      ];
      ws["!cols"] = colWidths.map((wch) => ({ wch }));
      XLSX.utils.book_append_sheet(workbook, ws, sheetName);
    };

    addSheet(
      "Overview",
      `Service Remarks — ${dateStamp}`,
      ["Metric", "Value"],
      overviewRows,
      [28, 30],
    );

    addSheet(
      "Remarks",
      `Remarks List — ${dateStamp}`,
      [
        "Company",
        "Service",
        "Remark",
        "Type",
        "Remarked By",
        "Employee",
        "Date",
        "Attachments",
      ],
      rows.map((r) => [
        r.companyName ?? "—",
        `${r.serviceNumber ?? ""} ${r.serviceName ?? ""}`.trim(),
        r.remark ?? "",
        r.remarkTypeLabel ?? "",
        r.employeeName ?? "—",
        r.assignedEmployeeName ?? "—",
        r.createdAt ? new Date(r.createdAt).toLocaleString() : "—",
        r.attachmentCount ?? 0,
      ]),
      [24, 30, 50, 20, 20, 20, 20, 12],
    );

    XLSX.writeFile(workbook, `service-remarks_${dateStamp}.xlsx`);
  }
}
