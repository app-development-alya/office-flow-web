import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  Input,
  ViewChild,
} from "@angular/core";
import {
  ReactiveFormsModule,
  FormGroup,
  FormBuilder,
  Validators,
  FormControl,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatDialog } from "@angular/material/dialog";
import { MatExpansionModule, MatAccordion } from "@angular/material/expansion";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule, MatSelectChange } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { MatTab, MatTabGroup } from "@angular/material/tabs";
import { Router, ActivatedRoute } from "@angular/router";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";

import { Company } from "../../../../../app/model/company";
import {
  CompanyService,
  Pagination,
} from "../../../../../app/model/company-service";
import { Employee } from "../../../../../app/model/employe";
import { Service, Period, Phase } from "../../../../../app/model/service";
import { ServiceFilterRequest } from "../../../../../app/model/service-filter-request";
import { AuthService } from "../../../../../app/views/auth/auth.service";
import { ConfirmDialogComponent } from "../../../../../app/views/confirm-dialog/confirm-dialog.component";

import { CompanyManager } from "../../company.manager";
import { KYCManager } from "./kyc-manager";
import { HttpEventType } from "@angular/common/http";
import { differenceInDays, endOfToday } from "date-fns";
import { KYC } from "../../../../../app/model/kyc";
import { WordDocumentService } from "./kyc-compliance-generator";
import { GenerateKycComplianceComponent } from "./generate-kyc-compliance/generate-kyc-compliance.component";
import { KYCCompliance } from "../../../../model/kyccompliance";
import { ReplaceKycDocumentModalComponent } from "./replace-kyc-document-modal/replace-kyc-document-modal.component";

@Component({
  selector: "app-kyc-detail",
  standalone: true,
  imports: [
    CommonModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatExpansionModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatTab,
    MatTabGroup,
    MatCardModule,
    MatProgressBarModule,
    NgbAlertModule,
    ReactiveFormsModule,
    MatPaginatorModule,
  ],
  templateUrl: "./kyc-detail.component.html",
  styleUrl: "./kyc-detail.component.scss",
})
export class KycDetailComponent {
  @Input() company?: Company;
  dialog = inject(MatDialog);
  @ViewChild("fileInput") fileInput!: ElementRef<HTMLInputElement>;
  selectedFile: File | null = null;
  uploadProgress = 0;
  isDragging = false;
  dataSource: KYC[] = [];
  filteredDataSource: KYC[] = [];

  panelOpenState = false;
  isServiceEnabled: boolean | undefined = undefined;
  addButtonTitle = "Add Service";
  selectedService?: Service;
  categories: string[] = ["KYC", "GOAML", "Compliance Form"];

  selectedCategory?: string;
  selectedCategoryIndex = 0;
  displayedColumns: string[] = ["type", "expiry", "description", "actions"];
  displayedColumnsForGOAML: string[] = ["description", "goamlRunBy", "actions"];
  displayedColumnsForComplianceForm: string[] = [
    "type",
    "description",
    "actions",
  ];

  services: Service[] = [];
  employees: Employee[] = [];
  period = Period;
  isLoading = false;
  isLoadingServiceStatus = false;
  newService: CompanyService = {
    employee: undefined,
    status: undefined,
    fromDate: undefined,
    toDate: undefined,
    startDate: undefined,
    endDate: undefined,
    officialDeadline: undefined,
    service: undefined,
  };

