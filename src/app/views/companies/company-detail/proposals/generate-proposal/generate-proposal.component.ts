import { CommonModule } from "@angular/common";
import { Component, inject, Inject, Optional } from "@angular/core";
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatDatepickerModule } from "@angular/material/datepicker";
import {
  MatDialogTitle,
  MatDialogContent,
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatIcon } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectChange, MatSelectModule } from "@angular/material/select";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatTableModule } from "@angular/material/table";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { toUser } from "../../../../../model/user";
import { HttpEventType } from "@angular/common/http";
import { Router } from "@angular/router";
import { Company } from "../../../../../model/company";
import { Pagination } from "../../../../../model/company-service";
import { InvoiceDetail } from "../../../../../model/invoice";
import { Service } from "../../../../../model/service";
import { AuthService } from "../../../../auth/auth.service";
import { CompanyManager } from "../../../company.manager";
import {
  Proposal,
  ProposalItem,
  ProposalWorkDetails,
} from "../../../../../model/proposal";
import { Lead } from "../../../../../../app/model/lead";
import { GenerateProposalService } from "./generate-proposal-service";
import { GenerateProposalServiceVersion2 } from "./generate-proposal-service-v2";
import { EmployeeService } from "../../../../../../app/views/employees/employee.service";
import { RegionService } from "../../../../../../app/views/regions/region.service";
import { Employee } from "../../../../../../app/model/employe";
import { Region } from "../../../../../../app/model/region";
import { formatWithCommas } from "../../../../../../app/common/number.format";
import { EventBusService } from "../../../../../../app/common/event-bus-service";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { callAddTahomaFont } from "../../../../../common/fonts/tahoma";
import { callAddTahomaBoldFont } from "../../../../../common/fonts/tahoma-bold-";
import { LeadManager } from "../../../../marketing/leads/leads.manager";

@Component({
  selector: "app-generate-proposal",
  standalone: true,
  imports: [
    MatInputModule,
    MatButtonModule,
    ReactiveFormsModule,
    MatProgressBarModule,
    CommonModule,
    MatIcon,
    MatTableModule,
    MatDatepickerModule,
    MatSlideToggleModule,
    MatExpansionModule,
    MatCardModule,
    NgbAlertModule,
    MatDialogTitle,
    MatDialogContent,
    MatSelectModule,
  ],
  templateUrl: "./generate-proposal.component.html",
  styleUrl: "./generate-proposal.component.scss",
})
export class GenerateProposalComponent {
  readonly dialogRef = inject(MatDialogRef<GenerateProposalComponent>);
  proposalForm!: FormGroup;
  emailForm!: FormGroup;
  uploadProgress = 0;
  isLoading = false;
  isLoadingSendMail = false;

  companyServiceId?: string;
  service?: Service;
  company?: Company | Lead;
  alertMessage: string | null = null;
  panelOpenState = false;
  isFromCompanyDetails = false;
  isFromInvoice = false;
  isFromListServices = false;
  detailUrl = "";

