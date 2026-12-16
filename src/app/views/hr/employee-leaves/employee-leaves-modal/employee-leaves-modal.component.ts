import { CommonModule } from "@angular/common";
import { Component, inject, Inject, Optional } from "@angular/core";
import {
  FormGroup,
  FormBuilder,
  Validators,
  ReactiveFormsModule,
  AbstractControl,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatDatepickerModule } from "@angular/material/datepicker";
import {
  MAT_DIALOG_DATA,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatTableModule } from "@angular/material/table";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { endOfToday, startOfDay, startOfToday } from "date-fns";
import _ from "lodash";
import { NgxMatTimepickerModule } from "ngx-mat-timepicker";
import { LeaveService } from "../../leave-service";
import { LeaveType } from "../../../../model/leave-type";
import { Leave, LeaveRequest } from "../../../../model/leave";
import { Employee } from "../../../../model/employe";
import { MatIconModule } from "@angular/material/icon";

@Component({
  selector: "app-employee-leaves-modal",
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
  templateUrl: "./employee-leaves-modal.component.html",
  styleUrl: "./employee-leaves-modal.component.scss",
})
export class EmployeeLeavesModalComponent {
  readonly dialogRef = inject(MatDialogRef<EmployeeLeavesModalComponent>);
  leaveForm: FormGroup;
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
  leave?: Leave;
  selectedLeaveTypeId?: number;

  /** The chosen leave type, for its rules */
  get selectedLeaveType(): LeaveType | undefined {
    return this.dataSource.find((type) => type.id == this.selectedLeaveTypeId);
  }
  maxFileSize = 5 * 1024 * 1024; // 5MB
  selectedFile?: File;

  totalLeaveDays: number = 0;

  constructor(
    private fb: FormBuilder,
    private leaveService: LeaveService,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
  ) {
    this.employeeId = data.employee;
    this.isEdit = data.isEdit;
    this.leave = data.leave;

    let fromDate = this.isEdit
      ? new Date(this.leave?.startDate ?? endOfToday())
      : endOfToday();
    let toDate = this.isEdit
      ? new Date(this.leave?.endDate ?? endOfToday())
      : endOfToday();

    let fromDateFormatted = this.formatDate(fromDate);
    let fromTimeFormatted = this.formatTime(fromDate);

    let toDateFormatted = this.formatDate(toDate);
    let toTimeFormatted = this.formatTime(toDate);

    let numberOfDaysRaw = parseFloat(`${this.leave?.numberOfDays ?? 1}`) ?? 1;

    let numberOfDays =
      numberOfDaysRaw % 1 === 0
        ? numberOfDaysRaw.toFixed(0)
        : numberOfDaysRaw.toFixed(1);

    let reason = this.isEdit ? this.leave?.reason : "";

    this.leaveForm = this.fb.group({
      fromDate: [fromDateFormatted, Validators.required],
      fromTime: [
        this.isEdit ? fromTimeFormatted : this.minTime,
        [Validators.required],
      ],
      toDate: [toDateFormatted, Validators.required],
      toTime: [
        this.isEdit ? toTimeFormatted : this.maxTime,
        [Validators.required],
      ],
      days: [{ value: numberOfDays, disabled: false }],
      reason: [reason, Validators.required],
      leaveType: ["", Validators.required],
      document: [null, []], // Initialize without validator
    });

    this.leaveForm.get("days")?.valueChanges.subscribe((value) => {
      this.totalLeaveDays = value;
    });
  }

  ngOnInit() {
    this.loadLeaveTypes();
  }

  private formatDate(date: Date): string {
    return date.toISOString().split("T")[0];
  }

  formatTime(date: Date): string {
    return date.toTimeString().slice(0, 5); // 'HH:mm'
  }

  calculateLeaveDuration(): void {
    const fromDate = this.leaveForm.get("fromDate")?.value;
    const fromTime = this.padTime(this.fromTime);
    const toDate = this.leaveForm.get("toDate")?.value;
    const toTime = this.padTime(this.toTime);

    if (fromDate && fromTime && toDate && toTime) {
      try {
        const start = this.createDateObject(fromDate, fromTime);
        const end = this.createDateObject(toDate, toTime);

        this.startDateTime = start;
        this.endDateTime = end;
        if (end < start) {
          this.leaveForm.get("days")?.setValue(0, { emitEvent: false });
          return;
        }

        let totalDays = 0;
        const oneDayMs = 24 * 60 * 60 * 1000;

        // Calculate start and end portions
        const startPortion = start.getHours() < 13 ? 1 : 0.5; // Full day if before 1 PM
        const endPortion = end.getHours() >= 13 ? 1 : 0.5; // Full day if after 1 PM

        // Calculate full days between dates (excluding start/end days)
        const startNextDay = new Date(start);
        startNextDay.setDate(start.getDate() + 1);
        startNextDay.setHours(0, 0, 0, 0); // Midnight of next day

        const endDayStart = new Date(end);
        endDayStart.setHours(0, 0, 0, 0); // Midnight of end day

        const fullDaysBetween = Math.max(
          0,
          Math.floor(
            (endDayStart.getTime() - startNextDay.getTime()) / oneDayMs,
          ),
        );

        // **Fixed Calculation for Same-Day Leave**
        if (start.toDateString() === end.toDateString()) {
          if (start.getHours() < 13 && end.getHours() >= 13) {
            totalDays = 1; // Full day leave
          } else {
            totalDays = 0.5; // Half day leave
          }
        } else {
          totalDays = startPortion + endPortion + fullDaysBetween;
        }

        this.leaveForm.get("days")?.setValue(totalDays, { emitEvent: false });
      } catch (error) {
        console.error("Invalid date/time calculation:", error);
        this.leaveForm.get("days")?.setValue(0, { emitEvent: false });
      }
    }
  }

