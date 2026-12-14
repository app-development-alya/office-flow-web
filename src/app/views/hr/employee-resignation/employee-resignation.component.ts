import { HttpClient, HttpEventType } from "@angular/common/http";
import { Component, inject } from "@angular/core";
import {
  Validators,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
} from "@angular/forms";
import { EmployeeService } from "../../employees/employee.service";
import { Resignation, ResignationRequest } from "../../../model/resignation";
import { NgIf, CommonModule } from "@angular/common";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatChipsModule } from "@angular/material/chips";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatGridListModule } from "@angular/material/grid-list";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { MatTabsModule } from "@angular/material/tabs";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { MatDialog } from "@angular/material/dialog";
import { Company } from "../../../model/company";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { addDays, startOfToday } from "date-fns";

@Component({
  selector: "app-employee-resignation",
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
    MatGridListModule,
    MatSelectModule,
    MatExpansionModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    ReactiveFormsModule,
    CommonModule,
    MatAutocompleteModule,
    MatPaginatorModule,
    MatCheckboxModule,
    MatTabsModule,
    MatChipsModule,
  ],
  templateUrl: "./employee-resignation.component.html",
  styleUrl: "./employee-resignation.component.scss",
})
export class EmployeeResignationComponent {
  dialog = inject(MatDialog);
  isLoading = false;
  alertMessage: string | null = null;
  requestForm: FormGroup;
  resignation?: Resignation;
  isEditing = false;
  maxFileSize = 5 * 1024 * 1024; // 5MB
  selectedFile?: File;
  uploadProgress: number = 0;
  isDownloding = false;
  constructor(
    private fb: FormBuilder,
    private http: HttpClient,
    private employeeService: EmployeeService,
  ) {
    const resignationDate = addDays(new Date(startOfToday()), 1);
    const lastWorkingDate = addDays(new Date(resignationDate), 30);

    this.requestForm = this.fb.group({
      id: [null],
      resignationDate: [resignationDate, Validators.required],
      lastWorkingDate: [lastWorkingDate, Validators.required],
      reason: ["", Validators.required],
      notes: [""],
      document: [null, []], // Initialize without validator
    });

    this.requestForm
      .get("resignationDate")
      ?.valueChanges.subscribe((resignationDate) => {
        if (resignationDate) {
          const lastWorkingDate = addDays(new Date(resignationDate), 29);
          this.requestForm
            .get("lastWorkingDate")
            ?.setValue(lastWorkingDate, { emitEvent: false });
        } else {
          this.requestForm
            .get("lastWorkingDate")
            ?.setValue(null, { emitEvent: false });
        }
      });
  }

  ngOnInit() {
    this.loadResignation();
  }

  loadResignation() {
    this.isLoading = true;
    this.employeeService.getResignationOfEmployee().subscribe({
      next: (resignations) => {
        if (resignations?.data?.length && resignations?.data?.length > 0) {
          this.resignation = resignations?.data[0];
        }
        if (this.resignation) {
          let resignationDateString = this.resignation
            .resignationDate as string;
          let lastWorkingDateString = this.resignation
            .resignationDate as string;
          let resignationDate = new Date(resignationDateString);
          let lastWorkingDate = new Date(lastWorkingDateString);
          this.requestForm.patchValue({
            ...this.resignation,
            resignationDate: resignationDate,
            lastWorkingDate: lastWorkingDate,
          });
        }
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.showAlert(
          error.message || "Something went wrong, please try again later",
        );
      },
    });
  }

  submitRequest() {
    if (this.requestForm.invalid) return;
    const request: ResignationRequest = {
      ...this.requestForm.value,
      resignationDate: this.requestForm.value.resignationDate?.toISOString(),
      lastWorkingDate: this.requestForm.value.lastWorkingDate?.toISOString(),
    };

    if (this.selectedFile) {
      request.file = this.selectedFile;
    }

    const operation = this.resignation
      ? this.employeeService.editResignation(request)
      : this.employeeService.createResignation(request);

    operation.subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          this.uploadProgress = Math.round((event.loaded / event.total) * 100);
        }
      },
      complete: () => {
        this.uploadProgress = 0;
        this.showAlert("Resignation request processed successfully");
        this.isEditing = false;
        this.loadResignation();
      },
      error: (error) => {
        this.uploadProgress = 0;
        this.isLoading = false;
        this.showAlert(
          error.message || "Something went wrong, please try again later",
        );
      },
    });
  }

  downloadFile() {
    this.isDownloding = true;
    this.employeeService
      .fetchDocumentUrlForResignation(this.resignation?.id)
      .subscribe({
        next: (url) => {
          this.isDownloding = false;
          this.downloadFileFromURL(url.url);
        },
        error: (error) => {
          this.isDownloding = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  downloadFileFromURL(url: string) {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.click();
  }

  startEditing() {
    this.isEditing = true;
  }

  cancelEditing() {
    this.isEditing = false;
    if (this.resignation) {
      this.requestForm.patchValue({
        ...this.resignation,
        resignationDate: this.resignation.resignationDate,
        lastWorkingDate: this.resignation.lastWorkingDate,
      });
    }
  }

  deleteRequest(): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to cancel your resignation request?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.employeeService.deleteResignation(this.resignation?.id).subscribe({
          next: () => {
            this.isLoading = false;
            this.resignation = undefined;
            this.requestForm.reset();
            this.showAlert("Resignation request cancelled successfully");
          },
          error: (error) => {
            this.isLoading = false;
            this.showAlert(
              error.message || "Something went wrong, please try again later",
            );
          },
        });
      }
    });
  }

  private showAlert(message: string) {
    this.alertMessage = message;
    setTimeout(() => (this.alertMessage = null), 3000);
  }

  onFileSelect(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];

      if (file.size > this.maxFileSize) {
        this.alertMessage = "File size exceeds 5MB limit";
        return;
      }

      if (!["application/pdf", "image/jpeg", "image/png"].includes(file.type)) {
        this.alertMessage = "Only PDF, JPG, and PNG files are allowed";
        return;
      }

      this.selectedFile = file;
    }
  }

  compareFromAndToDates() {
    const fromDate = this.requestForm.get("resignationDate")?.value;
    const toDate = this.requestForm.get("lastWorkingDate")?.value;

    const isFromAndToDateValid =
      !fromDate || !toDate || new Date(fromDate) <= new Date(toDate);

    if (!isFromAndToDateValid) {
      this.requestForm.get("resignationDate")?.setErrors({ dateInvalid: true });
      this.requestForm.get("lastWorkingDate")?.setErrors({ dateInvalid: true });
    } else {
      this.requestForm.get("resignationDate")?.setErrors(null);
      this.requestForm.get("lastWorkingDate")?.setErrors(null);
    }
  }
}
