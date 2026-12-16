import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { CommonModule } from "@angular/common";
import { HttpEvent } from "@angular/common/http";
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
import { MatButton } from "@angular/material/button";
import { MatCheckboxModule } from "@angular/material/checkbox";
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
import { Router } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { map, Observable, startWith } from "rxjs";
import {
  CompanyResponse,
  Company,
  toCompanyRequest,
} from "../../../model/company";

import { Region } from "../../../model/region";
import { AuthService } from "../../auth/auth.service";
import { CompanyModalComponent } from "../../companies/company-modal/company-modal.component";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { RegionService } from "../../regions/region.service";
import { LeaveService } from "../leave-service";
import { LeaveType } from "../../../model/leave-type";
import { LeaveTypeModalComponent } from "./leave-type-modal/leave-type-modal.component";

@Component({
  selector: "app-leave-types",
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
    MatCheckboxModule,
  ],
  templateUrl: "./leave-types.component.html",
  styleUrl: "./leave-types.component.scss",
})
export class LeaveTypesComponent {
  leaveTypeForm: FormGroup;
  selectedCompany!: Company;
  dialog = inject(MatDialog);
  displayedColumns: string[] = [
    "name",
    "description",
    "days",
    "rules",
    "actions",
  ];
  dataSource: LeaveType[] = [];
  isLoading = false;
  alertMessage: string | null = null;
  panelOpenState = false;

  pageIndex = 0;
  searchTerm?: string;

  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedRegions: Region[] = [];
  get regionInputControl(): FormControl {
    return this.leaveTypeForm.get("regionInput") as FormControl;
  }
  filteredRegions: Observable<Region[]> = new Observable<Region[]>();
  regions: Region[] = [];
  role: string | null = null;
  constructor(
    private router: Router,
    private changeDetectorRef: ChangeDetectorRef,
    private leaveService: LeaveService,
    private fb: FormBuilder,
  ) {
    this.leaveTypeForm = this.fb.group({
      name: ["", Validators.required],
      description: [""],
      days: ["", [Validators.required]],
      noticeDays: [0, [Validators.min(0)]],
      requiresDocument: [false],
      countsWeekends: [false],
      isUnpaid: [false],
      remindBeforeStart: [false],
    });
  }

  ngOnInit() {
    this.loadLeaveTypes();
  }

  loadLeaveTypes() {
    this.isLoading = true;
    this.leaveService.getLeaveTypes().subscribe({
      next: (leaveTypes) => {
        this.isLoading = false;
        this.dataSource = leaveTypes || [];
        this.changeDetectorRef.detectChanges();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again.";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  onOpenModal(event: Event, company?: Company) {
    event.stopImmediatePropagation();

    const dialogConfig: any = {
      maxWidth: "600px",
      width: "600px",
      data: company,
    };

    const dialogRef = this.dialog.open(LeaveTypeModalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.updateLeaveType(result);
      }
    });
  }

  onDelete(event: Event, companyToDelete: Company) {
    event.stopImmediatePropagation();
    this.openConfirmDialog(companyToDelete);
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
  }

  addLeaveType() {
    if (this.leaveTypeForm.invalid) return;
    this.isLoading = true;
    this.alertMessage = null;

    let newCompany = this.leaveTypeForm.value;
    newCompany.regions = this.selectedRegions;
    this.leaveService.addLeaveType(newCompany).subscribe({
      next: () => {
        this.loadLeaveTypes();
        this.panelOpenState = !this.panelOpenState;
        this.isLoading = false;

        this.leaveTypeForm.value.phoneNumber = "";
        this.leaveTypeForm.reset({
          noticeDays: 0,
          requiresDocument: false,
          countsWeekends: false,
          isUnpaid: false,
          remindBeforeStart: false,
        });
        this.leaveTypeForm.markAsPristine();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  updateLeaveType(leaveType: LeaveType) {
    this.isLoading = true;
    this.leaveService.updateLeaveType(leaveType).subscribe({
      next: () => {
        this.isLoading = false;
        this.loadLeaveTypes();
        this.changeDetectorRef.detectChanges();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again.";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  /** Short list of a leave type's rules for the table */
  rulesSummary(leaveType: LeaveType): string {
    const rules = [
      leaveType.noticeDays ? `${leaveType.noticeDays} days' notice` : "",
      leaveType.requiresDocument ? "Document" : "",
      leaveType.countsWeekends ? "Weekends count" : "",
      leaveType.isUnpaid ? "Unpaid" : "",
      leaveType.remindBeforeStart ? "Reminder" : "",
    ].filter(Boolean);
    return rules.length ? rules.join(" · ") : "—";
  }

  closeAlert() {
    this.alertMessage = null;
  }

  openConfirmDialog(leaveToDelete: LeaveType): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete ${leaveToDelete.name}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.leaveService.deleteLeaveType(leaveToDelete.id!).subscribe({
          next: () => {
            this.dataSource = this.dataSource.filter(
              (leaveType) => leaveType.id !== leaveToDelete.id,
            );
            this.isLoading = false;
            this.changeDetectorRef.detectChanges();
          },
          error: (error) => {
            this.isLoading = false;
            this.alertMessage =
              error.message || "Something went wrong, please try again.";
            this.changeDetectorRef.detectChanges();
          },
        });
      }
    });
  }
}
