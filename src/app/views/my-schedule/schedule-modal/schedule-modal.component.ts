import { Component, inject, Inject, Optional } from "@angular/core";
import {
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from "@angular/material/dialog";
import { MatInputModule } from "@angular/material/input";
import { MatButtonModule } from "@angular/material/button";
import { MAT_DIALOG_DATA } from "@angular/material/dialog";
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import { ReactiveFormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { MatAutocompleteModule } from "@angular/material/autocomplete";

import { MatChipsModule } from "@angular/material/chips";
import { MatIconModule } from "@angular/material/icon";
import { MatSelectModule } from "@angular/material/select";
import { Schedule } from "../../../model/schedule";

@Component({
  selector: "app-company-modal",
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
  ],
  templateUrl: "./schedule-modal.component.html",
  styleUrl: "./schedule-modal.component.scss",
})
export class ScheduleModalComponent {
  readonly dialogRef = inject(MatDialogRef<ScheduleModalComponent>);
  schedule?: Schedule;
  scheduleForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: Schedule
  ) {
    this.schedule = data;
    this.scheduleForm = this.fb.group({
      id: [this.schedule.id],
      timeSpend: [
        "",
        [Validators.required, Validators.pattern("^([0-9]+h)?([0-9]+m)?$")],
      ],
      remarks: [this.schedule.remarks],
    });
  }

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {
    let schedule = this.scheduleForm.value;
    this.dialogRef.close(schedule);
  }
}
