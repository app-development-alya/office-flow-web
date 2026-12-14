import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { NgIf, CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component, inject } from "@angular/core";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { MatIconButton } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import { MatDialog } from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Pagination } from "../../../model/company-service";
import { Employee, EmployeeCompliance } from "../../../model/employe";
import { EmployeeService } from "../../employees/employee.service";
import { EmployeeComplianceModalComponent } from "./employee-compliance-modal/employee-compliance-modal.component";
import { MatSlideToggle } from "@angular/material/slide-toggle";

@Component({
  selector: "app-employee-complaince",
  standalone: true,
  imports: [
    MatTableModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatExpansionModule,
    MatFormField,
    MatLabel,
    MatInputModule,
    NgbAlertModule,
    MatProgressBarModule,
    MatIcon,
    NgIf,
    MatSelectModule,
    CommonModule,
    ReactiveFormsModule,
    MatPaginatorModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatIconButton,
    MatSlideToggle,
  ],
  templateUrl: "./employee-compliance.component.html",
  styleUrl: "./employee-compliance.component.scss",
})
export class EmployeeComplianceComponent {
  employeeForm!: FormGroup;
  dialog = inject(MatDialog);
  panelOpenState = false;
  displayedColumns: string[] = [
    "employee",
    "email",
    "joiningDate",
    "contractStartDate",
    "contractEndDate",
    "visaStartDate",
    "visaEndDate",
    "iloeStartDate",
    "iloeEndDate",
    "actions",
  ];

  dataSource: EmployeeCompliance[] = [];

  isLoading = false;
  alertMessage: string | null = null; // Property to store alert message

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 25,
  };
  pageIndex = 0;
  searchTerm?: string;
  isFromEmployees = false;
  colors: string[] = [
    "#007bff",
    "#28a745",
    "#ffc107",
    "#dc3545",
    "#6f42c1",
    "#fd7e14",
    "#20c997",
  ];
  showResignedEmployees = false;
  constructor(
    private fb: FormBuilder,
    private changeDetectorRef: ChangeDetectorRef,
    private employeeService: EmployeeService,
  ) {
    this.isFromEmployees = history.state.isFromEmployees || false;
    this.loadEmployeesCompliance();
  }

  ngOnInit() {}

  loadEmployeesCompliance() {
    this.isLoading = true;
    this.employeeService
      .getEmployeesCompliance(
        this.pagination,
        this.searchTerm,
        this.showResignedEmployees,
      )
      .subscribe({
        next: (employees) => {
          this.isLoading = false;
          this.dataSource = employees.data || [];
          this.pagination = employees.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };
          this.changeDetectorRef.detectChanges();
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again!!!";
          this.changeDetectorRef.detectChanges();
        },
      });
  }

  onOpenModal(event: Event, employee: EmployeeCompliance) {
    event.stopImmediatePropagation();
    const dialogConfig: any = {
      maxWidth: "90vh",
      maxHeight: "90vh",
      data: employee,
    };

    const dialogRef = this.dialog.open(
      EmployeeComplianceModalComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        let employeeCompliance = result as EmployeeCompliance;
        this.updateEmployee(employeeCompliance);
      }
    });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  updateEmployee(employee: EmployeeCompliance) {
    this.isLoading = true;
    this.employeeService.updateEmployeeCompliance(employee).subscribe({
      next: () => {
        this.loadEmployeesCompliance();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  applyFilter(event: Event) {
    const input = event.target as HTMLInputElement;
    const filterValue = input.value.trim().toLowerCase();

    this.searchTerm = filterValue;

    if (this.searchTerm.length > 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadEmployeesCompliance();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadEmployeesCompliance();
    }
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
      this.loadEmployeesCompliance();
    }
  }

  getStatusColor(dateString: string | null | undefined): string {
    if (!dateString) return "inherit";

    const currentDate = new Date();
    const endDate = new Date(dateString);

    if (endDate < currentDate) {
      return "red"; // Expired
    }

    const oneMonthLater = new Date();
    oneMonthLater.setMonth(oneMonthLater.getMonth() + 1);

    if (endDate <= oneMonthLater) {
      return "orange"; // Expires within a month
    }

    return "green"; // More than a month left
  }

  getInitials(firstName?: string, lastName?: string): string {
    const f = firstName?.[0]?.toUpperCase() ?? "";
    const l = lastName?.[0]?.toUpperCase() ?? "";
    return f + l;
  }

  getBgColor(employeeId: string): string {
    const index = Math.abs(this.hashCode(employeeId)) % this.colors.length;
    return this.colors[index];
  }

  getTextColor(bgColor: string): string {
    const r = parseInt(bgColor.substr(1, 2), 16);
    const g = parseInt(bgColor.substr(3, 2), 16);
    const b = parseInt(bgColor.substr(5, 2), 16);

    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 125 ? "black" : "white";
  }

  hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return hash;
  }

  clearSearch(input: HTMLInputElement) {
    this.searchTerm = "";
    input.value = "";
    if (this.searchTerm.length >= 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadEmployeesCompliance();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadEmployeesCompliance();
    }
  }

  onToggleChange() {
    this.showResignedEmployees = !this.showResignedEmployees;
    this.pagination.currentPage = 1;
    this.pageIndex = 0;
    this.loadEmployeesCompliance();
  }
}
