import { CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component, inject } from "@angular/core";
import {
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { MatButton, MatIconButton } from "@angular/material/button";
import { MatChipsModule } from "@angular/material/chips";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatFormField, MatLabel } from "@angular/material/form-field";
import { MatIcon, MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { toUser } from "../../model/user";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { MatDialog } from "@angular/material/dialog";
import { Router } from "@angular/router";
import { Observable, startWith, map } from "rxjs";
import { Company } from "../../model/company";
import { Pagination } from "../../model/company-service";

import { AuthService } from "../auth/auth.service";
import { CompanyModalComponent } from "../companies/company-modal/company-modal.component";
import { CompanyManager } from "../companies/company.manager";
import { ConfirmDialogComponent } from "../confirm-dialog/confirm-dialog.component";

import { ConsultancyService } from "./consultancy-service";
import { Consultancy } from "../../model/consultancy";
import { ConsultancyModalComponent } from "./consultancy-modal/consultancy-modal.component";
import { COUNTRIES, Country } from "src/app/model/country";
import { EventBusService } from "src/app/common/event-bus-service";

@Component({
  selector: "app-consultancies",
  standalone: true,
  imports: [
    MatTableModule,
    MatButton,
    MatIcon,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    CommonModule,
    MatExpansionModule,
    MatFormField,
    MatLabel,
    MatInputModule,
    NgbAlertModule,
    MatProgressBarModule,
    ReactiveFormsModule,
    MatPaginatorModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    MatIconButton,
  ],
  templateUrl: "./consultancies.component.html",
  styleUrl: "./consultancies.component.scss",
})
export class ConsultanciesComponent {
  consultancyForm: FormGroup;
  selectedCompany!: Company;
  dialog = inject(MatDialog);
  displayedColumns: string[] = ["name", "address", "email", "phone", "actions"];
  dataSource: Company[] = [];
  isLoading = false;
  alertMessage: string | null = null;

  panelOpenState = false;
  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 10,
  };

  pageIndex = 0;
  searchTerm?: string;

  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedCompanies: Company[] = [];
  get companyInputControl(): FormControl {
    return this.consultancyForm.get("companyInput") as FormControl;
  }
  filteredCompanies: Observable<Company[]> = new Observable<Company[]>();
  companies: Company[] = [];
  role: string | null = null;
  countries: Country[] = COUNTRIES;
  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;

  constructor(
    private router: Router,
    private changeDetectorRef: ChangeDetectorRef,
    private consultancyService: ConsultancyService,
    private fb: FormBuilder,
    private companyService: CompanyManager,
    private authService: AuthService,
    private eventBus: EventBusService,
  ) {
    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = window.innerWidth - 200;
    });
    this.consultancyForm = this.fb.group({
      name: ["", Validators.required],
      address: ["", Validators.required],
      email: ["", [Validators.required, this.validateEmails.bind(this)]],
      countryCode: ["+971", Validators.required],
      phoneNumber: ["+971", [Validators.required]],
      contactPerson: ["", [Validators.required]],
      companyInput: [""],
      trnNumber: [""],
    });

    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    if (this.authService.getUser() != undefined) {
      this.getUserDetail();
    }
  }

  ngOnInit() {
    this.loadconsultancies();
    this.loadCompanies();
    this.consultancyForm
      .get("countryCode")
      ?.valueChanges.subscribe((selectedCode) => {
        const phoneControl = this.consultancyForm.get("phoneNumber");
        if (!phoneControl) return;

        const phoneValue = phoneControl.value || "";

        if (!phoneValue.startsWith(selectedCode)) {
          phoneControl.setValue(`${selectedCode}`);
        }
      });
  }

  loadconsultancies() {
    this.isLoading = true;
    this.consultancyService
      .getConsultancies(this.pagination, this.searchTerm)
      .subscribe({
        next: (companies) => {
          this.isLoading = false;
          this.dataSource = companies.data || [];
          this.pagination = companies.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };
          this.changeDetectorRef.detectChanges();
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong, please try again.";
          this.changeDetectorRef.detectChanges();
        },
      });
  }

  onOpenModal(event: Event, company?: Company) {
    event.stopImmediatePropagation();

    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      height: `${this.maxHeight}px`,
      data: company,
    };

    const dialogRef = this.dialog.open(ConsultancyModalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.updateConsultancy(result);
      }
    });
  }

  onDelete(event: Event, companyToDelete: Company) {
    event.stopImmediatePropagation();
    this.openConfirmDialog(companyToDelete);
  }

  togglePanel() {
    this.panelOpenState = !this.panelOpenState;
  }

  addConsultancy() {
    if (this.consultancyForm.invalid) return;

    this.isLoading = true;
    this.alertMessage = null;
    this.consultancyForm.value.email =
      this.consultancyForm?.value?.email?.replace(/\s/g, "");
    let newConsultancy = this.consultancyForm.value;
    newConsultancy.companies = this.selectedCompanies;

    newConsultancy.phoneNumber = this.consultancyForm.value.phoneNumber.replace(
      /\s+/g,
      "",
    );

    this.consultancyService.addConsultancy(newConsultancy).subscribe({
      next: (response) => {
        this.panelOpenState = !this.panelOpenState;
        this.isLoading = false;
        this.selectedCompanies = [];
        this.loadconsultancies();
        this.consultancyForm.value.phoneNumber = "";
        this.consultancyForm.reset();
        this.consultancyForm.markAsPristine();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong please try again later";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  updateConsultancy(consultancy: Consultancy) {
    consultancy.email = consultancy?.email?.replace(/\s/g, "");
    this.isLoading = true;
    this.consultancyService.updateConsultancy(consultancy).subscribe({
      next: () => {
        this.dataSource = this.dataSource.map((comp) =>
          comp.id === consultancy.id ? consultancy : comp,
        );

        this.isLoading = false;
        this.changeDetectorRef.detectChanges();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again.";
        this.changeDetectorRef.detectChanges();
      },
    });
  }

  applyFilter(event: Event) {
    const input = event.target as HTMLInputElement;
    const filterValue = input.value.trim().toLowerCase();
    this.searchTerm = filterValue;

    if (this.searchTerm.length > 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadconsultancies();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadconsultancies();
    }
  }

  clearSearch(input: HTMLInputElement) {
    this.searchTerm = "";
    input.value = "";
    if (this.searchTerm.length > 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadconsultancies();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadconsultancies();
    }
  }

  closeAlert() {
    this.alertMessage = null;
  }

  onRowClicked(consultancy: Consultancy) {
    this.selectedCompany = consultancy;
    const url = `consultancies/${consultancy.id}`;
    this.router.navigate([url], { state: { consultancy: consultancy } });
  }

  openConfirmDialog(companyToDelete: Consultancy): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete ${companyToDelete.name}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.consultancyService
          .deleteConsultancy(companyToDelete.id!)
          .subscribe({
            next: () => {
              this.dataSource = this.dataSource.filter(
                (company) => company.id !== companyToDelete.id,
              );
              this.isLoading = false;
              this.changeDetectorRef.detectChanges();
            },
            error: (error) => {
              this.isLoading = false;
              this.alertMessage =
                error.message || "Something went wrong, please try again.";
              this.changeDetectorRef.detectChanges();
            },
          });
      }
    });
  }

  validateEmails(control: FormControl) {
    const emailRegex =
      /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
    const emailList = control.value
      ?.split(",")
      ?.map((email: string) => email?.trim());

    if (!emailList?.every((email: string) => emailRegex?.test(email))) {
      return { invalidEmails: true };
    }
    return null;
  }

  onPageChange(event?: PageEvent) {
    if (event) {
      if (this.pagination.pageSize !== event.pageSize) {
        this.pagination.pageSize = event.pageSize;
        this.pagination.currentPage = 1;
        this.pageIndex = 0;
      } else {
        this.pagination.currentPage = (event.pageIndex || 0) + 1;
        this.pageIndex = event.pageIndex || 0;
      }
      this.loadconsultancies();
    }
  }

  loadCompanies() {
    this.companyService.getAllCompanies().subscribe({
      next: (companies) => {
        this.companies = companies.data || [];
        this.filteredCompanies = this.companyInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filter(value)),
        );

        if ((companies?.data?.length ?? 0) <= 1) {
          this.consultancyForm.get("companyInput")?.clearValidators();
          this.consultancyForm.get("companyInput")?.updateValueAndValidity();
          this.selectedCompanies = companies.data ?? [];
        }
      },
      error: () => {
        this.consultancyForm.get("companyInput")?.clearValidators();
        this.consultancyForm.get("companyInput")?.updateValueAndValidity();
      },
    });
  }

  private _filter(value: string | Company): Company[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "name" in value) {
      filterValue = (value as Company)?.name?.toLowerCase() ?? "";
    } else {
      filterValue = "";
    }

    return this.companies.filter((company) =>
      company.name?.toLowerCase().includes(filterValue),
    );
  }

  removeCompany(company: Company): void {
    const index = this.selectedCompanies.indexOf(company);

    if (index >= 0) {
      this.selectedCompanies.splice(index, 1);
    }
    this.companyInputControl.setValue(this.selectedCompanies);
    this.filteredCompanies = this.companyInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value)),
    );
  }

  selectCompany(event: MatAutocompleteSelectedEvent): void {
    const selectedCompany = this.companies.find(
      (company) => company?.name?.trim() === event.option.viewValue.trim(),
    );

    if (selectedCompany && !this.selectedCompanies.includes(selectedCompany)) {
      this.selectedCompanies.push(selectedCompany);
    }

    this.companyInputControl.setValue(selectedCompany);
    event.option.deselect();
    this.filteredCompanies = this.companyInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value)),
    );
  }

  getUserDetail() {
    this.authService.getUserDetail().subscribe({
      next: (response) => {
        const currentUser = this.authService.getUser();
        if (currentUser) {
          const user = toUser(response);
          currentUser.role = user.role;
          currentUser.employeeId = user.employeeId ?? "-1";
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

  isSuperAdmin(): boolean {
    return this.role?.toLowerCase() == "superadmin";
  }

  emailList(element: any): string[] {
    return String(element?.email ?? "")
      .split(/[,;]/)
      .map((e) => e.trim())
      .filter(Boolean);
  }

  initials(name?: string | null): string {
    const parts = (name || "?").trim().split(/\s+/);
    return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase();
  }

  trackById = (_: number, row: any) => row?.id ?? row;
}
