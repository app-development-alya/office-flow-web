import { Component, ChangeDetectorRef, inject, OnInit } from "@angular/core";
import { Employee } from "../../model/employe";
import { RegionService } from "./region.service";
import { RegionModalComponent } from "./region-modal/region-modal.component";
import { MatDialog } from "@angular/material/dialog";
import { MatTableModule } from "@angular/material/table";
import { MatButton } from "@angular/material/button";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatInputModule } from "@angular/material/input";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { MatIcon } from "@angular/material/icon";
import { CommonModule, NgIf } from "@angular/common";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { ConfirmDialogComponent } from "../confirm-dialog/confirm-dialog.component";
import { Pagination } from "../../model/company-service";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { Region } from "../../model/region";

@Component({
  selector: "app-regions",
  templateUrl: "./regions.component.html",
  styleUrl: "./regions.component.scss",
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
export class RegionsComponent implements OnInit {
  regionForm!: FormGroup;
  dialog = inject(MatDialog);
  panelOpenState = false;
  displayedColumns: string[] = ["name", "actions"];

  dataSource: Region[] = [];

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
    private fb: FormBuilder,
    private changeDetectorRef: ChangeDetectorRef,
    private regionService: RegionService,
  ) {
    this.loadRegions();
    this.regionForm = this.fb.group({
      name: ["", Validators.required],
    });
  }

  ngOnInit() {}

  loadRegions() {
    this.isLoading = true;
    this.regionService.getRegions(this.pagination, this.searchTerm).subscribe({
      next: (regions) => {
        this.isLoading = false;
        this.dataSource = regions.data || [];
        this.pagination = regions.pagination || {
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

  addRegion() {
    this.isLoading = true;
    this.alertMessage = null;
    const newRegion = this.regionForm.value;
    this.regionService.addRegion(newRegion.name).subscribe({
      next: (response) => {
        this.dataSource = [response.region, ...this.dataSource];
        this.panelOpenState = !this.panelOpenState;
        this.isLoading = false;
        this.regionForm?.reset();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  onOpenModal(event: Event, region: Region) {
    event.stopImmediatePropagation();
    const dialogConfig: any = {
      maxWidth: "600px",
      width: "600px",
      data: region,
    };

    const dialogRef = this.dialog.open(RegionModalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.updateRegion(result);
      }
    });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  updateRegion(uopdatedRegion: Region) {
    this.isLoading = true;
    this.regionService.updateRegion(uopdatedRegion).subscribe({
      next: (region) => {
        this.dataSource = this.dataSource.map((region) =>
          region.id === uopdatedRegion.id ? uopdatedRegion : region,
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

  deleteRegion(event: Event, region: Region) {
    event.stopImmediatePropagation();
    this.openConfirmDialog(region);
  }

  applyFilter(event: Event) {
    const input = event.target as HTMLInputElement;
    const filterValue = input.value.trim().toLowerCase();

    this.searchTerm = filterValue;

    if (this.searchTerm.length > 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadRegions();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadRegions();
    }
  }

  openConfirmDialog(regionToDelete: Region): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete  ${regionToDelete.name}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        if (regionToDelete.id !== undefined) {
          this.regionService.deleteRegion(regionToDelete.id).subscribe({
            next: () => {
              this.dataSource = this.dataSource.filter(
                (reg) => reg.id !== regionToDelete.id,
              );
              this.changeDetectorRef.detectChanges();
              this.isLoading = false;
            },
            error: (error) => {
              this.isLoading = false;
              this.alertMessage =
                error?.error?.message ||
                error.message ||
                "Something went wrong please try again!!!";
              this.changeDetectorRef.detectChanges();
            },
          });
        }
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
      this.loadRegions();
    }
  }
}
