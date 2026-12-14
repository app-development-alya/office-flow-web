import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { CommonModule } from "@angular/common";
import {
  Component,
  ElementRef,
  inject,
  Inject,
  Optional,
  ViewChild,
  QueryList,
  ViewChildren,
} from "@angular/core";
import {
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  FormBuilder,
  Validators,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteTrigger,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { MatButtonModule, MatIconButton } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import { MatDatepickerModule } from "@angular/material/datepicker";
import {
  MatDialogRef,
  MAT_DIALOG_DATA,
  MatDialogModule,
} from "@angular/material/dialog";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Observable, startWith, map, Subscription } from "rxjs";
import { AuthService } from "../auth/auth.service";
import { EmployeeService } from "../employees/employee.service";
import { ReceiptModalComponent } from "../invoice/receipt-modal/receipt-modal.component";
import { MessageService } from "./message-service";
import { Message } from "../../model/message-response";

import { Pagination } from "../../model/company-service";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { EventBusService } from "../../common/event-bus-service";
import { MessageUser } from "../../model/message-user";
import { SipService } from "src/app/common/services/sip-service";

@Component({
  selector: "app-message",
  standalone: true,
  imports: [
    MatButtonModule,
    MatInputModule,
    ReactiveFormsModule,
    CommonModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatDatepickerModule,
    MatProgressBarModule,
    NgbAlertModule,
    MatDialogModule,
    MatProgressSpinnerModule,
    MatIconButton,
  ],
  templateUrl: "./message.component.html",
  styleUrls: ["./message.component.scss"],
})
export class MessageComponent {
  @ViewChild("scrollMe") private messagesContainer!: ElementRef;
  @ViewChildren("employeeItem") employeeItems!: QueryList<ElementRef>;

  readonly dialogRef = inject(MatDialogRef<ReceiptModalComponent>);

  messageForm: FormGroup;
  selectedEmployee?: MessageUser | null = null;
  employees: MessageUser[] = [];
  filteredEmployees: Observable<MessageUser[]> = new Observable<
    MessageUser[]
  >();
  selectedEmployees: MessageUser[] = [];

  separatorKeysCodes: number[] = [ENTER, COMMA];

  isLoading = false;
  isEmployeesLoading = false;
  isMessagesLoading = false;
  isLoadingMore = false;
  alertMessage: string | null = null;

  messages: Message[] = [];
  loggedInUserId: string = "";
  defaultAvatar = "../../../assets/images/avatars/avatar.png";

  pagination: Pagination = {
    currentPage: 1,
    pageSize: 10,
    totalPages: 0,
    totalRecords: 0,
  };
  hasMoreMessages = true;

  role: string | null = null;
  isSendingMessage = false;
  private messagesSub?: Subscription;

  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private employeeService: EmployeeService,
    private authService: AuthService,
    private messageService: MessageService,
    private eventBus: EventBusService,
    public sip: SipService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.loggedInUserId = this.authService.getUser()?.id || "";

    this.messageForm = this.fb.group({
      message: ["", Validators.required],
      participantsInput: new FormControl({ value: "", disabled: false }),
    });

