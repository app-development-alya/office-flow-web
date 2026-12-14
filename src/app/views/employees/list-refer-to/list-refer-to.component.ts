import { CommonModule } from "@angular/common";
import { Component, ElementRef, ViewChild } from "@angular/core";
import { MatChipsModule } from "@angular/material/chips";
import { MatIconModule } from "@angular/material/icon";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatTooltipModule } from "@angular/material/tooltip";
import { Router } from "@angular/router";
import { CompanyManager } from "../../companies/company.manager";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { CompanyService } from "src/app/model/company-service";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
} from "@angular/forms";
import { map, Observable, startWith } from "rxjs";
import { Company } from "src/app/model/company";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatButtonModule } from "@angular/material/button";
import { MatInputModule } from "@angular/material/input";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { ServiceFilterRequest } from "src/app/model/service-filter-request";
import { Status } from "src/app/model/service";

export interface ReferredServiceItem {
  referralId: string;
  employeeId: string;
  employeeName: string;
  referToFirstName: string;
  referToLastName: string;
  message: string; // JSON-encoded ReferralAnswer[], or legacy plain text
  referredAt: string;
  referredBy: string;
  referredByName: string;
  companyServiceId: string;
  serviceNumber: string;
  companyId: string;
  statusId: string;
  categoryId: string;
  officialDeadLine: string | null;
  service?: CompanyService;
}

export interface ReferredServicesResponse {
  referredServices: ReferredServiceItem[];
  scope: "all" | "mine";
  pagination: { page: number; limit: number; total: number };
}

@Component({
  selector: "app-list-refer-to",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatChipsModule,
    MatTooltipModule,
    MatProgressBarModule,
    MatPaginatorModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatFormFieldModule,
    MatDatepickerModule,
    MatAutocompleteModule,
    MatIconModule,
    MatInputModule,
    MatButtonModule,
    ReactiveFormsModule,
    MatTooltipModule,
  ],
  templateUrl: "./list-refer-to.component.html",
  styleUrl: "./list-refer-to.component.scss",
})
export class ListReferToComponent {
  referrals: ReferredServiceItem[] = [];
  scope: "all" | "mine" = "mine";

  page = 1;
  limit = 99999;
  total = 0;

  isLoading = false;
  errorMessage: string | null = null;
  filterForm: FormGroup;
  companies: Company[] = [];
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();
  selectedCompanies: Company[] = [];
  get companyInputControl(): FormControl {
    return this.filterForm?.get("companyInput") as FormControl;
  }

  readonly statusOptions = [
    { label: "To do", value: "TODO" },
    { label: "In progress", value: "INPROGRESS" },
    { label: "Completed", value: "COMPLETED" },
  ];
  selectedStatuses: Status[] = [];
  skeletonRows = Array(5).fill(0);
  skeletonColumns = Array(10).fill(0);
  @ViewChild("companyInput") companyInput?: ElementRef<HTMLInputElement>;
  alertMessage: string | null = null;
  separatorKeysCodes: number[] = [ENTER, COMMA];
  filter: ServiceFilterRequest;
  currentFilter: ServiceFilterRequest;
  constructor(
    private companyService: CompanyManager,
    private router: Router,
    private fb: FormBuilder,
  ) {
    this.filterForm = this.fb.group({
      statuses: [["TODO", "INPROGRESS"]],
      startDate: [""],
      endDate: [""],
      companyInput: [""],
    });
    this.filter = {
      categories: [],
      employees: [],
      companies: [],
      startDate: null,
      endDate: null,
    };

    this.currentFilter = this.getCurrentFilterValues();
    this.loadCompanies();
  }

  ngOnInit() {
    this.load();
  }

  load() {
    this.isLoading = true;
    this.errorMessage = null;
    this.companyService
      .getAllServicesReferred(
        this.page,
        this.limit,
        this.getCurrentFilterValues(),
      )
      .subscribe({
        next: (res) => {
          this.isLoading = false;
          this.scope = res.scope;
          this.total = res.pagination.total;
          this.referrals = res.referredServices;
        },
        error: (error) => {
          this.isLoading = false;
          this.errorMessage = error.message || "Failed to load referrals";
        },
      });
  }

  onPage(event: PageEvent) {
    this.page = event.pageIndex + 1;
    this.limit = event.pageSize;
    this.load();
  }

  // Falls back to a legacy plain-text message when parsing yields nothing
  legacyText(message: string): string | null {
    try {
      JSON.parse(message);
      return null;
    } catch {
      return message;
    }
  }

  getInitials(firstName?: string, lastName?: string): string {
    return `${firstName?.charAt(0) ?? ""}${lastName?.charAt(0) ?? ""}`.toUpperCase();
  }

  onOpenModal(event: Event, referral: ReferredServiceItem) {
    event.stopImmediatePropagation();
    const url = `companies/${referral.service?.company?.id}/service/${referral.companyServiceId}`;
    this.router.navigate([url], {
      state: {
        companyService: referral.service,
        isFromReferelList: true,
      },
    });
  }

  onFilterChange(): void {
    this.page = 1;
    this.load();
  }

  onStatusToggle(value: string): void {
    const current: string[] = this.filterForm.get("statuses")?.value || [];
    const next = current.includes(value)
      ? current.filter((s) => s !== value)
      : [...current, value];
    this.filterForm.get("statuses")?.setValue(next);
    this.onFilterChange();
  }

  isStatusSelected(value: string): boolean {
    return (this.filterForm.get("statuses")?.value || []).includes(value);
  }

  loadCompanies() {
    this.companyService.getAllCompanies().subscribe({
      next: (companies) => {
        this.companies = companies.data || [];
        this.filteredCompanies = this.companyInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filterCompanies(value)),
        );
      },
      error: (error) => {
        this.alertMessage =
          error.message || "Something went wrong, please try again.";
      },
    });
  }

  private _filterCompanies(value: string | Company): Company[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "name" in value) {
      filterValue = (value as Company).name.toLowerCase();
    } else {
      filterValue = "";
    }

    return this.companies.filter((company) =>
      company.name?.toLowerCase().includes(filterValue),
    );
  }

  selectCompany(event: MatAutocompleteSelectedEvent): void {
    const selectedCompany = this.companies.find(
      (company) => company.name.trim() === event.option.viewValue.trim(),
    );

    if (selectedCompany && !this.selectedCompanies.includes(selectedCompany)) {
      this.selectedCompanies.push(selectedCompany);
    }
    if (this.companyInput && this.companyInput.nativeElement) {
      this.companyInputControl.setValue("");
      this.companyInput.nativeElement.value = "";
      this.companyInput?.nativeElement.blur();
      this.companyInput?.nativeElement.focus();
    }

    this.onFilterChange();
  }

  removeCompany(company: Company): void {
    this.companyInput?.nativeElement?.blur(); // event.stopImmediatePropagation();
    const index = this.selectedCompanies.indexOf(company);

    if (index >= 0) {
      this.selectedCompanies.splice(index, 1);
    }
    if (this.selectedCompanies.length <= 0) {
    }

    this.onFilterChange();
  }

  getCurrentFilterValues(): ServiceFilterRequest {
    console.log(
      " this.filterForm?.get",
      this.filterForm?.get("startDate")?.value,
    );
    return {
      startDate: this.filterForm?.get("startDate")?.value || null,
      endDate: this.filterForm?.get("endDate")?.value || null,
      companies: this.selectedCompanies
        .map((company) => company.id)
        .filter((id) => id !== undefined) as string[],
      statuses: this.filterForm.value.statuses?.length
        ? this.filterForm.value.statuses
        : undefined,
    };
  }
}
