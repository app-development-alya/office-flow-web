import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  ViewChild,
} from "@angular/core";
import { MatIconModule } from "@angular/material/icon";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { Router } from "@angular/router";
import { UserNotification } from "../../../model/notification";
import { AuthService } from "../../auth/auth.service";
import { UserNotificationService } from "../user-notification-service";
import { User } from "../../../model/user";
import { MatTableModule } from "@angular/material/table";
import {
  BreadcrumbComponent,
  BreadcrumbItemComponent,
  ColComponent,
  ContainerComponent,
  RowComponent,
} from "@coreui/angular";
import {
  trigger,
  state,
  style,
  animate,
  transition,
} from "@angular/animations";
import { MatButtonModule } from "@angular/material/button";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
} from "@angular/material/autocomplete";
import { MatChipInputEvent, MatChipsModule } from "@angular/material/chips";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormFieldModule, MatLabel } from "@angular/material/form-field";
import { map, Observable, startWith } from "rxjs";
import { Employee } from "../../../model/employe";
import { NotificationsFilterRequest } from "../../../model/notifications-filter-request";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { EmployeeService } from "../../employees/employee.service";
import _ from "lodash";
import { MatSelectModule } from "@angular/material/select";
import {
  MatSlideToggleChange,
  MatSlideToggleModule,
} from "@angular/material/slide-toggle";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { timeAgo } from "../../../common/date.format";
import { MatDialog } from "@angular/material/dialog";
import { InvoiceModalComponent } from "../../invoice/invoice-modal/invoice-modal.component";
import { EmployeeMessageModalComponent } from "./employee-message-modal/employee-message-modal.component";

@Component({
  selector: "app-notifications",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatProgressBarModule,
    MatTableModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatButtonModule,
    MatIconModule,
    MatChipsModule,
    ReactiveFormsModule,
    CommonModule,
    MatAutocompleteModule,
    MatExpansionModule,
    MatLabel,
    MatFormFieldModule,
    MatSelectModule,
    MatSlideToggleModule,
    MatFormFieldModule,
    MatInputModule,
    MatPaginatorModule,
  ],
  templateUrl: "./employee.notifications.component.html",
  styleUrl: "./employee.notifications.component.scss",
  animations: [
    trigger("expandCollapse", [
      state(
        "collapsed",
        style({
          maxHeight: "28px",
          height: "28px",
          opacity: 1,
          overflow: "hidden",
        }),
      ),
      state(
        "expanded",
        style({
          height: "*",
          maxHeight: "500px",
          opacity: 1,
        }),
      ),
      transition("collapsed <=> expanded", [animate("300ms ease-in-out")]),
    ]),
  ],
})
export class EmployeeNotificationsComponent {
  displayedColumns: string[] = ["message"];
  isLoading = false;
  user?: User | null = null;
  dataSource: UserNotification[] = [];
  expandedRowId: number | null | undefined = null;
  readStatus?: number | undefined;
  isFilterPanelOpen = false;
  @ViewChild("employeeInput") employeeInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;

  filterForm: FormGroup;
  employees: Employee[] = [];
  filteredEmployees: Observable<Employee[]> = new Observable<Employee[]>();
  selectedEmployees: Employee[] = [];

  filter: NotificationsFilterRequest;
  currentFilter: NotificationsFilterRequest;
  alertMessage: string | null = null;

