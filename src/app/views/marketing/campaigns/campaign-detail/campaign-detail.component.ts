import { Component, ElementRef, ViewChild } from "@angular/core";
import { Campaign } from "../../../../model/campaign";
import { SelectionModel } from "@angular/cdk/collections";
import { Pagination } from "../../../../model/company-service";
import { MatPaginatorModule, PageEvent } from "@angular/material/paginator";
import { ActivatedRoute, Router } from "@angular/router";
import { CampaignService } from "../campaign-service";
import { UserService } from "../../../users/user.service";
import { User } from "../../../../model/user";
import { MatTableModule } from "@angular/material/table";
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatIconModule } from "@angular/material/icon";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import {
  BreadcrumbComponent,
  BreadcrumbItemComponent,
  FormModule,
} from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import {
  FormGroup,
  FormControl,
  FormBuilder,
  ReactiveFormsModule,
  FormsModule,
} from "@angular/forms";
import { map, Observable, startWith } from "rxjs";
import { MatFormField, MatInputModule } from "@angular/material/input";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatChipsModule } from "@angular/material/chips";
import { MatExpansionModule } from "@angular/material/expansion";
import { MatSelectModule } from "@angular/material/select";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";

export interface CampaignUser {
  user: User;
  deviceCount: number;
  sendCount: number;
  lastSentAt: string | null;
}

@Component({
  selector: "app-campaign-detail",
  standalone: true,
  imports: [
    CommonModule,
    MatTableModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatCardModule,
    MatProgressBarModule,
    MatPaginatorModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    NgbAlertModule,
    MatProgressSpinnerModule,
    MatFormFieldModule,
    MatFormField,
    MatInputModule,
    FormsModule,
    ReactiveFormsModule,
    MatChipsModule,
    MatExpansionModule,
    MatSelectModule,
    MatAutocompleteModule,
  ],
  templateUrl: "./campaign-detail.component.html",
  styleUrl: "./campaign-detail.component.scss",
})
export class CampaignDetailComponent {
  @ViewChild("rolesInput") roleInput?: ElementRef<HTMLInputElement>;
  campaign?: Campaign;
  users: CampaignUser[] = [];
  displayedColumns: string[] = ["select", "user", "sendCount", "lastSentAt"];
  selection = new SelectionModel<CampaignUser>(true, []);

  isLoading = false;
  isSending = false;
  alertMessage: string | null = null;
  totalUsers = 0;

  pagination: Pagination = {
    totalPages: 0,
    totalRecords: 0,
    currentPage: 1,
    pageSize: 10,
  };
  pageIndex = 0;

  campaignId!: number;

  private selectedUserIds = new Set<string>();

  get selectedCount(): number {
    return this.selectedUserIds.size;
  }

  private isSyncingSelection = false;

  filterForm: FormGroup;
  isFilterPanelOpen = false;

  roles: string[] = [
    "AccountingAdmin",
    "Admin",
    "Employee",
    "HR&MarketingAdmin",
    "PROAdmin",
    "RestrictedAdmin",
    "RestrictedEmployee",
    "SuperAdmin",
    "ReviewAdmin",
    "User",
    "Consultant",
  ];

  selectedRoles: string[] = ["User", "Consultant"];

  get rolesInputControl(): FormControl {
    return this.filterForm?.get("rolesInput") as FormControl;
  }

  filteredRoles: Observable<string[]> = new Observable<string[]>();
  separatorKeysCodes: number[] = [ENTER, COMMA];