  private padTime(time: string): string {
    return time.replace(/^(\d{1}):/, "0$1:").replace(/:(\d{1})$/, ":0$1");
  }

  private createDateObject(dateString: string, timeString: string): Date {
    const [hours, minutes] = timeString.split(":").map(Number);
    const date = new Date(dateString);
    date.setHours(hours, minutes, 0, 0);
    return date;
  }

  onToTimeSet(event: any): void {
    this.toTime = event;
    this.calculateLeaveDuration();
  }

  onFromTimeSet(event: any): void {
    this.fromTime = event;
    this.calculateLeaveDuration();
  }

  loadLeaveTypes() {
    this.isLoading = true;
    this.leaveService.getLeaveTypes().subscribe({
      next: (leaveTypes) => {
        this.isLoading = false;
        this.dataSource = leaveTypes || [];
        let leaveType = this.dataSource.find(
          (type) => type.id == this.leave?.leaveTypeId,
        );
        if (leaveType) {
          this.leaveForm.patchValue({
            leaveType: leaveType,
          });
          this.selectedLeaveTypeId = this.leave?.leaveTypeId;
        }
      },
      error: (error) => {
        this.isLoading = false;
      },
    });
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

  onLeaveTypeChange() {
    const selectedLeaveType = this.leaveForm.get("leaveType")?.value;
    this.selectedLeaveTypeId = selectedLeaveType?.id;
    const noticeDays = Number(selectedLeaveType?.noticeDays) || 0;
    if (noticeDays > 0) {
      // Leave that needs notice starts after the notice period
      const firstAllowedDay = this.getInitialFromDate(noticeDays);
      this.leaveForm.patchValue({
        fromDate: firstAllowedDay,
        toDate: firstAllowedDay,
      });

      // Add date validator
      const minDate = new Date();
      minDate.setDate(minDate.getDate() + noticeDays);

      this.leaveForm
        .get("fromDate")
        ?.setValidators([Validators.required, this.dateValidator(minDate)]);
      this.leaveForm
        .get("toDate")
        ?.setValidators([Validators.required, this.dateValidator(minDate)]);
    } else {
      // For other leave types, reset to today and remove restrictions
      const today = this.formatDate(new Date());
      this.leaveForm.patchValue({
        fromDate: today,
        toDate: today,
      });

      this.leaveForm.get("fromDate")?.setValidators([Validators.required]);
      this.leaveForm.get("toDate")?.setValidators([Validators.required]);
    }

    this.leaveForm.get("fromDate")?.updateValueAndValidity();
    this.leaveForm.get("toDate")?.updateValueAndValidity();
    this.calculateLeaveDuration();
  }

  dateValidator(minDate: Date) {
    return (control: AbstractControl): { [key: string]: any } | null => {
      const selectedDate = new Date(control.value);
      return selectedDate >= minDate
        ? null
        : { minDate: { value: control.value } };
    };
  }

  /** First day that satisfies the notice period (the validator compares with now, so add one day) */
  private getInitialFromDate(noticeDays: number): string {
    const today = new Date();
    const firstAllowedDay = new Date(today);
    firstAllowedDay.setDate(today.getDate() + noticeDays + 1);
    return this.formatDate(firstAllowedDay);
  }

  onSubmit() {
    this.alertMessage = null;
    let leaveRequest = {} as LeaveRequest;

    leaveRequest.startDate = this.startDateTime.toISOString();
    leaveRequest.endDate = this.endDateTime.toISOString();
    leaveRequest.reason = this.leaveForm.value.reason;
    leaveRequest.leaveTypeId = this.leaveForm.value.leaveType.id;
    leaveRequest.numberOfDays = this.leaveForm.value.days;
    leaveRequest.employeeId = this.employeeId;

    if (Number(leaveRequest?.numberOfDays ?? 0) <= 0) {
      this.alertMessage = `Invalid date selection. Please select a valid date range.`;
      return;
    }

    this.isLoading = true;
    if (this.selectedLeaveType?.requiresDocument) {
      leaveRequest.file = this.selectedFile;
    }

    if (this.isEdit) {
      leaveRequest.id = this.leave?.id;
      this.leaveService.editLeave(leaveRequest).subscribe({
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
      this.leaveService.addLeave(leaveRequest).subscribe({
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

  closeAlert() {
    this.alertMessage = null;
  }

  onCancel() {
    this.dialogRef.close(false);
  }
}
