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
import { Leave, LeaveRequest } from "src/app/model/leave";
import { LeaveType } from "src/app/model/leave-type";
import { EmployeeLeavesModalComponent } from "../../employee-leaves/employee-leaves-modal/employee-leaves-modal.component";
import { LeaveService } from "../../leave-service";
import { Holiday, HolidayRequest } from "src/app/model/holiday";
import { HolidayService } from "../holiday-service";
import { validate } from "uuid";

@Component({
  selector: "app-holiday-modal",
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
  templateUrl: "./holiday-modal.component.html",
  styleUrl: "./holiday-modal.component.scss",
})
export class HolidayModalComponent {
  readonly dialogRef = inject(MatDialogRef<EmployeeLeavesModalComponent>);
  holidayForm: FormGroup;
  minTime: string = "08:30";
  maxTime: string = "18:00";
  fromTime = "08:30";
  toTime = "18:00";
  isLoading = false;
  dataSource: LeaveType[] = [];
  startDateTime: Date = endOfToday();
  endDateTime: Date = endOfToday();
  employeeId?: string;
  alertMessage: string | null = null;
  isEdit = false;
  holiday?: Holiday;
  selectedLeaveTypeId?: number;
  maxFileSize = 5 * 1024 * 1024; // 5MB
  selectedFile?: File;

  totalLeaveDays: number = 0;
  isFromAndToDateValid = true;

  constructor(
    private fb: FormBuilder,
    private holidayService: HolidayService,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
  ) {
    this.employeeId = data.employee;
    this.isEdit = data.isEdit;
    this.holiday = data.holiday;

    let fromDate = this.isEdit
      ? new Date(this.holiday?.startDate ?? endOfToday())
      : endOfToday();
    let toDate = this.isEdit
      ? new Date(this.holiday?.endDate ?? endOfToday())
      : endOfToday();

    let fromDateFormatted = this.formatDate(fromDate);
    let toDateFormatted = this.formatDate(toDate);
    let numberOfDaysRaw = parseFloat(`${this.holiday?.numberOfDays ?? 1}`) ?? 1;

    let numberOfDays =
      numberOfDaysRaw % 1 === 0
        ? numberOfDaysRaw.toFixed(0)
        : numberOfDaysRaw.toFixed(1);

    let name = this.isEdit ? this.holiday?.name : "";
    let description = this.isEdit ? this.holiday?.description : "";

    this.holidayForm = this.fb.group({
      fromDate: [fromDateFormatted, Validators.required],
      toDate: [toDateFormatted, Validators.required],
      days: [{ value: numberOfDays, disabled: false }],
      name: [name, Validators.required],
      description: [description],
    });

    this.holidayForm.get("days")?.valueChanges.subscribe((value) => {
      this.totalLeaveDays = value;
    });
  }

  ngOnInit() {}

  private formatDate(date: Date): string {
    return date.toISOString().split("T")[0];
  }

  formatTime(date: Date): string {
    return date.toTimeString().slice(0, 5); // 'HH:mm'
  }

  calculateLeaveDuration(): void {
    const fromDate = this.holidayForm.get("fromDate")?.value;
    const toDate = this.holidayForm.get("toDate")?.value;
    this.compareFromAndToDates();
    if (fromDate && toDate) {
      try {
        const start = new Date(fromDate);
        const end = new Date(toDate);

        // Strip time component to 00:00:00 for both dates
        start.setHours(0, 0, 0, 0);
        end.setHours(0, 0, 0, 0);

        this.startDateTime = start;
        this.endDateTime = end;

        if (end < start) {
          this.holidayForm.get("days")?.setValue(0, { emitEvent: false });
          return;
        }

        const oneDayMs = 24 * 60 * 60 * 1000;
        const diffMs = end.getTime() - start.getTime();
        const totalDays = Math.floor(diffMs / oneDayMs) + 1;

        this.holidayForm.get("days")?.setValue(totalDays, { emitEvent: false });
      } catch (error) {
        console.error("Invalid date calculation:", error);
        this.holidayForm.get("days")?.setValue(0, { emitEvent: false });
      }
    }
  }

  onSubmit() {
    this.alertMessage = null;
    let holidayRequest = {} as HolidayRequest;

    holidayRequest.startDate = this.startDateTime.toISOString();
    holidayRequest.endDate = this.endDateTime.toISOString();
    holidayRequest.name = this.holidayForm.value.name;
    holidayRequest.description = this.holidayForm.value.description;

    this.isLoading = true;

    if (this.isEdit) {
      holidayRequest.id = this.holiday?.id;
      this.holidayService.editHoliday(holidayRequest).subscribe({
        next: () => {},
        complete: () => {
          this.isLoading = false;
          this.dialogRef.close(true);
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
    } else {
      this.holidayService.addHoliday(holidayRequest).subscribe({
        next: () => {},
        complete: () => {
          this.isLoading = false;
          this.dialogRef.close(true);
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
    }
  }

  compareFromAndToDates() {
    const fromDate = this.holidayForm.get("fromDate")?.value;
    const toDate = this.holidayForm.get("toDate")?.value;

    this.isFromAndToDateValid =
      !fromDate || !toDate || new Date(fromDate) <= new Date(toDate);

    if (!this.isFromAndToDateValid) {
      this.holidayForm.get("fromDate")?.setErrors({ dateInvalid: true });
      this.holidayForm.get("toDate")?.setErrors({ dateInvalid: true });
    } else {
      this.holidayForm.get("fromDate")?.setErrors(null);
      this.holidayForm.get("toDate")?.setErrors(null);
    }
  }

  onCancel() {
    this.dialogRef.close(false);
  }

  closeAlert() {
    this.alertMessage = null;
  }
}
