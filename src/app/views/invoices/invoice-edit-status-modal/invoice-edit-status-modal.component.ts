import { CommonModule } from "@angular/common";
import {
  Component,
  ElementRef,
  inject,
  Inject,
  Optional,
  ViewChild,
} from "@angular/core";
import {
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
  MatDialogRef,
} from "@angular/material/dialog";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatTableModule } from "@angular/material/table";
import { Router } from "@angular/router";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { AuthService } from "../../auth/auth.service";
import { CompanyManager } from "../../companies/company.manager";
import { CompanyService, Pagination } from "../../../model/company-service";
import { MatChipsModule } from "@angular/material/chips";
import { MatGridListModule } from "@angular/material/grid-list";
import { MatSelectModule } from "@angular/material/select";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
  MatAutocompleteTrigger,
} from "@angular/material/autocomplete";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { map, Observable, startWith } from "rxjs";
import { Company } from "../../../model/company";
import { InvoiceFilterRequest } from "../../../model/invoice-filter-request";
import { subDays, startOfToday, endOfToday } from "date-fns";
import { InvoiceDetail } from "../../../model/invoice";
import { dateRangeValidator } from "../../../../app/common/validator";
import { ConsultancyService } from "../../consultancies/consultancy-service";
import { Consultancy } from "../../../model/consultancy";

@Component({
  selector: "app-invoice-edit-status-modal",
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
    MatGridListModule,
    MatChipsModule,
    MatAutocompleteModule,
    MatIconModule,
  ],
  templateUrl: "./invoice-edit-status-modal.component.html",
  styleUrl: "./invoice-edit-status-modal.component.scss",
})
export class InvoiceEditStatusModalComponent {
  @ViewChild("targetElement", { static: false }) targetElement!: ElementRef;
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  @ViewChild(MatAutocompleteTrigger)
  autocompleteTrigger?: MatAutocompleteTrigger;
  readonly dialogRef = inject(MatDialogRef<InvoiceEditStatusModalComponent>);
  invoiceForm!: FormGroup;
  isLoading = false;
  alertMessage: string | null = null;
  service!: CompanyService;

  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedCompanies: Company[] = [];

  filter: InvoiceFilterRequest;
  currentFilter: InvoiceFilterRequest;
  companies: Company[] = [];
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();

  get companyInputControl(): FormControl {
    return this.invoiceForm?.get("companyInput") as FormControl;
  }

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 999999,
  };
  invoices: InvoiceDetail[] = [];
  consultancies: Consultancy[] = [];

  constructor(
    private fb: FormBuilder,
    private companyManager: CompanyManager,
    private router: Router,
    private authService: AuthService,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: any,
    private consultancyService: ConsultancyService,
  ) {
    this.service = data;
    if (this.service.company) {
      this.selectedCompanies.push(this.service.company);
    }
    this.filter = {
      paid: null,
      companies: [],
      fromDate: subDays(startOfToday(), 365).toISOString(),
      toDate: endOfToday().toISOString(),
    };

    this.currentFilter = this.getCurrentFilterValues();
  }

  ngOnInit(): void {
    this.invoiceForm = this.fb.group(
      {
        status: null,
        fromDate: new FormControl(subDays(startOfToday(), 365)),
        toDate: new FormControl(endOfToday()),
        invoice: null,
        remarks: ["Invoice issued with other service"],
        company: null,
      },
      { validators: dateRangeValidator() },
    );

    this.currentFilter = this.getCurrentFilterValues();

    this.invoiceForm.valueChanges.subscribe(() => {
      this.currentFilter = this.getCurrentFilterValues();
    });
    this.loadCompanies();
  }

  onSave() {
    this.updateInvoiceStatusAndRemarks();
  }

  onCancel() {
    this.dialogRef.close();
  }

  loadCompanies() {
    this.isLoading = true;
    this.companyManager.getCompanies(this.pagination).subscribe({
      next: (companies) => {
        this.companies = companies.data || [];

        let selectedCompanies = this.companies.find(
          (company) => company.id === this.service.company?.id,
        );

        this.invoiceForm.patchValue({
          company: selectedCompanies,
        });

        this.getInvoices();
      },
      error: (error) => {
        this.isLoading = false;
      },
    });
  }

  updateInvoiceStatusAndRemarks() {
    this.isLoading = true;
    const invoice = this.invoiceForm?.value.invoice;
    const remarks = this.invoiceForm?.value.remarks;
    this.companyManager
      .updateInvoiceStatusAndRemarks(
        this.service.id ?? "",
        remarks,
        true,
        invoice?.invoiceNumber,
      )
      .subscribe({
        next: (companyService) => {
          this.dialogRef.close(companyService);
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  compareStartAndEndDates() {
    const fromDate = this.invoiceForm.get("fromDate")?.value;
    const toDate = this.invoiceForm.get("toDate")?.value;

    let isStartAndEndDateValid =
      !fromDate || !toDate || new Date(fromDate) <= new Date(toDate);

    if (!isStartAndEndDateValid) {
      this.invoiceForm.get("fromDate")?.setErrors({ dateInvalid: true });
      this.invoiceForm.get("toDate")?.setErrors({ dateInvalid: true });
    } else {
      this.invoiceForm.get("fromDate")?.setErrors(null);
      this.invoiceForm.get("toDate")?.setErrors(null);
      this.currentFilter = this.getCurrentFilterValues();
      this.getInvoices();
    }
  }

  getCurrentFilterValues(): InvoiceFilterRequest {
    return {
      categories: this.invoiceForm?.get("categories")?.value || [],
      paid: this.invoiceForm?.get("status")?.value ?? null,
      fromDate: this.invoiceForm?.get("fromDate")?.value || null,
      toDate: this.invoiceForm?.get("toDate")?.value || null,
      companies: this.selectedCompanies
        .map((company) => company.id)
        .filter((id) => id !== undefined) as string[],
    };
  }

  onStatusChange(event: any): void {
    this.currentFilter = this.getCurrentFilterValues();
    this.getInvoices();
  }

  onCompanyChange(event: any): void {
    let selectedCompany = this.invoiceForm.get("company")?.value;
    this.selectedCompanies = [];
    this.selectedCompanies.push(selectedCompany);
    this.currentFilter = this.getCurrentFilterValues();
    this.getInvoices();
  }

  getInvoices() {
    this.isLoading = true;
    this.companyManager
      .fetchAllInvoices(this.currentFilter, this.pagination)
      .subscribe({
        next: (invoices) => {
          this.invoices = invoices.data || [];
          this.isLoading = false;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong please try again later";
        },
      });
  }

  closeAlert() {}
}
