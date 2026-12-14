import { ChangeDetectorRef, Component, inject } from "@angular/core";
import { FormGroup, FormBuilder, ReactiveFormsModule } from "@angular/forms";
import { MatDialog } from "@angular/material/dialog";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { Pagination } from "src/app/model/company-service";
import { EmployeeCompliance } from "src/app/model/employe";
import { EmployeeService } from "../../employees/employee.service";
import { EmployeeComplianceModalComponent } from "../employee-compliance/employee-compliance-modal/employee-compliance-modal.component";
import { NgIf, CommonModule } from "@angular/common";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatChipsModule } from "@angular/material/chips";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { AuthService } from "../../auth/auth.service";

@Component({
  selector: "app-employee-compliance-status",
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
  ],
  templateUrl: "./employee-compliance-status.component.html",
  styleUrl: "./employee-compliance-status.component.scss",
})
export class EmployeeComplianceStatusComponent {
  employeeForm!: FormGroup;
  dialog = inject(MatDialog);
  panelOpenState = false;
  displayedColumns: string[] = [
    "firstName",
    "lastName",
    "email",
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
    pageSize: 10,
  };
  pageIndex = 0;
  searchTerm?: string;
  employeeId: string | null = "-1";

  constructor(
    private fb: FormBuilder,
    private changeDetectorRef: ChangeDetectorRef,
    private employeeService: EmployeeService,
    private authService: AuthService
  ) {
    this.employeeId = this.authService.getUser()?.employeeId || "-1";
    this.loadEmployeesCompliance();
  }

  ngOnInit() {}

  loadEmployeesCompliance() {
    this.isLoading = true;
    this.employeeService.getComplianceOfEmployee(this.employeeId).subscribe({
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

  closeAlert() {
    this.alertMessage = null;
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
}
