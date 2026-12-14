import { CommonModule } from "@angular/common";
import { Component, inject, Inject, Optional } from "@angular/core";
import { FormBuilder, ReactiveFormsModule } from "@angular/forms";
import { MatAutocompleteModule } from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import {
  MatDialogActions,
  MatDialogTitle,
  MAT_DIALOG_DATA,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { CompanyModalComponent } from "../../../companies/company-modal/company-modal.component";
import { EmployeeService } from "../../../../../app/views/employees/employee.service";
import { Resignation } from "../../../../../app/model/resignation";

@Component({
  selector: "app-resignation-request-modal",
  standalone: true,
  imports: [
    MatButtonModule,
    MatDialogActions,
    MatDialogTitle,
    MatInputModule,
    ReactiveFormsModule,
    CommonModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatProgressBarModule,
    MatTableModule,
  ],
  templateUrl: "./resignation-request-modal.component.html",
  styleUrl: "./resignation-request-modal.component.scss",
})
export class ResignationRequestModalComponent {
  readonly dialogRef = inject(MatDialogRef<CompanyModalComponent>);
  resignation: Resignation;

  isLoading = false;
  alertMessage: string | null = null;

  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: Resignation,
    private employeeService: EmployeeService,
  ) {
    this.resignation = data;
  }

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {}

  onApprove() {
    this.isLoading = true;
    this.employeeService
      .updateResignationStatus("approved", this.resignation.id)
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.dialogRef.close(true);
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong, please try again later";
        },
      });
  }

  onReject() {
    this.isLoading = true;
    this.employeeService
      .updateResignationStatus("rejected", this.resignation.id)
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.dialogRef.close(true);
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong, please try again later";
        },
      });
  }

  downloadFile() {
    this.isLoading = true;
    this.employeeService
      .fetchDocumentUrlForResignation(this.resignation?.id)
      .subscribe({
        next: (url) => {
          this.isLoading = false;
          this.downloadFileFromURL(url.url);
        },
        error: (error) => {
          this.isLoading = false;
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

  onClose() {
    this.dialogRef.close(false);
  }
}
