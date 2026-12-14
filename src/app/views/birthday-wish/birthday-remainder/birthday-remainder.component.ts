import { CommonModule, DatePipe, NgFor, NgIf } from "@angular/common";
import { Component } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { MatButton, MatButtonModule } from "@angular/material/button";
import { MatDialog } from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { AvatarComponent } from "@coreui/angular";
import { EmployeeService } from "../../employees/employee.service";
import { Employee } from "src/app/model/employe";
import { UserNotificationService } from "../../notifications/user-notification-service";
import { MessageService } from "../../message/message-service";

interface Birthday {
  firstName: string;
  lastName: string;
  employeeId: string;
  age?: number;
  imageUrl?: string;
  date?: Date;
  daysAway?: number;
  showInput?: boolean;
  message?: string;
  sending?: boolean;
}

@Component({
  selector: "app-birthday-remainder",
  standalone: true,
  imports: [
    CommonModule,
    DatePipe,
    FormsModule,
    MatIconModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatProgressSpinnerModule,
  ],
  templateUrl: "./birthday-remainder.component.html",
  styleUrl: "./birthday-remainder.component.scss",
})
export class BirthdayRemainderComponent {
  isOpen = false;
  todayBirthdays: Birthday[] = [];
  upcomingBirthdays: Birthday[] = [];
  todayCount = 0;

  employees: Employee[] = [];

  colors: string[] = [
    "#007bff",
    "#28a745",
    "#ffc107",
    "#dc3545",
    "#6f42c1",
    "#fd7e14",
    "#20c997",
  ];
  constructor(
    private employeeService: EmployeeService,
    private notificationManager: UserNotificationService,
    private messageService: MessageService
  ) {
    this.loadBirthdays();
  }

  togglePanel() {
    this.isOpen = !this.isOpen;
  }

  fallbackImg(name: string): string {
    return ``;
  }

  cancelWish(index: number, type: "today" | "upcoming") {
    const list =
      type === "today" ? this.todayBirthdays : this.upcomingBirthdays;
    list[index].showInput = false;
    list[index].message = "";
  }

  sendWish(birthday: Birthday) {
    birthday.sending = true;
    this.messageService
      .sendMessage(birthday.employeeId, birthday.message) // Now it is definitely a string[].
      .subscribe({
        next: () => {
          birthday.sending = false;
          birthday.showInput = false;
          birthday.message = "";
        },
        error: () => {
          birthday.sending = false;
        },
      });
  }

  private loadBirthdays() {
    this.employeeService.getBirthDays().subscribe({
      next: (response) => {
        const employees = (response.data || [])
          .filter((emp: Employee) => !emp.resignation && emp.birthday)
          .map((emp: Employee) => ({
            ...emp,
            birthday: new Date(emp.birthday!), // ensure valid date
          }));

        const now = new Date();
        const today = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate()
        );
        const weekLater = new Date(today);
        weekLater.setDate(today.getDate() + 6);

        this.todayBirthdays = [];
        this.upcomingBirthdays = [];

        employees.forEach((emp: any) => {
          const birthDate = new Date(emp.birthday!);
          const thisYearBirthday = new Date(
            now.getFullYear(),
            birthDate.getMonth(),
            birthDate.getDate()
          );

          // Handle Feb 29 → Mar 1 in non-leap years
          if (
            birthDate.getMonth() === 1 &&
            birthDate.getDate() === 29 &&
            !this.isLeapYear(now.getFullYear())
          ) {
            thisYearBirthday.setMonth(2, 1); // March 1
          }

          const isToday = this.isSameDay(thisYearBirthday, today);
          const isUpcoming =
            thisYearBirthday > today && thisYearBirthday <= weekLater;

          if (isToday || isUpcoming) {
            const daysAway = isToday
              ? 0
              : Math.ceil(
                  (thisYearBirthday.getTime() - today.getTime()) /
                    (1000 * 60 * 60 * 24)
                );
            const birthdayEntry: Birthday = {
              firstName: `${emp.firstName}`.trim(),
              lastName: `${emp.lastName}`.trim(),
              employeeId: emp.id,
              imageUrl: emp.imageUrl || this.fallbackImg(`${emp.firstName}`),
              date: thisYearBirthday,
              daysAway: daysAway,
              showInput: false,
              message: "",
              sending: false,
            };

            if (isToday) {
              this.todayBirthdays.push(birthdayEntry);
            } else {
              this.upcomingBirthdays.push(birthdayEntry);
            }
          }
        });

        this.todayCount = this.todayBirthdays.length;
      },
      error: (err) => {
        console.error("Failed to load birthdays:", err);
      },
    });
  }

  // Helper: Check if two dates are the same day
  private isSameDay(d1: Date, d2: Date): boolean {
    return (
      d1.getFullYear() === d2.getFullYear() &&
      d1.getMonth() === d2.getMonth() &&
      d1.getDate() === d2.getDate()
    );
  }

  // Helper: Leap year check
  private isLeapYear(year: number): boolean {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  getInitials(firstName?: string, lastName?: string): string {
    const f = firstName?.[0]?.toUpperCase() ?? "";
    const l = lastName?.[0]?.toUpperCase() ?? "";
    return f + l;
  }

  getBgColor(employeeId: string): string {
    const index = Math.abs(this.hashCode(employeeId)) % this.colors.length;
    return this.colors[index];
  }

  getTextColor(bgColor: string): string {
    const r = parseInt(bgColor.substr(1, 2), 16);
    const g = parseInt(bgColor.substr(3, 2), 16);
    const b = parseInt(bgColor.substr(5, 2), 16);

    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 125 ? "black" : "white";
  }

  hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return hash;
  }
}