  proposal?: Proposal;
  role: string | null = null;
  dialog = inject(MatDialog);
  isEdit = false;
  proposalNumber?: string | number;
  isFromLeads = false;
  employees: Employee[] = [];
  regions: Region[] = [];
  regionPagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 99999,
  };

  selectedRegions: number[] = [];
  selectedEmployee?: Employee | null = null;
  isProcessing: boolean = false;
  proposalFormArray(): FormArray {
    return this.proposalForm.get("proposalFormArray") as FormArray;
  }
  workDetailsFormArray(): FormArray {
    return this.proposalForm.get("workDetailsFormArray") as FormArray;
  }

  otherFeesFormArray(): FormArray {
    return this.proposalForm.get("otherFeesFormArray") as FormArray;
  }

  invoiceSucessMessage =
    "Proposal has been successfully generated. Would you like to send it to the following email(s)?";
  invoiceSendStatus = false;
  step: "form" | "success" = "form";

  emirates: string[] = ["DXB", "AUH", "SHJ", "AJM", "UAQ", "RAK", "FUJ"];

  proposalTypes: string[] = [
    "Auditing",
    "Accounting",
    "Liquidation",
    "Business Setup Mainland",
    "Quarterly VAT Return Filing",
  ];

  constructor(
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private leadManager: LeadManager,
    private router: Router,
    private authService: AuthService,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private eventBus: EventBusService,
    private proposalService: GenerateProposalService,
    private proposalServiceV2: GenerateProposalServiceVersion2,
    private regionService: RegionService,
    private employeeService: EmployeeService,
  ) {
    this.isEdit = data.isEdit ?? false;
    this.proposal = data.proposal;
    this.role = this.authService.getUser()?.role?.toLowerCase() || "";
    this.company = data.company;
    this.isFromLeads = data.isFromLeads ?? false;
  }

  ngOnInit(): void {
    let proposalDate =
      this.isEdit && this.proposal?.proposalDate
        ? new Date(this.proposal.proposalDate)
        : new Date();

    let planningDueDate =
      this.isEdit && this.proposal?.planningDueDate
        ? new Date(this.proposal.planningDueDate)
        : null;

    let fieldworkDueDate =
      this.isEdit && this.proposal?.fieldworkDueDate
        ? new Date(this.proposal.fieldworkDueDate)
        : null;

    let draftDueDate =
      this.isEdit && this.proposal?.draftDueDate
        ? new Date(this.proposal.draftDueDate)
        : null;

    let finalDueDate =
      this.isEdit && this.proposal?.finalDueDate
        ? new Date(this.proposal.finalDueDate)
        : null;

    this.proposalForm = this.fb.group({
      id: [this.isEdit ? this.proposal?.id : ""],
      emirate: new FormControl({
        value: this.isEdit ? this.proposal?.emirate : this.emirates[0],
        disabled: this.isEdit ? true : false,
      }),
      proposalDate: [proposalDate, Validators.required],
      proposalNumber: new FormControl({
        value: this.isEdit ? this.proposal?.proposalNumber : "",
        disabled: true,
      }),
      proposalType: new FormControl({
        value: this.isEdit ? (this.proposal?.proposalType ?? "Auditing") : "",
        disabled: this.isEdit ? true : false,
      }),
      objective1: [
        this.isEdit ? this.proposal?.objective1 : this.getObjective1(),
        Validators.required,
      ],
      objective2: [
        this.isEdit ? this.proposal?.objective2 : this.getObjective2(),
        Validators.required,
      ],
      objective3: [
        this.isEdit ? this.proposal?.objective3 : this.getObjective3(),
        Validators.required,
      ],
      // scope: [this.isEdit ? this.proposal?.scope : this.getScope()],
      deliverables: [
        this.isEdit ? this.proposal?.deliverables : this.getDeliverables(),
      ],
      period: [
        this.isEdit ? this.proposal?.period : this.getPeriod(),
        Validators.required,
      ],
      noOfCopies: [
        this.isEdit ? this.proposal?.numberOfCopies : 3,
        [Validators.required],
      ],
      completion: [
        this.isEdit ? this.proposal?.completionTime : this.getCompletion(),
        [Validators.required],
      ],
      paymentTerms: [this.getDefaultPaymentTerms(), Validators.required],
      liquidPaymentTerms: this.fb.array(
        this.getLiquidPaymentTermsArray().map((t) => this.fb.control(t)),
      ),
      isUSD: [this.isEdit ? this.proposal?.isUSD : false],
      isMonthly: [this.isEdit ? this.proposal?.isMonthly : false],
      isVatIncluded: [this.isEdit ? this.proposal?.isVatIncluded : false],
      proposalFormArray: this.fb.array(
        this.initializeProposalItems(this.proposal?.items || []),
      ),
      workDetailsFormArray: this.fb.array(
        this.initializeWorkDetails(this.proposal?.workDetails || []),
      ),
      employee: ["", Validators.required],
      regionInput: ["all"],
      planningTimeline: [
        this.isEdit
          ? this.proposal?.planningTimeline
          : "Within 3 working days ",
      ],
      planningDueDate: [planningDueDate],
      fieldworkTimeline: [
        this.isEdit ? this.proposal?.fieldworkTimeline : "5-7 working days",
      ],
      fieldworkDueDate: [fieldworkDueDate],
      draftTimeline: [
        this.isEdit ? this.proposal?.draftTimeline : "Within 3 days post field",
      ],
      draftDueDate: [draftDueDate],
      finalTimeline: [
        this.isEdit
          ? this.proposal?.finalTimeline
          : "Within 2 days of approval",
      ],
      finalDueDate: [finalDueDate],
      otherFeesFormArray: this.fb.array(
        this.initializeOtherFeesItems(this.proposal?.otherItems || []),
      ),
    });

    if (!this.isEdit) {
      this.fetchNextProposalNumber();
    }
    if (!this.company) {
      this.getEntity();
    }

    this.loadRegions();
    this.getEmployeesBasedOnRegion(null);

    const initialType = this.proposalForm.get("proposalType")?.value;
    if (initialType) {
      this.onProposalTypeChange(initialType);
    }
  }

  getEntity() {
    if (this.proposal?.companyId) {
      this.loadCompany();
    } else {
      this.loadLead();
    }
  }

  loadCompany() {
    this.isLoading = true;
    this.companyManager.getCompany(this.proposal?.companyId ?? "").subscribe({
      next: (company) => {
        this.company = company;
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  loadLead() {
    this.isLoading = true;
    this.leadManager.getLead(this.proposal?.leadId ?? "").subscribe({
      next: (company) => {
        this.company = company;
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  getObjective(): string {
    const currentYear = new Date().getFullYear() - 1;
    return `We understand that you require us to do the audit for year ended December 31, ${currentYear} and issue the report in accordance with International Financial Reporting Standards.`;
  }

  getObjective1(): string {
    return `The purpose of the audit is to provide an independent auditor's opinionon whether the financial statements of ${this.company?.name} present a true and fair view in accordance with InternationalFinancial Reporting Standards (IFRS).`;
  }
  getObjective2(): string {
    return `To ensure compliance with all relevant UAE laws, including Corporate Tax, VAT, ESR, and AML regulations.`;
  }

  getObjective3(): string {
    return `To assist stakeholders including management, investors, and regulatory authorities with transparent and accurate financial information.`;
  }

  getScope(): string {
    const currentYear = new Date().getFullYear() - 1;
    return `To prepare the audit report for year ended December 31, ${currentYear}.`;
  }

  getDeliverables(): string {
    const currentYear = new Date().getFullYear() - 1;
    return `The Company's audit report for year ended December 31, ${currentYear}. We will also be pleased to offer support during your audit process and be available to address any queries.`;
  }

  getPeriod(): string {
    const currentYear = new Date().getFullYear() - 1;
    return `For the year ended December 31, ${currentYear}`;
  }

  getCompletion(): string {
    return `We will start work within 3 working days upon receiving the intimation from the Company (after completing the accounting and sending us the approved trial balance). We expect to issue the report within 5 weeks after we start the audit depending upon the availability of the documents required to complete our assignment. We will issue audit report within 3 working days after the draft audit report is approved and the balance due is settled.`.trim();
  }

  addTerm() {
    this.liquidPaymentTermsArray.push(new FormControl("New payment term..."));
  }
  updateValue(index: number, event: any) {
    this.liquidPaymentTermsArray.at(index).setValue(event.target.innerText);
  }
  removeTerm(index: number) {
    if (this.liquidPaymentTermsArray.length > 1) {
      this.liquidPaymentTermsArray.removeAt(index);
    } else {
      this.liquidPaymentTermsArray.at(0).setValue("");
    }
  }
  get liquidPaymentTermsArray() {
    return this.proposalForm.get("liquidPaymentTerms") as FormArray;
  }
  getLiquidPaymentTermsArray(): string[] {
    if (this.isEdit && this.proposal?.paymentTerms) {
      try {
        const parsed = JSON.parse(this.proposal.paymentTerms || "[]");
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    }
    return [
      "50% of the above fees are payable in advance (non-refundable) upon signing the proposal and balance fees to be paid upon the submission of the 1st draft deliverables.",
      "Our terms of business require the settlement of our fee note upon the issue.",
      "Our fees are payable upon issuance of our invoice or fee note.",
      "In the event of termination of the mandate for any reason whatsoever, we are entitled to receive fees and expenses incurred till the date of termination.",
    ];
  }

  private getDefaultPaymentTerms(): string {
    // Preserve existing non-empty terms in edit mode
    if (this.isEdit && this.proposal?.paymentTerms?.trim()) {
      return this.proposal.paymentTerms.trim();
    }

    // Safely get the type – during early ngOnInit (new proposal), proposalForm may not exist yet
    const formType = this.proposalForm?.get("proposalType")?.value;
    const backendType = this.proposal?.proposalType;
    const type = (formType ?? backendType ?? "Auditing").toLowerCase();

    if (type === "accounting") {
      return this.getPaymentTermsForAccounting();
    } else if (type === "auditing") {
      return this.getPaymentTermsForAuditing();
    } else if (type === "business setup mainland") {
      return this.getPaymentTermsForBusinessSetup();
    } else {
      return "";
    }
  }

  getPaymentTermsForAccounting(): string {
    return `Payment terms will be as follows: 100% of the monthly accounting fees must be paid at the commencement of the engagement. Any out-of-pocket expenses, including overseas travel or Arabic translation charges, if applicable, will be charged separately. Local conveyance is excluded from these charges, and all additional expenses will be communicated to you in advance wherever possible.`.trim();
  }

  getPaymentTermsForAuditing(): string {
    return `Payment terms will be as follows: 50% of the fees should be paid at the time of commencement of the work and the balance 50% on delivery of the draft report. Any charges for Corporate Tax registration and CT return filing, if applicable, shall be payable in full upon completion of the work. All out-of-pocket expenses like overseas traveling, Arabic translation charges, etc., if any, will be charged to you separately (this will not include local conveyance and will be informed to you in advance wherever possible).`.trim();
  }

  getPaymentTermsForBusinessSetup(): string {
    return `Payment terms will be as follows: 100% of the total fees should be paid at the time of commencement of the work. All out-of-pocket expenses like overseas traveling, Arabic translation charges etc, if any, will be charged to you separately (this will not include local conveyance and will be informed to you in advance wherever possible).`.trim();
  }

  onEmirateChange(value: string) {
    const currentYear = new Date().getFullYear();
    const lastTwoDigits = currentYear % 100;
    let currentProposalNumber = `${value}/${lastTwoDigits}/${this.proposalNumber}`;
    this.proposalForm.patchValue({
      proposalNumber: currentProposalNumber,
    });
  }

  initializeWorkDetails(items: ProposalWorkDetails[]): FormGroup[] {
    return items.map((item) =>
      this.fb.group({
        work: [item.work || ""],
        noOfTransactions: [item.noOfTransactions || ""],
      }),
    );
  }
  removeWorkDetailForm(index: number) {
    this.workDetailsFormArray().removeAt(index);
  }
  addWorkDetailForm() {
    this.workDetailsFormArray().push(
      this.fb.group({
        work: [""],
        noOfTransactions: [""],
      }),
    );
  }

  fetchNextProposalNumber() {
    this.companyManager.fetchNextProposalNumber().subscribe({
      next: (proposalNumber) => {
        this.proposalNumber = proposalNumber;
        const currentYear = new Date().getFullYear();
        const lastTwoDigits = currentYear % 100;
        let emirate = this.proposalForm?.get("emirate")?.value;
        let currentProposalNumber = `${emirate}/${lastTwoDigits}/${proposalNumber}`;
        this.proposalForm.patchValue({
          proposalNumber: currentProposalNumber,
        });
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  initializeProposalItems(items: ProposalItem[]): FormGroup[] {
    return items.map((item) =>
      this.fb.group({
        item: [item.item || "", Validators.required],
        amount: [item.amount || "", Validators.required],
      }),
    );
  }

  initializeOtherFeesItems(items: ProposalItem[]): FormGroup[] {
    return items.map((item) =>
      this.fb.group({
        item: [item.item || "", Validators.required],
        amount: [item.amount || "", Validators.required],
      }),
    );
  }

  async onPreview(): Promise<void> {
    this.isLoading = true;
    const proposalItems: ProposalItem[] =
      this.proposalForm.get("proposalFormArray")?.value || [];
    const workDetails: ProposalWorkDetails[] =
      this.proposalForm.get("workDetailsFormArray")?.value || [];
    const otherItems: ProposalItem[] =
      this.proposalForm.get("otherFeesFormArray")?.value || [];

    let proposal: Proposal = {
      id: this.isEdit ? this.proposal?.id : undefined,
      emirate: this.proposalForm?.get("emirate")?.value,
      proposalDate: this.proposalForm?.get("proposalDate")?.value,
      objective: this.proposalForm?.get("objective")?.value || null,
      // scope: this.proposalForm?.get("scope")?.value || null,
      deliverables: this.proposalForm?.get("deliverables")?.value || null,
      items: proposalItems,
      period: this.proposalForm.get("period")?.value || null,
      proposalNumber: this.proposalForm.get("proposalNumber")?.value,
      proposalType: this.proposalForm.get("proposalType")?.value,
      numberOfCopies: this.proposalForm.get("noOfCopies")?.value || null,
      completionTime: this.proposalForm.get("completion")?.value || null,
      isVatIncluded: this.proposalForm.get("isVatIncluded")?.value ?? false,
      isUSD: this.proposalForm.get("isUSD")?.value ?? false,
      paymentTerms: this.proposalForm.get("paymentTerms")?.value || null,
      liquidPaymentTerms:
        this.proposalForm.get("liquidPaymentTerms")?.value || [],
      objective1: this.proposalForm.get("objective1")?.value || null,
      objective2: this.proposalForm.get("objective2")?.value || null,
      objective3: this.proposalForm.get("objective3")?.value || null,
      planningTimeline:
        this.proposalForm.get("planningTimeline")?.value || null,
      planningDueDate: this.proposalForm.get("planningDueDate")?.value || null,
      fieldworkTimeline:
        this.proposalForm.get("fieldworkTimeline")?.value || null,
      fieldworkDueDate:
        this.proposalForm.get("fieldworkDueDate")?.value || null,
      draftTimeline: this.proposalForm.get("draftTimeline")?.value || null,
      draftDueDate: this.proposalForm.get("draftDueDate")?.value || null,
      finalTimeline: this.proposalForm.get("finalTimeline")?.value || null,
      finalDueDate: this.proposalForm.get("finalDueDate")?.value || null,
      employeeId: this.selectedEmployee?.id || undefined,
      workDetails: workDetails,
      isMonthly: this.proposalForm.get("isMonthly")?.value ?? false,
      otherItems: otherItems,
    };

    proposal.companyId = this.company?.id;
    let pdf = await this.proposalServiceV2.generateBusinessProposalPDF(
      proposal,
      false,
      this.company,
      this.selectedEmployee,
    );

    pdf.save(`Proposal_Preview_${this.company?.name}.pdf`);
    this.isLoading = false;
  }

  async onUpload(): Promise<void> {
    // this.isLoading = true;
    const proposalItems: ProposalItem[] =
      this.proposalForm.get("proposalFormArray")?.value || [];
    const workDetails: ProposalWorkDetails[] =
      this.proposalForm.get("workDetailsFormArray")?.value || [];
    const otherItems: ProposalItem[] =
      this.proposalForm.get("otherFeesFormArray")?.value || [];
    const type = this.proposalForm.get("proposalType")?.value?.toLowerCase();
    let proposal: Proposal = {
      id: this.isEdit ? this.proposal?.id : undefined,
      emirate: this.proposalForm?.get("emirate")?.value,
      proposalDate: this.proposalForm?.get("proposalDate")?.value,
      objective: this.proposalForm?.get("objective")?.value || null,
      // scope: this.proposalForm?.get("scope")?.value || null,
      deliverables: this.proposalForm?.get("deliverables")?.value || null,
      items: proposalItems,
      period: this.proposalForm.get("period")?.value || null,
      proposalNumber: this.proposalForm.get("proposalNumber")?.value,
      proposalType: this.proposalForm.get("proposalType")?.value,
      numberOfCopies: this.proposalForm.get("noOfCopies")?.value || null,
      completionTime: this.proposalForm.get("completion")?.value || null,
      isVatIncluded: this.proposalForm.get("isVatIncluded")?.value ?? false,
      isUSD: this.proposalForm.get("isUSD")?.value ?? false,
      paymentTerms:
        type === "liquidation"
          ? JSON.stringify(
              this.proposalForm.get("liquidPaymentTerms")?.value || [],
            )
          : this.proposalForm.get("paymentTerms")?.value || null,
      liquidPaymentTerms:
        this.proposalForm.get("liquidPaymentTerms")?.value || [],
      objective1: this.proposalForm.get("objective1")?.value || null,
      objective2: this.proposalForm.get("objective2")?.value || null,
      objective3: this.proposalForm.get("objective3")?.value || null,
      planningTimeline:
        this.proposalForm.get("planningTimeline")?.value || null,
      planningDueDate: this.proposalForm.get("planningDueDate")?.value || null,
      fieldworkTimeline:
        this.proposalForm.get("fieldworkTimeline")?.value || null,
      fieldworkDueDate:
        this.proposalForm.get("fieldworkDueDate")?.value || null,
      draftTimeline: this.proposalForm.get("draftTimeline")?.value || null,
      draftDueDate: this.proposalForm.get("draftDueDate")?.value || null,
      finalTimeline: this.proposalForm.get("finalTimeline")?.value || null,
      finalDueDate: this.proposalForm.get("finalDueDate")?.value || null,
      employeeId: this.selectedEmployee?.id || undefined,
      workDetails: workDetails,
      isMonthly: this.proposalForm.get("isMonthly")?.value ?? false,
      otherItems: otherItems,
    };
    proposal.companyId = this.company?.id;
    let pdf = await this.proposalServiceV2.generateBusinessProposalPDF(
      proposal,
      false,
      this.company,
      this.selectedEmployee,
    );
    const pdfBlob = pdf.output("blob");
    const pdfFile = new File([pdfBlob], `Proposal-${this.company?.name}-.pdf`, {
      type: "application/pdf",
    });

    proposal.file = pdfFile;
    this.uploadProgress = 1;
    this.isProcessing = false;
    if (this.isEdit) {
      this.companyManager.editProposal(proposal).subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.uploadProgress = Math.round(
              (event.loaded / event.total) * 100,
            );
            if (this.uploadProgress >= 100) {
              this.isProcessing = true;
            }
          } else if (event.type === HttpEventType.Response) {
            this.proposalForm.setControl(
              "proposalFormArray",
              this.fb.array([]),
            );
            this.proposalForm.setControl(
              "otherFeesFormArray",
              this.fb.array([]),
            );
            // this.step = "success";
          }
        },
        error: (err) => {
          this.isProcessing = false;
          this.uploadProgress = 0;
          this.alertMessage = err.message || "Upload failed. Please try again.";
        },
        complete: () => {
          this.isProcessing = false;
          this.uploadProgress = 0;
          // pdf.save(`Proposal_${this.company?.name}.pdf`);
          this.onCancel();
        },
      });
    } else {
      this.companyManager.addProposal(proposal, this.isFromLeads).subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.uploadProgress = Math.round(
              (event.loaded / event.total) * 100,
            );
            if (this.uploadProgress >= 100) {
              this.isProcessing = true;
            }
          } else if (event.type === HttpEventType.Response) {
            this.proposalForm.setControl(
              "proposalFormArray",
              this.fb.array([]),
            );
            this.proposalForm.setControl(
              "otherFeesFormArray",
              this.fb.array([]),
            );
          }
        },
        error: (err) => {
          this.isProcessing = false;
          this.uploadProgress = 0;
          this.alertMessage = err.message || "Upload failed. Please try again.";
        },
        complete: () => {
          this.isProcessing = false;
          this.uploadProgress = 0;
          // pdf.save(`Proposal_${this.company?.name}.pdf`);
          this.onCancel();
        },
      });
    }
  }

  downloadFile(event: Event, invoiceDetail: InvoiceDetail): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.companyManager
      .fetchInvoiceUrl(
        this.companyServiceId,
        invoiceDetail.invoiceId,
        invoiceDetail.id,
      )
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

  removeFile(index: number): void {
    const invoiceArray = this.proposalFormArray();
    invoiceArray.at(index).patchValue({ file: null });
  }

  addProposalForm() {
    const otherFeesGroup = this.fb.group({
      item: ["", { validators: [Validators.required], updateOn: "change" }],
      amount: [null, { validators: [Validators.required], updateOn: "change" }],
    });

    this.proposalFormArray().push(otherFeesGroup);
  }

  removeProposalForm(index: number): void {
    this.proposalFormArray().removeAt(index);
  }

  addOtherFeesForm() {
    const invoiceGroup = this.fb.group({
      item: ["", { validators: [Validators.required], updateOn: "change" }],
      amount: [null, { validators: [Validators.required], updateOn: "change" }],
    });

    this.otherFeesFormArray().push(invoiceGroup);
  }

  removeOtherFeesForm(index: number): void {
    this.otherFeesFormArray().removeAt(index);
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
    this.step = "form";
    this.invoiceSendStatus = false;
  }

  getUserDetail() {
    this.authService.getUserDetail().subscribe({
      next: (response) => {
        const currentUser = this.authService.getUser();
        if (currentUser) {
          const user = toUser(response);
          currentUser.role = user.role;
          currentUser.employeeId = user.employeeId;
          this.authService.clearUser();
          this.authService.saveUser(currentUser);
          if (this.role !== user.role?.toLowerCase()) {
            this.eventBus.emit({
              type: "UPDATE_NAV_ITEMS",
            });
          }
        }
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

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "superadmin"
    );
  }

  onCancel() {
    this.dialogRef.close();
  }

  loadRegions() {
    this.isLoading = true;
    this.regionService.getRegions(this.regionPagination).subscribe({
      next: (regions) => {
        this.isLoading = false;
        this.regions = regions.data || [];
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
      },
    });
  }

  loadEmployees() {
    this.isLoading = true;
    this.employeeService.getAllEmployees().subscribe({
      next: (employees) => {
        this.isLoading = false;
        this.employees = employees.data || [];
      },
      error: (error) => {
        this.isLoading = false;
      },
    });
  }

  onRegionChange() {
    const selectedValue = this.proposalForm.get("regionInput")?.value;
    this.selectedEmployee = null;
    if (selectedValue && selectedValue === "all") {
      this.selectedRegions = [];
      this.getEmployeesBasedOnRegion(null);
    } else {
      this.selectedRegions = [];
      this.selectedRegions?.push(selectedValue.id);
      this.getEmployeesBasedOnRegion(selectedValue.id);
    }
  }

  onEmployeeChange(event: MatSelectChange) {
    this.selectedEmployee = event.value;
  }

  onProposalTypeChange(type: string) {
    const defaultValues = {
      objective1: this.getObjective1(),
      objective2: this.getObjective2(),
      objective3: this.getObjective3(),
      deliverables: this.getDeliverables(),
      period: this.getPeriod(),
      noOfCopies: 3,
      completion: this.getCompletion(),
      paymentTerms: this.getDefaultPaymentTerms(),
      planningTimeline: "Within 3 working days",
      planningDueDate: new Date(),
      fieldworkTimeline: "5-7 working days",
      fieldworkDueDate: new Date(),
      draftTimeline: "Within 3 days post field",
      draftDueDate: new Date(),
      finalTimeline: "Within 2 days of approval",
      finalDueDate: new Date(),
      employee: "",
    };

    const alwaysRequiredFields = ["emirate", "proposalDate", "proposalNumber"];

    const workArray = this.proposalForm.get(
      "workDetailsFormArray",
    ) as FormArray;

    const proposalItemsArray = this.proposalForm.get(
      "proposalFormArray",
    ) as FormArray;
    proposalItemsArray.clear();
    const proposalItems = this.isEdit ? this.proposal?.items || [] : [];
    this.initializeProposalItems(proposalItems).forEach((ctrl) =>
      proposalItemsArray.push(ctrl),
    );

    if (type.toLowerCase() === "accounting") {
      const workDetails = this.isEdit ? this.proposal?.workDetails || [] : [];
      workArray.clear();
      this.initializeWorkDetails(workDetails).forEach((ctrl) =>
        workArray.push(ctrl),
      );
      this.selectedEmployee = null;
      Object.keys(defaultValues).forEach((field) => {
        const control = this.proposalForm.get(field);
        if (control) {
          control?.clearValidators();
          control.setValue(null);
          control?.updateValueAndValidity();
        }
      });

      const otherFeesItemsArray = this.proposalForm.get(
        "otherFeesFormArray",
      ) as FormArray;
      otherFeesItemsArray.clear();
      const proposalItems = this.isEdit ? this.proposal?.otherItems || [] : [];
      this.initializeOtherFeesItems(proposalItems).forEach((ctrl) =>
        otherFeesItemsArray.push(ctrl),
      );

      this.proposalForm.patchValue({
        paymentTerms: this.getDefaultPaymentTerms(),
      });
    } else if (type.toLowerCase() === "liquidation") {
      this.selectedEmployee = null;
      Object.keys(defaultValues).forEach((field) => {
        const control = this.proposalForm.get(field);
        if (control) {
          control?.clearValidators();
          control.setValue(null);
          control?.updateValueAndValidity();
        }
      });
      const liquidTermsArray = this.proposalForm.get(
        "liquidPaymentTerms",
      ) as FormArray;
      liquidTermsArray.clear();
      const terms = this.getLiquidPaymentTermsArray();
      terms.forEach((term) => {
        liquidTermsArray.push(this.fb.control(term));
      });
      this.proposalForm.patchValue({
        paymentTerms: null,
      });
    } else if (type.toLowerCase() === "business setup mainland") {
      console.log("inside business set up");
      this.selectedEmployee = null;
      Object.keys(defaultValues).forEach((field) => {
        const control = this.proposalForm.get(field);
        if (control) {
          control?.clearValidators();
          control.setValue(null);
          control?.updateValueAndValidity();
        }
      });
      workArray.clear();

      this.proposalForm.patchValue({
        paymentTerms: this.getDefaultPaymentTerms(),
      });
    } else if (type.toLowerCase() === "quarterly vat return filing") {
      this.selectedEmployee = null;
      Object.keys(defaultValues).forEach((field) => {
        const control = this.proposalForm.get(field);
        if (control) {
          control.clearValidators();
          control.setValue(null);
          control.updateValueAndValidity();
        }
      });
      workArray.clear();

      const defaultVatTerms =
        "The quarterly professional fee shall be payable upon completion of the VAT return preparation and client review, but before submission of the return to the FTA.";

      this.proposalForm.patchValue({
        period: this.isEdit ? (this.proposal?.period ?? "") : "",
        paymentTerms: this.isEdit
          ? this.proposal?.paymentTerms || defaultVatTerms
          : defaultVatTerms,
      });
    } else {
      const patchData = this.isEdit
        ? {
            objective1: this.proposal?.objective1 || "",
            objective2: this.proposal?.objective2 || "",
            objective3: this.proposal?.objective3 || "",
            // scope: this.proposal?.scope || "",
            deliverables: this.proposal?.deliverables || "",
            period: this.proposal?.period || "",
            noOfCopies: this.proposal?.numberOfCopies || 3,
            completion: this.proposal?.completionTime || "",
            paymentTerms: this.proposal?.paymentTerms || "",
            planningTimeline:
              this.proposal?.planningTimeline || "Within 3 working days",
            planningDueDate: this.proposal?.planningDueDate
              ? new Date(this.proposal.planningDueDate)
              : new Date(),
            fieldworkTimeline:
              this.proposal?.fieldworkTimeline || "5-7 working days",
            fieldworkDueDate: this.proposal?.fieldworkDueDate
              ? new Date(this.proposal.fieldworkDueDate)
              : new Date(),
            draftTimeline:
              this.proposal?.draftTimeline || "Within 3 days post field",
            draftDueDate: this.proposal?.draftDueDate
              ? new Date(this.proposal.draftDueDate)
              : new Date(),
            finalTimeline:
              this.proposal?.finalTimeline || "Within 2 days of approval",
            finalDueDate: this.proposal?.finalDueDate
              ? new Date(this.proposal.finalDueDate)
              : new Date(),
            employee: "",
            proposalDate: this.proposal?.proposalDate
              ? new Date(this.proposal.proposalDate)
              : new Date(),
          }
        : defaultValues;
      workArray.clear();
      Object.keys(defaultValues).forEach((field) => {
        const control = this.proposalForm.get(field);
        if (control) {
          control.setValidators(Validators.required);
          control?.updateValueAndValidity();
        }
      });
      this.proposalForm.patchValue(patchData);
    }
    alwaysRequiredFields.forEach((field) => {
      const control = this.proposalForm.get(field);
      if (control) {
        if (field === "emirate") {
          control.setValue(
            this.isEdit ? this.proposal?.emirate : this.emirates[0],
          );
          this.isEdit ? control.disable() : control.enable();
        }
        if (field === "proposalDate")
          control.setValue(
            this.isEdit && this.proposal?.proposalDate
              ? new Date(this.proposal.proposalDate)
              : new Date(),
          );
        if (field === "proposalNumber")
          control.setValue(
            this.isEdit
              ? this.proposal?.proposalNumber
              : this.fetchNextProposalNumber(),
          );
      }
      control?.updateValueAndValidity();
    });
  }

  getEmployeesBasedOnRegion(regionId: number | null) {
    this.isLoading = true;
    this.employeeService.getAllEmployeesBasedOnRegion(regionId).subscribe({
      next: (employees) => {
        this.employees = employees.data || [];
        this.isLoading = false;

        this.selectedEmployee = this.employees.find(
          (employee) => employee.id === this.proposal?.employeeId,
        );

        this.proposalForm.patchValue({
          employee: this.selectedEmployee,
        });
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong please try again!!!";
        this.isLoading = false;
      },
    });
  }

  get grandTotal(): number {
    return this.proposalFormArray().controls.reduce(
      (sum, ctrl) => sum + (Number(ctrl.get("amount")?.value) || 0),
      0,
    );
  }

  getInvalidControls(): string[] {
    const invalid: string[] = [];

    Object.keys(this.proposalForm.controls).forEach((key) => {
      const control = this.proposalForm.get(key);
      if (control?.invalid) {
        invalid.push(key);
      }
    });

    return invalid;
  }
}

export function formatProposalDate(date: Date | null): string {
  if (!date) return "";

  const options: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "long",
    year: "numeric",
  };
  const formattedDate = new Intl.DateTimeFormat("en-GB", options).format(date);

  // Add ordinal suffix (st, nd, rd, th)
  const day = date.getDate();
  const suffix =
    day % 10 === 1 && day !== 11
      ? "st"
      : day % 10 === 2 && day !== 12
        ? "nd"
        : day % 10 === 3 && day !== 13
          ? "rd"
          : "th";

  return formattedDate.replace(/\d+/, `${day}${suffix}`);
}