  get employeeInputControl(): FormControl {
    return this.filterForm?.get("employeeInput") as FormControl;
  }
  separatorKeysCodes: number[] = [ENTER, COMMA];
  totalPages = 0;
  page = 1;
  pageSize = 10;
  pageIndex = 0;
  totalCount = 0;
  dialog = inject(MatDialog);
  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private notificationService: UserNotificationService,
    private employeeService: EmployeeService,
  ) {
    this.user = authService.getUser();
    this.loadNotifications();
    this.getEmployees();
    this.filter = {
      employeesEmail: [],
      readStatus: undefined,
    };
    this.currentFilter = this.filter;

    this.filterForm = this.fb.group({
      employeeInput: [""],
      showUnreadOnly: "",
    });
  }

  loadNotifications() {
    this.isLoading = true;
    if (this.user) {
      this.notificationService
        .getAllEmployeeNotifications(
          this.selectedEmployees.map((employee) => employee.email!),
          this.readStatus,
          this.page,
          this.pageSize,
        )
        .subscribe({
          next: (notifications) => {
            this.isLoading = false;
            this.dataSource = notifications.notifications || [];
            this.totalPages = notifications.totalPages || 0;
            this.totalCount = notifications.totalCount || 0;
          },
          error: (error) => {
            this.isLoading = false;
          },
        });
    }
  }

  getEmployees() {
    this.isLoading = true;
    this.employeeService.getAllEmployees().subscribe({
      next: (employees) => {
        this.isLoading = false;
        this.employees = employees.data || [];
        this.filteredEmployees = this.employeeInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterEmployees(value)),
        );
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  updateNotificationStatus(notificationToUpdate: UserNotification) {
    this.expandedRowId =
      this.expandedRowId === notificationToUpdate.id
        ? null
        : notificationToUpdate.id;
  }

  isExpanded(notification: UserNotification) {
    return this.expandedRowId === notification.id ? "expanded" : "collapsed";
  }

  togglePanel() {
    this.isFilterPanelOpen = !this.isFilterPanelOpen;
  }

  private _filterEmployees(value: string | Employee): Employee[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (
      typeof value === "object" &&
      value !== null &&
      "firstName" in value
    ) {
      filterValue = `${(value as Employee).firstName} ${
        (value as Employee).lastName
      }`.toLowerCase();
    } else {
      filterValue = "";
    }

    return this.employees.filter((employee) =>
      `${employee.firstName} ${employee.lastName}`
        .toLowerCase()
        .includes(filterValue),
    );
  }

  removeEmployee(employee: Employee): void {
    const index = this.selectedEmployees.indexOf(employee);

    if (index >= 0) {
      this.selectedEmployees.splice(index, 1);
    }
    this.currentFilter = this.getCurrentFilterValues();
    if (this.selectedEmployees.length <= 0) {
      this.currentFilter.employeesEmail = [];
    }
  }

  selectEmployee(event: MatAutocompleteSelectedEvent): void {
    const selectedEmployee = this.employees.find(
      (employee) =>
        `${employee.firstName} ${employee.lastName}`.trim() ===
        event.option.viewValue.trim(),
    );
    if (
      selectedEmployee &&
      !this.selectedEmployees.includes(selectedEmployee)
    ) {
      this.selectedEmployees.push(selectedEmployee);
    }

    if (this.employeeInput && this.employeeInput.nativeElement) {
      this.employeeInputControl.setValue("");
      this.employeeInput.nativeElement.value = "";
      this.employeeInput?.nativeElement.blur();
      this.employeeInput?.nativeElement.focus();
    }
    this.currentFilter = this.getCurrentFilterValues();
  }

  getCurrentFilterValues(): NotificationsFilterRequest {
    const employees = this.selectedEmployees
      .map((employee) => employee.id)
      .filter((id) => id !== undefined) as string[];
    return {
      employeesEmail: employees,
      readStatus: this.readStatus,
    };
  }

  isFilterChanged(): boolean {
    return _.isEqual(this.currentFilter, this.filter);
  }

  clearFilter() {
    this.filterForm?.reset({
      employeeInput: "",
      showUnreadOnly: "",
    });

    this.selectedEmployees = [];
    this.readStatus = undefined;
    this.currentFilter = { ...this.filter };
  }

  applyFilter() {
    this.isFilterPanelOpen = false;
    this.loadNotifications();
  }

  hasUnreadFilterChanged(event: MatSlideToggleChange) {
    const isChecked = event.checked;
    this.readStatus = isChecked ? 0 : undefined;
    this.currentFilter = this.getCurrentFilterValues();
  }

  onPageChange(event?: PageEvent) {
    if (event) {
      if (this.pageSize !== event.pageSize) {
        this.pageSize = event.pageSize;
        this.page = 1;
        this.pageIndex = 0;
      } else {
        this.page = (event.pageIndex || 0) + 1;
        this.pageIndex = event.pageIndex || 0;
      }
      this.loadNotifications();
    }
  }

  getTimeAgo(createdAt?: string): string {
    return timeAgo(createdAt!);
  }

  async openSendMessagePanel() {
    const dialogConfig: any = {
      width: `75vh`,
      height: "60vh",
    };

    let dialogRef = this.dialog.open(
      EmployeeMessageModalComponent,
      dialogConfig,
    );
    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.loadNotifications();
      }
    });
  }

  getNotificationTitle(notification: UserNotification): string {
    switch (notification.type) {
      case "WORKASSIGNED":
        return "Work assigned to " + notification.assignee;
      default:
        if (notification.title) {
          return notification.title;
        }
    }
    return notification.type ?? "";
  }
}
