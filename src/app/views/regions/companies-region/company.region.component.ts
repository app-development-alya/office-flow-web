import { ChangeDetectorRef, Component, inject, OnInit } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { Pagination } from "../../../model/company-service";
import { CompanyRegionModalComponent } from "../companies-region/company-region-modal/company-region-modal.component";
import { CompanyRegion } from "../../../model/company-region";
import { CompanyRegionService } from "./company.region.service";
import { NgIf, CommonModule } from "@angular/common";
import { FormBuilder, FormGroup, ReactiveFormsModule } from "@angular/forms";
import { MatButton } from "@angular/material/button";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import { MatIcon } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectChange, MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Region } from "../../../model/region";
import { AuthService } from "../../auth/auth.service";
import { RegionService } from "../region.service";

@Component({
  selector: "app-companies.region",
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
  templateUrl: "./company.region.component.html",
  styleUrl: "./company.region.component.scss",
})
export class CompaniesRegionComponent implements OnInit {
  dialog = inject(MatDialog);
  panelOpenState = false;
  displayedColumns: string[] = [
    "name",
    "address",
    "email",
    "regions",
    "actions",
  ];

  dataSource: CompanyRegion[] = [];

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
  role: string | null = null;
  selectedRegions: number[] = [];
  regionPagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 99999,
  };
  regions: Region[] = [];
  filterForm: FormGroup;
  constructor(
    private changeDetectorRef: ChangeDetectorRef,
    private companyService: CompanyRegionService,
    private authService: AuthService,
    private fb: FormBuilder,
    private regionService: RegionService
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.loadCompanies();
    this.filterForm = this.fb.group({
      regionInput: ["all"],
    });
  }

  ngOnInit() {
    if (this.isSuperAdmin()) {
      this.loadRegions();
    }
    this.filterForm = this.fb.group({
      regionInput: ["all"],
    });
  }

  loadCompanies() {
    this.isLoading = true;
    this.companyService
      .getCompaniesWithRegion(
        this.pagination,
        this.searchTerm,
        this.selectedRegions[0]
      )
      .subscribe({
        next: (companies) => {
          this.isLoading = false;
          this.dataSource = companies.data || [];
          this.pagination = companies.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again!!!";
        },
      });
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
  }

  onOpenModal(event: Event, companyRegion: CompanyRegion) {
    event.stopImmediatePropagation();
    const dialogConfig: any = {
      maxWidth: "600px",
      width: "600px",
      data: companyRegion,
    };

    const dialogRef = this.dialog.open(
      CompanyRegionModalComponent,
      dialogConfig
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        companyRegion.regions = result;
        this.updateCompany(companyRegion);
      }
    });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  updateCompany(companyRegion: CompanyRegion) {
    this.isLoading = true;
    this.companyService.updateRegionForCompany(companyRegion).subscribe({
      next: () => {
        this.dataSource = this.dataSource.map((cmp) =>
          cmp.companyId === companyRegion.companyId ? companyRegion : cmp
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
      this.loadCompanies();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadCompanies();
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
      this.loadCompanies();
    }
  }
  getRegionNames(regions?: Region[]): string | undefined {
    return regions?.map((region: any) => region.name).join(", ");
  }

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() === "superadmin";
  }

  onRegionChange(event: MatSelectChange) {
    const selectedValue = event.value;

    if (selectedValue === "all") {
      this.selectedRegions = [];
    } else {
      this.selectedRegions = [selectedValue.id];
    }

    this.loadCompanies();
  }

  loadRegions() {
    this.isLoading = true;
    this.regionService.getRegions(this.regionPagination).subscribe({
      next: (regions) => {
        this.isLoading = false;
        this.regions = regions.data || [];
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }
}
