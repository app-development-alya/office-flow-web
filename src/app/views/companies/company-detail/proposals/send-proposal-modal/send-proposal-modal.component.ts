import { SelectionModel } from "@angular/cdk/collections";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { NgIf, CommonModule } from "@angular/common";
import { HttpEventType } from "@angular/common/http";
import {
  Component,
  ElementRef,
  inject,
  Inject,
  Optional,
  ViewChild,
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
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatChipsModule } from "@angular/material/chips";
import { MatDatepickerModule } from "@angular/material/datepicker";
import {
  MatDialogModule,
  MatDialogRef,
  MatDialog,
  MAT_DIALOG_DATA,
} from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatGridListModule } from "@angular/material/grid-list";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatListModule } from "@angular/material/list";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { MatTabsModule } from "@angular/material/tabs";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import _ from "lodash";
import { Observable, startWith, map } from "rxjs";

import { Company } from "../../../../../../app/model/company";
import {
  CompanyService,
  Pagination,
} from "../../../../../../app/model/company-service";
import { Proposal } from "../../../../../../app/model/proposal";

import { Status } from "../../../../../../app/model/service";
import { ServiceCategory } from "../../../../../../app/model/service-category";

import { AuthService } from "../../../../../../app/views/auth/auth.service";
import { CompanyModalComponent } from "../../../company-modal/company-modal.component";
import { CompanyManager } from "../../../company.manager";
import { validateEmails } from "../../../../../../app/common/email.format";
import { EmailAutocompleteDirective } from "src/app/views/employees/email-autocomplete-directive";

@Component({
  selector: "app-send-proposal-modal",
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
    MatButtonModule,
    MatIconModule,
    ReactiveFormsModule,
    CommonModule,
    MatDialogModule,
    MatListModule,
    EmailAutocompleteDirective,
  ],
  templateUrl: "./send-proposal-modal.component.html",
  styleUrl: "./send-proposal-modal.component.scss",
})
export class SendProposalModalComponent {
  readonly dialogRef = inject(MatDialogRef<CompanyModalComponent>);
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;

  @ViewChild("statusInput") statusInput?: ElementRef<HTMLInputElement>;
  @ViewChild("categoryInput") categoryInput?: ElementRef<HTMLInputElement>;
  @ViewChild("fileInput") fileInput!: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;

  selectedFile: File | null = null;
  uploadProgress = 0;
  isDragging = false;
  emailForm: FormGroup;
  filterPanelOpen = false;
  services: CompanyService[] = [];
  proposalServices: CompanyService[] = [];
  isLoading = false;
  proposalSucessMessage = "Proposal has been successfully sent.";
  proposalSendStatus = false;

  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];

  categories: ServiceCategory[] = [];
  filteredCategories: Observable<ServiceCategory[]> = new Observable<
    ServiceCategory[]
  >();
  selectedCategories: ServiceCategory[] = [];

  statuses: Status[] = [
    { name: "To Do", type: "TODO" },
    { name: "In Progress", type: "INPROGRESS" },
    { name: "Completed", type: "COMPLETED" },
  ];
  filteredStatuses: Observable<Status[]> = new Observable<Status[]>();
  selectedStatuses: Status[] = [];
  isEndingThisWeek?: boolean = false;
  isEndingThisMonth?: boolean = false;

  dialog = inject(MatDialog);
  role: string | null = null;

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 5,
  };

  pageIndex = 0;
  selection = new SelectionModel<any>(true, []);
  employeeId: string | null = "-1";

  filteredServices: any[] = [];
  proposal?: Proposal;
  hasFileUploaded = false;
  fileURL: string | null = null;
  company?: Company;
  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private authService: AuthService,
    private companyManager: CompanyManager,
  ) {
    this.proposal = data.proposal;
    this.company = data.company;
    this.emailForm = this.fb.group({
      email: [
        this.company?.email ?? "",
        [Validators.required, validateEmails.bind(this)],
      ],
    });
  }

  onCancel() {
    this.dialogRef.close();
  }

  ngOnInit(): void {
    this.emailForm = this.fb.group({
      email: [
        this.company?.email ?? "",
        [Validators.required, validateEmails.bind(this)],
      ],
      cc: [null],
    });
  }

  onSendEmail() {
    let email = this.emailForm?.value?.email?.replace(/\s/g, "");
    let cc = this.emailForm?.value?.cc?.replace(/\s/g, "");
    this.isLoading = true;
    this.companyManager
      .sendProposalToClient(email, this.proposal?.id ?? "", cc)
      .subscribe({
        next: () => {
          this.proposalSucessMessage = "The proposal has been sent sucessfully";
          this.proposalSendStatus = true;
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  closeAlert() {
    this.alertMessage = null;
  }
}
