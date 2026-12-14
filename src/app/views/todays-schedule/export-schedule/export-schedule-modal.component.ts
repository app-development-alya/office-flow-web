import { NgIf, CommonModule } from "@angular/common";
import {
  Component,
  ElementRef,
  Inject,
  inject,
  Optional,
  ViewChild,
} from "@angular/core";
import { MatCardModule } from "@angular/material/card";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatGridListModule } from "@angular/material/grid-list";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Pagination } from "../../../model/company-service";
import { Employee } from "../../../model/employe";
import { InvoiceFilterRequest } from "../../../model/invoice-filter-request";
import { MatExpansionModule } from "@angular/material/expansion";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { MatButtonModule } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { map, Observable, startWith } from "rxjs";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
} from "@angular/material/autocomplete";
import _ from "lodash";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from "@angular/material/dialog";
import { dateRangeValidator } from "../../../common/validator";
import { MatPaginatorModule } from "@angular/material/paginator";

import { Filter } from "../../../model/filter";
// import * as XLSX from "xlsx";
import { endOfToday, startOfToday, subDays } from "date-fns";
import { AuthService } from "../../auth/auth.service";
import { CompanyManager } from "../../companies/company.manager";
import { EmployeeService } from "../../employees/employee.service";
import { Region } from "../../../model/region";
import { ScheduleFilterRequest } from "../../../model/schedule-filter-request";
import { Schedule, ScheduleExport } from "../../../model/schedule";
import { convertMinutesToTime } from "../../../common/time";
import { formatDate } from "../../company-services/list-services/list-services.component";
import * as XLSX from "xlsx-js-style";

@Component({
  selector: "app-list-services",
  standalone: true,
  imports: [
    NgIf,
    MatFormFieldModule,
    MatDatepickerModule,
    MatTableModule,
    CommonModule,
    MatInputModule,
    MatCardModule,
    NgbAlertModule,
    MatProgressBarModule,
    MatSelectModule,
    MatIcon,
    MatGridListModule,
    MatSelectModule,
    MatExpansionModule,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    ReactiveFormsModule,
    CommonModule,
    MatAutocompleteModule,
    MatPaginatorModule,
    MatDialogTitle,
  ],
  templateUrl: "./export-schedule-modal.component.html",
  styleUrl: "./export-schedule-modal.component.scss",
})
export class ExportScheduleModalComponent {
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild("employeeInput") employeeInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;

