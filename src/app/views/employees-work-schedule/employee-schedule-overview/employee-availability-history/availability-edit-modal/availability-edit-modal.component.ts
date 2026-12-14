import { CommonModule } from "@angular/common";
import { Component, inject, Inject, Optional } from "@angular/core";
import {
  ReactiveFormsModule,
  FormGroup,
  FormBuilder,
  Validators,
  AbstractControl,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatDatepickerModule } from "@angular/material/datepicker";
import {
  MatDialogTitle,
  MatDialogRef,
  MAT_DIALOG_DATA,
} from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatTableModule } from "@angular/material/table";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { endOfToday } from "date-fns";
import { NgxMatTimepickerModule } from "ngx-mat-timepicker";
import { Availability } from "../../../../../../app/model/employe";
import { EmployeeService } from "../../../../../../app/views/employees/employee.service";
import { EmployeeLeavesModalComponent } from "../../../../../../app/views/hr/employee-leaves/employee-leaves-modal/employee-leaves-modal.component";

@Component({
  selector: "app-availability-edit-modal",
  standalone: true,
  imports: [
    MatInputModule,
    MatButtonModule,
    ReactiveFormsModule,
    MatProgressBarModule,
    CommonModule,
    MatTableModule,
    MatDatepickerModule,
    MatSlideToggleModule,
    MatExpansionModule,
    MatCardModule,
    NgbAlertModule,
    MatDialogTitle,
    MatSelectModule,
    MatCheckboxModule,
    NgxMatTimepickerModule,
    MatIconModule,
  ],
  templateUrl: "./availability-edit-modal.component.html",
  styleUrl: "./availability-edit-modal.component.scss",
})
export class AvailabilityEditModalComponent {
  readonly dialogRef = inject(MatDialogRef<AvailabilityEditModalComponent>);

  leaveForm: FormGroup;
  isLoading = false;
  alertMessage: string | null = null;

  availability: Availability;

  // Default business hours (Dubai time)
  minTime = "07:00 AM";
  maxTime = "07:30 PM";

  constructor(
    private fb: FormBuilder,
    private employeeService: EmployeeService,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
  ) {
    this.availability = data.availability;

    // Initialize form with existing values or defaults
    let fromTime = "08:00 AM";
    let toTime = "06:30 PM";

    if (this.availability?.startTime) {
      fromTime = new Date(this.availability.startTime)
        .toTimeString()
        .slice(0, 5);
    }
    if (this.availability?.endTime) {
      toTime = new Date(this.availability.endTime).toTimeString().slice(0, 5);
    }

    this.leaveForm = this.fb.group({
      fromTime: [fromTime, Validators.required],
      toTime: [toTime, Validators.required],
    });
  }

  // Time picker callbacks
  onFromTimeSet(event: string): void {
    this.leaveForm.patchValue({ fromTime: event });
  }

  onToTimeSet(event: string): void {
    this.leaveForm.patchValue({ toTime: event });
  }

  onSubmit() {
    this.alertMessage = null;

    if (this.leaveForm.invalid) {
      this.alertMessage = "Please select both From and To time";
      return;
    }

    this.isLoading = true;

    const selectedDate = new Date(this.availability?.startTime || Date.now());
    const dateStr = selectedDate.toISOString().split("T")[0]; // YYYY-MM-DD

    const startDateTime = this.parse12HourTime(
      dateStr,
      this.leaveForm.value.fromTime,
    );
    const endDateTime = this.parse12HourTime(
      dateStr,
      this.leaveForm.value.toTime,
    );

    console.log("Updating availability with:", {
      id: this.availability?.id,
      startTime: startDateTime,
      endTime: endDateTime,
    });

    this.employeeService
      .updateEmployeeStatusLog(
        this.availability?.id,
        startDateTime,
        endDateTime,
      )
      .subscribe({
        next: () => {
          this.isLoading = false;
          this.dialogRef.close(true);
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Failed to update availability record";
        },
      });
  }

  closeAlert() {
    this.alertMessage = null;
  }

  private parse12HourTime(dateStr: string, time12: string): Date {
    // time12 example: "06:30 PM" or "08:00 AM"
    const [timePart, period] = time12.split(" ");
    let [hours, minutes] = timePart.split(":").map(Number);

    if (period?.toUpperCase() === "PM" && hours !== 12) {
      hours += 12;
    } else if (period?.toUpperCase() === "AM" && hours === 12) {
      hours = 0;
    }

    return new Date(
      `${dateStr}T${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:00`,
    );
  }
}