  searchTerm?: string;
  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private campaignService: CampaignService,
    private userService: UserService,
    private fb: FormBuilder,
  ) {
    this.filterForm = this.fb.group({
      rolesInput: [""],
    });
  }

  ngOnInit(): void {
    this.campaignId = +this.route.snapshot.paramMap.get("id")!;
    if (!this.campaignId) {
      this.router.navigate(["/campaigns"]);
      return;
    }
    this.loadCampaign();
    this.loadUsers();

    this.selection.changed.subscribe((change) => {
      // CRITICAL FIX: Stop if we are manually syncing during page load
      if (this.isSyncingSelection) return;

      change.added.forEach((row) => {
        const id = row.user?.id;
        if (typeof id === "string" && id.trim() !== "") {
          this.selectedUserIds.add(id);
        }
      });

      change.removed.forEach((row) => {
        const id = row.user?.id;
        if (typeof id === "string" && id.trim() !== "") {
          this.selectedUserIds.delete(id);
        }
      });
    });

    this.filteredRoles = this.rolesInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filterRoles(value)),
    );
  }

  loadCampaign() {
    this.isLoading = true;
    this.campaignService.getCampaignById(this.campaignId).subscribe({
      next: (camp) => {
        this.campaign = camp;
        this.isLoading = false;
      },
      error: () => {
        this.alertMessage = "Failed to load campaign";
        this.isLoading = false;
      },
    });
  }

  loadUsers() {
    this.isLoading = true;
    this.campaignService
      .getCampaignUsers(
        this.campaignId,
        this.pagination,
        this.selectedRoles,
        this.searchTerm,
      )
      .subscribe({
        next: (users) => {
          this.isLoading = false;
          this.users = users.data || [];
          this.pagination = users.pagination || {
            totalPages: 0,
            totalRecords: 0,
            currentPage: 1,
            pageSize: 10,
          };

          this.isSyncingSelection = true;

          this.selection.clear();

          this.users.forEach((row) => {
            const id = row.user?.id;
            if (
              typeof id === "string" &&
              id.trim() !== "" &&
              this.selectedUserIds.has(id)
            ) {
              this.selection.select(row);
            }
          });

          this.isSyncingSelection = false;
        },
        error: (err) => {
          this.isLoading = false;
          console.error("Error fetching users", err);
        },
      });
  }

  private getUserId(row: CampaignUser): string | null {
    return row.user?.id ?? null;
  }

  masterToggle() {
    if (this.isAllSelected()) {
      this.users.forEach((row) => {
        const id = this.getUserId(row);
        this.selection.deselect(row);
        if (id) this.selectedUserIds.delete(id);
      });
    } else {
      this.users.forEach((row) => {
        const id = this.getUserId(row);
        this.selection.select(row);
        if (id) this.selectedUserIds.add(id);
      });
    }
  }

  isAllSelected() {
    return (
      this.users.length > 0 &&
      this.users.every(
        (row) => row.user?.id != null && this.selectedUserIds.has(row.user.id),
      )
    );
  }
  trackByUserId(_: number, row: CampaignUser) {
    return row.user.id;
  }

  hasSelection() {
    return this.selectedUserIds.size > 0;
  }

  sendToSelected() {
    const userIds = Array.from(this.selectedUserIds);
    if (userIds.length === 0) return;
    this.sendCampaign(userIds);
  }

  sendToAll() {
    this.sendCampaign(); // no userIds = send to all
  }

  private sendCampaign(userIds?: string[]) {
    this.isSending = true;
    this.alertMessage = null;

    this.campaignService.sendCampaign(this.campaignId, userIds).subscribe({
      next: (res) => {
        this.alertMessage = `Campaign sent successfully. `;
        this.selection.clear();
        this.selectedUserIds.clear(); // Add this line
        this.loadCampaign();
        this.loadUsers();
        this.isSending = false;
      },
      error: (err) => {
        this.alertMessage = err.message || "Failed to send campaign";
        this.isSending = false;
      },
    });
  }

  onPageChange(event: PageEvent) {
    this.pagination.pageSize = event.pageSize;
    this.pagination.currentPage = event.pageIndex + 1;
    this.pageIndex = event.pageIndex;
    this.loadUsers();
  }

  closeAlert() {
    this.alertMessage = null;
  }

  clearFilterAndGetFetchUsers() {
    this.selectedRoles = [];
    this.searchTerm = "";
    this.loadUsers();
  }

  applySearchFilter(event: Event) {
    const input = event.target as HTMLInputElement;
    const filterValue = input.value.trim().toLowerCase();
    this.searchTerm = filterValue;

    if (this.searchTerm.length > 2) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadUsers();
    } else if (this.searchTerm.length === 0 || undefined) {
      this.pagination.currentPage = 1;
      this.pageIndex = 0;
      this.loadUsers();
    }
  }

  applyFilter() {
    this.togglePanel();
    this.loadUsers();
  }

  private _filterRoles(value: string | String): string[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "type" in value) {
      filterValue = (value as String).toLowerCase() || "";
    } else {
      filterValue = "";
    }
    return this.roles.filter((status) =>
      status.toLowerCase().includes(filterValue),
    );
  }

  selectRole(event: MatAutocompleteSelectedEvent): void {
    const selectedRole = this.roles.find(
      (role) =>
        role.toLowerCase().trim() ===
        event.option.viewValue.toLowerCase().trim(),
    );

    if (selectedRole && !this.selectedRoles.includes(selectedRole)) {
      this.selectedRoles.push(selectedRole);
    }

    setTimeout(() => {
      this.rolesInputControl.setValue("");
      this.rolesInputControl.markAsPristine();
      this.rolesInputControl.markAsUntouched();

      if (this.roleInput) {
        this.roleInput.nativeElement.value = "";
        this.roleInput.nativeElement.blur();
      }
    });

    event.option.deselect();
  }

  removeRole(status: string): void {
    this.roleInput?.nativeElement?.blur(); // event.stopImmediatePropagation();
    const index = this.selectedRoles.indexOf(status);
    if (index >= 0) {
      this.selectedRoles.splice(index, 1);
    }
  }

  displayEmpty = () => "";

  togglePanel() {
    this.isFilterPanelOpen = !this.isFilterPanelOpen;
  }

  isFilterChanged(): boolean {
    return false;
  }
}