  filterForm: FormGroup;
  isLoading = false;
  schedules: ScheduleExport[] = [];

  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];

  filter: ScheduleFilterRequest;

  employees: Employee[] = [];
  filteredEmployees: Observable<Employee[]> = new Observable<Employee[]>();
  selectedEmployees: Employee[] = [];

  regions: Region[] = [];

  get employeeInputControl(): FormControl {
    return this.filterForm?.get("employeeInput") as FormControl;
  }

  dialog = inject(MatDialog);
  role: string | null = null;
  employeeId: string | null = null;

  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;

  isSidebarOpen: boolean = false;
  appliedFilters: Filter[] = [];

  invoiceLabel?: string | null = null;
  showView: boolean = true;
  constructor(
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private employeeService: EmployeeService,
    private authService: AuthService,
    private dialogRef: MatDialogRef<ExportScheduleModalComponent>,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId || null;
    this.regions = data.regions;
    this.employees = data.employees;
    this.filter = { employees: [] };

    this.filterForm = this.fb.group(
      {
        employee: [null, Validators.required],
        regionInput: ["all"],
        fromDate: new FormControl(subDays(startOfToday(), 30)),
        toDate: new FormControl(endOfToday()),
      },
      { validators: dateRangeValidator() }
    );

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });
  }

  ngOnInit(): void {
    this.filterForm = this.fb.group(
      {
        employee: [null, Validators.required],
        regionInput: ["all"],
        fromDate: new FormControl(subDays(startOfToday(), 30)),
        toDate: new FormControl(endOfToday()),
      },
      { validators: dateRangeValidator() }
    );
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  onRegionChange() {
    const selectedValue = this.filterForm.get("regionInput")?.value;
    this.selectedEmployees = [];
    if (selectedValue && selectedValue === "all") {
      this.getEmployeesBasedOnRegion(null);
    } else {
      this.getEmployeesBasedOnRegion(selectedValue.id);
    }
  }

  getEmployeesBasedOnRegion(regionId: number | null) {
    this.isLoading = true;
    this.employeeService.getAllEmployeesBasedOnRegion(regionId).subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.isLoading = false;
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.isLoading = false;
      },
    });
  }

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() === "superadmin";
  }

  getSchedules() {
    this.isLoading = true;
    let fromDate = this.filterForm?.get("fromDate")?.value || null;
    this.filter.fromDate = fromDate.toISOString();
    let toDate = this.filterForm?.get("toDate")?.value || null;
    this.filter.toDate = toDate.toISOString();
    this.filter.employees = [];
    let employee = this.filterForm?.get("employee")?.value;

    // this.filter.employees?.push(employee.id);

    this.filter.employees = [];

    if (employee && employee.id === "all") {
      this.filter.employees = this.employees
        .map((emp) => emp.id)
        .filter((id): id is string => !!id);
    } else if (employee) {
      this.filter.employees.push(employee.id);
    }
    this.companyManager.getSchedulesToExport(this.filter).subscribe({
      next: (schedules) => {
        this.schedules = schedules.data || [];
        this.exportToExcel(schedules.data ?? [], fromDate, toDate);
      },
      error: (error) => {
        this.schedules = [];
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  exportToExcel(schedulesData: any[], fromDate: string, toDate: string) {
    const rows: any[][] = [];
    const title = `Schedules From ${formatDate(fromDate)} to ${formatDate(
      toDate
    )}`;
    rows.push([
      {
        v: title,
        t: "s",
        s: {
          font: { bold: true, color: { rgb: "FFFFFF" } },
          fill: { fgColor: { rgb: "4472C4" } },
          alignment: { horizontal: "center" },
        },
      },
      "",
      "",
      "",
    ]);

    rows.push([
      {
        v: "Service/Task",
        t: "s",
        s: {
          font: { bold: true },
          fill: { fgColor: { rgb: "D9E1F2" } },
          alignment: { horizontal: "center" },
        },
      },
      {
        v: "Client/Company",
        t: "s",
        s: {
          font: { bold: true },
          fill: { fgColor: { rgb: "D9E1F2" } },
          alignment: { horizontal: "center" },
        },
      },
      {
        v: "Time Spend",
        t: "s",
        s: {
          font: { bold: true },
          fill: { fgColor: { rgb: "D9E1F2" } },
          alignment: { horizontal: "center" },
        },
      },
      {
        v: "Remarks",
        t: "s",
        s: {
          font: { bold: true },
          fill: { fgColor: { rgb: "D9E1F2" } },
          alignment: { horizontal: "center" },
        },
      },
    ]);

    const merges: any[] = [];
    merges.push({ s: { r: 0, c: 0 }, e: { r: 0, c: 3 } }); // Title merge across 4 columns

    let rowIndex = 2; // Start after header

    schedulesData?.forEach((dateGroup) => {
      const formattedDate = this.convertToLocalDate(dateGroup.date);

      // Date Header - Dark Blue, centered across all 4 columns
      rows.push([
        {
          v: formattedDate,
          t: "s",
          s: {
            font: { bold: true, color: { rgb: "FFFFFF" } },
            fill: { fgColor: { rgb: "305496" } },
            alignment: { horizontal: "center" },
          },
        },
        "",
        "",
        "",
      ]);
      merges.push({ s: { r: rowIndex, c: 0 }, e: { r: rowIndex, c: 3 } });
      rowIndex++;

      // Group by employee
      const employeeMap = new Map<
        string,
        { items: any[]; totalMinutes: number }
      >();

      dateGroup?.schedules?.forEach((schedule: any) => {
        const empName =
          `${schedule.employeeFirstName || ""} ${
            schedule.employeeLastName || ""
          }`.trim() || "Unknown Employee";
        if (!employeeMap.has(empName)) {
          employeeMap.set(empName, { items: [], totalMinutes: 0 });
        }
        const group = employeeMap.get(empName)!;

        const minutes = schedule.timeSpendInMinutes
          ? typeof schedule.timeSpendInMinutes === "string"
            ? parseInt(schedule.timeSpendInMinutes, 10)
            : schedule.timeSpendInMinutes
          : 0;
        group.totalMinutes += minutes;

        const service = schedule.isService
          ? schedule.serviceName || ""
          : schedule.description || "(No description)";
        const client = schedule.isService
          ? schedule.serviceCompanyName || ""
          : schedule.taskCompanyName || "";

        group.items.push({
          service,
          client,
          timeSpend: schedule.timeSpend || "",
          remarks: schedule.remarks || "",
        });
      });

      employeeMap.forEach((group, empName) => {
        // Employee Name Row - Light Gray, centered across all 4 columns
        rows.push([
          {
            v: empName,
            t: "s",
            s: {
              font: { bold: true },
              fill: { fgColor: { rgb: "E7E6E6" } },
              alignment: { horizontal: "center" },
            },
          },
          "",
          "",
          "",
        ]);
        merges.push({ s: { r: rowIndex, c: 0 }, e: { r: rowIndex, c: 3 } });
        rowIndex++;

        // Individual tasks
        group.items.forEach((item) => {
          rows.push([item.service, item.client, item.timeSpend, item.remarks]);
          rowIndex++;
        });

        // Total Row - Only total time shown under Time Spend column, bold + dark blue text
        const totalTime = convertMinutesToTime(group.totalMinutes);
        rows.push([
          "", // Service/Task empty
          "", // Client/Company empty
          {
            v: totalTime,
            t: "s",
            s: {
              font: { bold: true, color: { rgb: "1F4E79" } }, // Dark blue text
            },
          },
          "", // Remarks empty
        ]);
        rowIndex++;
      });

      // Blank row between dates
      rows.push(["", "", "", ""]);
      rowIndex++;
    });

    const worksheet = XLSX.utils.aoa_to_sheet(rows);
    worksheet["!merges"] = merges;

    // Updated column widths (4 columns only)
    worksheet["!cols"] = [
      { wch: 50 }, // Service/Task (wider)
      { wch: 45 }, // Client/Company
      { wch: 18 }, // Time Spend (slightly wider for totals)
      { wch: 50 }, // Remarks
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Schedules");
    XLSX.writeFile(
      workbook,
      `schedules-${new Date().toISOString().slice(0, 10)}.xlsx`
    );

    this.isLoading = false;
  }

  convertToLocalDate(dateString: string): string {
    const date = new Date(`${dateString}T20:00:00Z`);
    const day = String(date.getUTCDate()).padStart(2, "0");
    const month = String(date.getUTCMonth() + 1).padStart(2, "0"); // months are 0-based
    const year = date.getUTCFullYear();
    return `${day}/${month}/${year}`; // e.g., "30/12/2025"
  }
}

interface ScheduleExportData {
  service?: string;
  client?: string;
  timeSpend?: string;
  remarks?: string;
  employee?: string;
}
