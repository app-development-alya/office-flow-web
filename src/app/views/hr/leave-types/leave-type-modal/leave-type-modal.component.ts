import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { CommonModule } from "@angular/common";
import { Component, inject, Inject, Optional } from "@angular/core";
import {
  FormGroup,
  FormControl,
  FormBuilder,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { MatButtonModule } from "@angular/material/button";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatChipsModule } from "@angular/material/chips";
import {
  MatDialogRef,
  MAT_DIALOG_DATA,
  MatDialogActions,
  MatDialogContent,
  MatDialogTitle,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { Observable, startWith, map } from "rxjs";
import { validateEmails } from "../../../../common/email.format";
import { Company } from "../../../../model/company";
import { LeaveType } from "../../../../model/leave-type";
import { Region } from "../../../../model/region";
import { CompanyModalComponent } from "../../../../views/companies/company-modal/company-modal.component";
import { RegionService } from "../../../../views/regions/region.service";

@Component({
  selector: "app-leave-type-modal",
  standalone: true,
  imports: [
    MatButtonModule,
    MatDialogActions,
    MatDialogTitle,
    MatDialogContent,
    MatInputModule,
    ReactiveFormsModule,
    CommonModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatCheckboxModule,
  ],
  templateUrl: "./leave-type-modal.component.html",
  styleUrl: "./leave-type-modal.component.scss",
})
export class LeaveTypeModalComponent {
  readonly dialogRef = inject(MatDialogRef<CompanyModalComponent>);
  leaveType?: LeaveType;
  leaveTypeForm: FormGroup;

  isLoading = false;
  alertMessage: string | null = null;
  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: LeaveType,
    private regionService: RegionService
  ) {
    this.leaveType = data;
    this.leaveTypeForm = this.fb.group({
      id: [this.leaveType.id],
      name: [this.leaveType.name, Validators.required],
      description: [this.leaveType.description, Validators.required],
      days: [this.leaveType.days, Validators.required],
      noticeDays: [this.leaveType.noticeDays ?? 0, [Validators.min(0)]],
      requiresDocument: [!!this.leaveType.requiresDocument],
      countsWeekends: [!!this.leaveType.countsWeekends],
      isUnpaid: [!!this.leaveType.isUnpaid],
      remindBeforeStart: [!!this.leaveType.remindBeforeStart],
    });
  }

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {
    let company = this.leaveTypeForm.value;
    this.dialogRef.close(company);
  }
}