    this.filteredEmployees = this.participantsInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterEmployees(value)),
    );

    this.loadEmployees();
  }

  ngOnDestroy() {
    this.messagesSub?.unsubscribe();
  }

  get participantsInputControl(): FormControl {
    return this.messageForm?.get("participantsInput") as FormControl;
  }

  private _filterEmployees(value: string | MessageUser): MessageUser[] {
    let filterValue: string;
    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (
      typeof value === "object" &&
      value !== null &&
      "firstName" in value
    ) {
      filterValue = `${(value as MessageUser).firstName} ${
        (value as MessageUser).lastName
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

  loadEmployees() {
    this.isEmployeesLoading = true;
    this.messageService.getEmployees().subscribe({
      next: (res) => {
        this.isEmployeesLoading = false;
        this.employees = res.data || [];
        this.filteredEmployees =
          this.participantsInputControl.valueChanges.pipe(
            startWith(""),
            map((value) => this._filterEmployees(value)),
          );
      },
      error: () => {
        this.isEmployeesLoading = false;
      },
    });
  }

  onSendMessage() {
    const receiver = this.selectedEmployee; // capture who we're sending to
    if (!receiver) return;
    const msg = this.messageForm.get("message")?.value?.trim();
    if (!msg) return;

    this.isLoading = true;
    this.isSendingMessage = true;
    this.messageService.sendMessage(receiver.id, msg).subscribe({
      next: () => {
        this.isLoading = false;
        this.isSendingMessage = false;

        // Only append if the user is still looking at that chat
        if (this.selectedEmployee?.id !== receiver.id) return;

        this.messageForm.patchValue({ message: "" });
        this.messages = [
          ...this.messages,
          {
            senderId: this.loggedInUserId,
            receiverId: receiver.id,
            message: msg,
            createdAt: new Date().toISOString(),
          },
        ];
        setTimeout(() => this.scrollToBottom(), 50);
      },
      error: () => {
        this.isLoading = false;
        this.isSendingMessage = false;
        this.alertMessage = "Something went wrong. Please try again later";
      },
    });
  }

  scrollToBottom() {
    if (this.messagesContainer) {
      const container = this.messagesContainer.nativeElement;
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
    }
  }

  getScrollHeight(): number {
    return this.messagesContainer?.nativeElement.scrollHeight || 0;
  }

  retainScroll(previousHeight: number) {
    if (this.messagesContainer) {
      const container = this.messagesContainer.nativeElement;
      container.scrollTop = container.scrollHeight - previousHeight;
    }
  }

  sendMessageCountEvent(): void {
    this.eventBus.emit({ type: "UPDATE_MESSAGE_COUNT" });
  }

  getMessageAvatar(msg: Message): string {
    if (msg.senderId === this.loggedInUserId)
      return this.authService.getUser()?.imageUrl || this.defaultAvatar;
    return this.selectedEmployee?.imageUrl || this.defaultAvatar;
  }

  closeAlert() {
    this.alertMessage = null;
  }
  callSelected() {
    const ext = this.sip.extensionFor(this.selectedEmployee?.id);
    if (ext) this.sip.call(ext);
  }

  onEnter(event: Event) {
    const e = event as KeyboardEvent;
    if (e.shiftKey) return;
    e.preventDefault();
    this.onSendMessage();
  }

  get canCall(): boolean {
    return (
      !!this.selectedEmployee &&
      this.sip.isReady() &&
      !!this.sip.extensionFor(this.selectedEmployee.id)
    );
  }

  selectChatEmployee(employee: MessageUser) {
    if (!employee) return;
    if (this.selectedEmployee?.id === employee.id) return;

    // Cancel any in-flight request for the previous user
    this.messagesSub?.unsubscribe();

    employee.unreadCount = 0;
    this.selectedEmployee = employee;

    // Reset chat state. hasMoreMessages stays false until page 1 arrives.
    this.messages = [];
    this.pagination = {
      currentPage: 1,
      pageSize: this.pagination.pageSize,
      totalPages: 0,
      totalRecords: 0,
    };
    this.hasMoreMessages = false;
    this.isLoadingMore = false;

    this.loadMessagesForEmployee(employee.id, 1, true);

    setTimeout(() => {
      const itemRef = this.employeeItems.find(
        (el) =>
          (el.nativeElement as HTMLElement).getAttribute("data-emp-id") ===
          employee.id,
      );
      itemRef?.nativeElement.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }, 50);
  }

  loadMessagesForEmployee(
    employeeId: string | undefined,
    page: number = 1,
    scrollToEnd: boolean = false,
  ) {
    if (!employeeId) return;

    this.isMessagesLoading = page === 1;
    this.isLoadingMore = page > 1;

    this.messagesSub = this.messageService
      .getMessages(employeeId, page, this.pagination.pageSize)
      .subscribe({
        next: (res) => {
          // Drop responses for a user that is no longer selected
          if (this.selectedEmployee?.id !== employeeId) return;

          const oldHeight = this.getScrollHeight();

          this.messages = [...(res.messages || []), ...this.messages];
          this.pagination = res.pagination || {
            ...this.pagination,
            currentPage: page,
          };

          const currentPage = this.pagination.currentPage || page;
          const totalPages = this.pagination.totalPages || 0;
          this.hasMoreMessages = currentPage < totalPages;

          this.isMessagesLoading = false;
          this.isLoadingMore = false;

          if (page === 1 || scrollToEnd) {
            setTimeout(() => this.scrollToBottom(), 50);
            this.sendMessageCountEvent();
          } else {
            setTimeout(() => this.retainScroll(oldHeight), 10);
          }
        },
        error: () => {
          if (this.selectedEmployee?.id !== employeeId) return;
          this.isMessagesLoading = false;
          this.isLoadingMore = false;
        },
      });
  }

  onScroll(event: Event) {
    const el = event.target as HTMLElement;
    // Ignore the scroll event caused by clearing/replacing the list
    if (el.scrollTop === 0 && this.messages.length > 0) {
      this.loadMoreMessages();
    }
  }

  loadMoreMessages() {
    if (
      !this.selectedEmployee ||
      !this.hasMoreMessages ||
      this.isLoadingMore ||
      this.isMessagesLoading
    )
      return;

    const nextPage = (this.pagination.currentPage || 1) + 1;
    this.loadMessagesForEmployee(this.selectedEmployee.id, nextPage);
  }
}