  alertMessage: string | null = null;
  alertType: string = "info";
  isError = false;
  isFromAndToDateValid = true;
  isStartAndEndDateValid = true;
  shouldShowPhase = false;
  @ViewChild("uploader") uploader!: ElementRef<HTMLInputElement>;

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 10,
  };

  pageIndex = 0;
  filter: ServiceFilterRequest;
  role: string | null = null;
  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;
  isSidebarOpen: boolean = false;
  selectedPhase?: Phase;
  employeeId: string | null = "-1";
  isEmployee?: boolean;
  detailURL: string = "/companies";
  documentForm: FormGroup;

  kycTypes: { name: string; type: string }[] = [
    { name: "Passport", type: "PASSPORT" },
    { name: "National ID", type: "NATIONAL_ID" },
    { name: "Driving License", type: "DRIVING_LICENSE" },
    { name: "Voter ID", type: "VOTER_ID" },

    { name: "Utility Bill", type: "UTILITY_BILL" },
    { name: "Bank Statement", type: "BANK_STATEMENT" },
    { name: "Rental Agreement", type: "RENTAL_AGREEMENT" },
    { name: "Tenancy Contract", type: "TENANCY_CONTRACT" },
    { name: "Residence Certificate", type: "RESIDENCE_CERTIFICATE" },

    { name: "Trade License", type: "TRADE_LICENSE" },
    {
      name: "Certificate of Incorporation",
      type: "CERTIFICATE_OF_INCORPORATION",
    },
    { name: "Memorandum of Association", type: "MEMORANDUM_OF_ASSOCIATION" },
    { name: "Board Resolution", type: "BOARD_RESOLUTION" },
    { name: "Shareholder Register", type: "SHAREHOLDER_REGISTER" },
    { name: "Bank Reference Letter", type: "BANK_REFERENCE_LETTER" },
    { name: "Audited Financials", type: "AUDITED_FINANCIALS" },
    { name: "Tax Return", type: "TAX_RETURN" },
    { name: "Photograph", type: "PHOTO" },
    { name: "Signature Specimen", type: "SIGNATURE" },
    { name: "Establishment Card", type: "ESTABLISHMENT_CARD" },
    { name: "Other", type: "OTHER" },
  ];

  allDocumentTypes: { name: string; type: string }[] = [
    { name: "Passport", type: "PASSPORT" },
    { name: "National ID", type: "NATIONAL_ID" },
    { name: "Driving License", type: "DRIVING_LICENSE" },
    { name: "Voter ID", type: "VOTER_ID" },

    { name: "Utility Bill", type: "UTILITY_BILL" },
    { name: "Bank Statement", type: "BANK_STATEMENT" },
    { name: "Rental Agreement", type: "RENTAL_AGREEMENT" },
    { name: "Tenancy Contract", type: "TENANCY_CONTRACT" },
    { name: "Residence Certificate", type: "RESIDENCE_CERTIFICATE" },

    { name: "Trade License", type: "TRADE_LICENSE" },
    {
      name: "Certificate of Incorporation",
      type: "CERTIFICATE_OF_INCORPORATION",
    },
    { name: "Memorandum of Association", type: "MEMORANDUM_OF_ASSOCIATION" },
    { name: "Board Resolution", type: "BOARD_RESOLUTION" },
    { name: "Shareholder Register", type: "SHAREHOLDER_REGISTER" },
    { name: "Bank Reference Letter", type: "BANK_REFERENCE_LETTER" },
    { name: "Audited Financials", type: "AUDITED_FINANCIALS" },
    { name: "Tax Return", type: "TAX_RETURN" },
    { name: "Photograph", type: "PHOTO" },
    { name: "Signature Specimen", type: "SIGNATURE" },
    { name: "Compliance Form", type: "COMPLIANCE_FORM" },
    { name: "Establishment Card", type: "ESTABLISHMENT_CARD" },
    { name: "Other", type: "OTHER" },
  ];

  idVerificationTypes: string[] = [
    "PASSPORT",
    "NATIONAL_ID",
    "DRIVING_LICENSE",
    "VOTER_ID",
    "TENANCY_CONTRACT",
  ];
  isProcessing = false;
  constructor(
    private router: Router,
    private fb: FormBuilder,
    private changeDetectorRefs: ChangeDetectorRef,
    private companyManager: CompanyManager,
    private route: ActivatedRoute,
    private authService: AuthService,
    private kycManager: KYCManager,
    private wordService: WordDocumentService,
  ) {
    this.buildForm();
    this.filter = {
      categories: [],
      companies: [],
    };
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.employeeId = this.authService.getUser()?.employeeId ?? null;
    this.isEmployee =
      this.authService.getUser()?.role?.toLowerCase() === "employee";

    this.documentForm = this.fb.group({
      type: ["", Validators.required],
      description: [""],
      expiry: new FormControl(null),
      goamlRunBy: new FormControl(endOfToday()),
    });

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });

    if (history.state.company) {
      this.company = history.state.company;
    }
  }

  buildForm() {}

  ngOnInit(): void {
    const companyId = this.route.snapshot.paramMap.get("id");
    if (companyId) {
      this.detailURL = `/companies/${companyId}`;
      this.newService.companyId = companyId;
      this.loadCompany(companyId);
      this.getDocuments(companyId || "");
    }
  }

  loadCompany(companyId: string) {
    this.companyManager.getCompany(companyId).subscribe({
      next: (company) => {
        this.company = company;
        this.changeDetectorRefs.detectChanges();
      },
      error: (error) => {
        this.alertType = "danger";
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  getDocuments(companyId: string) {
    this.kycManager.getDocuments(companyId).subscribe({
      next: (docs) => {
        this.dataSource = docs;
        this.updateFilteredDataSource();
      },
      error: (error) => {
        this.alertType = "danger";
        this.alertMessage =
          error.message || "Something went wrong please try again later";
      },
    });
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
    this.documentForm?.clearValidators();
  }

  onCategoryChange(event: any): void {
    this.selectedCategoryIndex = event.index;

    const typeControl = this.documentForm.get("type");
    if (!typeControl) return;

    const isOtherCategory = this.selectedCategoryIndex === 1;
    const isComplianceCategory = this.selectedCategoryIndex === 2;

    typeControl.setValidators(
      isOtherCategory || isComplianceCategory ? null : Validators.required,
    );
    typeControl.updateValueAndValidity();

    if (isComplianceCategory) {
      const complianceType = this.allDocumentTypes.find(
        (t) => t.type === "COMPLIANCE_FORM",
      );
      typeControl.setValue(complianceType ?? null);
    } else {
      typeControl.setValue(null);
    }

    this.updateFilteredDataSource();

    this.documentForm.patchValue({
      description: "",
    });
  }

  updateFilteredDataSource(): void {
    const index = this.selectedCategoryIndex;

    this.filteredDataSource = this.dataSource.filter((doc) => {
      if (index === 2) {
        return doc.isKYC && doc.type === "COMPLIANCE_FORM";
      }

      if (index === 1) {
        return !doc.isKYC;
      }

      return doc.isKYC && doc.type !== "COMPLIANCE_FORM";
    });
  }

  deleteService(event: Event, kyc: KYC) {
    event.stopImmediatePropagation();
    this.openConfirmDialog(kyc);
  }

  closeAlert() {
    this.alertMessage = null;
    this.alertType = "info";
  }

  openConfirmDialog(kyc: KYC): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete the document?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.kycManager.deleteDocument(kyc.id).subscribe({
          next: () => {
            this.isLoading = false;
            this.getDocuments(this.company?.id || "");
          },
          error: (error) => {
            this.isLoading = false;
            this.alertType = "danger";
            this.alertMessage =
              error.message || "Something went wrong please try again later";
          },
        });
      }
    });
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() == "superadmin" ||
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin"
    );
  }

  navigate(url: string): void {
    this.router.navigateByUrl(url);
  }

  async openProposals() {
    const url = `companies/${this.company?.id}/proposals`;
    this.router.navigate([url], { state: { company: this.company } });
  }

  getConsultancy(): string {
    return this.company?.consultancy?.[0]?.name || "N/A";
  }

  onFileSelect(event: Event): void {
    this.fileInput.nativeElement.click();
  }

  onFileChange(event: any): void {
    if (event.target.files[0]) {
      this.selectedFile = event.target.files[0];
      const fileNameWithoutExt = this.selectedFile?.name?.replace(
        /\.[^/.]+$/,
        "",
      );
      this.documentForm.patchValue({
        description: fileNameWithoutExt,
      });
    }
  }

  removeFile(): void {
    this.selectedFile = null;
    this.documentForm.patchValue({
      description: "",
    });
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    this.isDragging = true;
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    this.isDragging = false;
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      this.onFileChange({ target: { files } });
    }
  }

  // Helper functions for template
  getFileType() {
    return this.selectedFile?.name?.split(".").pop()?.toUpperCase();
  }

  getFileSize() {
    let bytes = this.selectedFile?.size ?? 0;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    if (bytes === 0) return "0 Byte";
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return (bytes / Math.pow(1024, i)).toFixed(1) + " " + sizes[i];
  }

  onUpload(): void {
    if (this.selectedFile) {
      let document = this.documentForm.value;
      document.file = this.selectedFile;
      document.extension = this.getFileType();
      this.uploadProgress = 1;
      this.isProcessing = false;
      this.kycManager
        .uploadKYC(
          this.company?.id,
          document.description,
          document.file,
          document.type?.type,
          document.expiry,
          document.goamlRunBy,
          this.selectedCategoryIndex === 0 || this.selectedCategoryIndex === 2,
        )
        .subscribe({
          next: (event) => {
            if (event.type === HttpEventType.UploadProgress && event.total) {
              this.uploadProgress = Math.round(
                (event.loaded / event.total) * 100,
              );
              if (this.uploadProgress >= 100) {
                this.isProcessing = true;
              }
            } else if (event.type === HttpEventType.Response) {
              this.getDocuments(this.company?.id || "");
            }
          },
          error: (err) => {
            this.isProcessing = false;
            this.uploadProgress = 0;
            this.alertMessage = "Upload failed. Please try again.";
          },
          complete: () => {
            this.isProcessing = false;
            this.uploadProgress = 0;
            this.selectedFile = null;
            this.togglePanel();
          },
        });
    }
  }

  getKYCTypeName(type: string): string {
    const match = this.allDocumentTypes.find((t) => t.type === type);
    return match ? match.name : type;
  }

  downloadFile(event: Event, kyc: KYC): void {
    event.stopImmediatePropagation();
    this.isLoading = true;
    this.kycManager
      .getKYCDownloadUrlForService(this.company?.id, kyc.id)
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

  getKYCColor(kyc: KYC): "green" | "orange" | "red" | "black" {
    const today = new Date();

    if (!kyc) {
      return "red";
    }

    if (kyc.isKYC === 1) {
      if (!this.idVerificationTypes.includes(kyc.type)) {
        return "black";
      }
      // KYC Document - check expiry
      if (!kyc.expiry) {
        return "orange"; // No expiry date, warning
      }
      const expiryDate = new Date(kyc.expiry);
      const daysToExpire = differenceInDays(expiryDate, today);

      if (expiryDate < today) {
        return "red"; // expired
      }
      if (daysToExpire <= 30) {
        return "orange"; // expiring soon
      }
      return "green"; // valid
    } else {
      // GOAML Document - check goaml_run_by
      if (!kyc.goaml_run_by) {
        return "orange"; // No run date, warning
      }
      const daysSinceRun = differenceInDays(today, new Date(kyc.goaml_run_by));
      const monthsSinceRun = daysSinceRun / 30;

      if (monthsSinceRun > 12) {
        return "red"; // outdated
      }
      if (monthsSinceRun >= 11 && monthsSinceRun <= 12) {
        return "orange"; // about to be outdated
      }
      return "green"; // up to date
    }
  }

  async generateKYCCompliance(): Promise<void> {
    const dialogConfig: any = {
      maxWidth: `${this.maxWidth}px`,
      maxHeight: `${this.maxHeight}px`,
      data: {
        company: this.company,
      },
    };

    const dialogRef = this.dialog.open(
      GenerateKycComplianceComponent,
      dialogConfig,
    );

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.generateKYCComplianceWith(result);
      }
    });
  }

  async generateKYCComplianceWith(kycCompliance?: KYCCompliance) {
    const customData = {
      entityName: "Custom Company LLC",
      legalType: "Free Zone Establishment",
      tradingName: "",
      incorporationDate: "",
      incorporationPlace: "",
      registrationAuthority: "",
      licenseNumber: "",
      registeredAddress: "",
      businessAddress: "",
      industryType: "",
      natureOfBusiness: "",
      operatingCountries: [],
      customerNationalities: [],
      supplierNationalities: [],
      transactionChannels: [],
      contactPerson: {
        name: "",
        email: "",
        phone: "",
        managerName: "",
      },
      parentCompany: "",
      isSanctioned: false,
      pepStatus: {
        shareholder: false,
        director: false,
        owner: false,
        localSponsor: false,
        keyManagement: false,
        officer: false,
        agent: false,
      },
      isInSanctionList: false,
      sanctionListDetails: "",
      ubo: {
        // Or use "ubos: []" as an array of these objects for multiple UBOs
        fullName: "",
        gender: "",
        nationality: "",
        dob: "",
        countryOfBirth: "",
        dualCitizenship: "",
        residentialAddress: "",
        homeCountryAddress: "",
        uaeAddress: "",
        mobileNumber: "",
        email: "",
        bankName: "",
        bankBranchAddress: "",
        iban: "",
      },
    };
    try {
      await this.wordService.generateKYCDocument(kycCompliance);
    } catch (error) {}
  }

  openReplaceDialog(kyc: KYC): void {
    const dialogRef = this.dialog.open(ReplaceKycDocumentModalComponent, {
      width: `${this.maxWidth}px`,
      height: `${this.maxHeight}px`,
      data: {
        kyc,
        companyId: this.company?.id,
        isKYC:
          this.selectedCategoryIndex === 0 || this.selectedCategoryIndex === 2, // true for KYC tab, false for GOAML
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result === true) {
        this.getDocuments(this.company?.id || "");
      }
    });
  }

  downloadAllDocumentsAsZip(): void {
    this.isLoading = true;
    this.kycManager.downloadAllDocumentsAsZip(this.company?.id).subscribe({
      next: (blob) => {
        this.isLoading = false;
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `kyc-documents-${this.company?.name}.zip`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
      },
      error: (error) => {
        this.isLoading = false;
        if (error.error instanceof Blob) {
          error.error.text().then((text: string) => {
            try {
              const parsed = JSON.parse(text);
              this.alertMessage = parsed.message || "Something went wrong";
            } catch {
              this.alertMessage = "Something went wrong please try again later";
            }
          });
        } else {
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        }
      },
    });
  }
}
