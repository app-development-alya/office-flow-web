import { Component, ChangeDetectorRef, inject, OnInit } from "@angular/core";
import { Employee } from "../../../model/employe";
import { EmployeeRegionService } from "./employee.region.service";
import { MatDialog } from "@angular/material/dialog";
import { MatTableModule } from "@angular/material/table";
import { MatButton } from "@angular/material/button";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import { ReactiveFormsModule } from "@angular/forms";
import { MatInputModule } from "@angular/material/input";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { MatIcon } from "@angular/material/icon";
import { CommonModule, NgIf } from "@angular/common";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";

import { Pagination } from "../../../model/company-service";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { EmployeeRegion } from "../../../model/employee-region";
import { EmployeeRegionModalComponent } from "./employee-region-modal/employee.region.modal.component";
import { Region } from "../../../model/region";

@Component({
  selector: "app-employees",
  templateUrl: "./employee.region.component.html",
  styleUrl: "./employee.region.component.scss",
  standalone: true,
  imports: [
    MatTableModule,
    MatButton,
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
  ],
})
export class EmployeeRegionComponent implements OnInit {
  dialog = inject(MatDialog);
  panelOpenState = false;
  displayedColumns: string[] = [
    "firstName",
    "lastName",
    "email",
    "designation",
    "regions",
    "actions",
  ];

  dataSource: EmployeeRegion[] = [];

  isLoading = false;
  alertMessage: string | null = null;

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 10,
  };
  pageIndex = 0;
  searchTerm?: string;

  constructor(
    private changeDetectorRef: ChangeDetectorRef,
    private employeeService: EmployeeRegionService
  ) {
    this.loadEmployees();
  }

  ngOnInit() {}

  loadEmployees() {
    this.isLoading = true;
    this.employeeService
      .getEmployeesWithRegion(this.pagination, this.searchTerm)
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

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
  }

  onOpenModal(event: Event, employeeRegion: EmployeeRegion) {
    event.stopImmediatePropagation();
    const dialogConfig: any = {
      maxWidth: "600px",
      width: "600px",
      data: employeeRegion,
    };

    const dialogRef = this.dialog.open(
      EmployeeRegionModalComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        employeeRegion.regions = result;
        this.updateEmployee(employeeRegion);
      }
    });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  updateEmployee(employeeRegion: EmployeeRegion) {
    this.isLoading = true;
    this.employeeService.updateRegionForEmployee(employeeRegion).subscribe({
      next: (employees) => {
        this.dataSource = this.dataSource.map((emp) =>
          emp.employeeId === employeeRegion.employeeId ? employeeRegion : emp
        );
        this.isLoading = false;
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

  applyFilter(event: Event) {
    const input = event.target as HTMLInputElement;
    const filterValue = input.value.trim().toLowerCase();

    this.searchTerm = filterValue;

    if (this.searchTerm.length > 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadEmployees();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadEmployees();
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
      this.loadEmployees();
    }
  }

  getRegionNames(regions?: Region[]): string | undefined {
    return regions?.map((region: any) => region.name).join(", ");
  }
}
