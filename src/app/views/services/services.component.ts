import {
  Component,
  OnInit,
  ChangeDetectorRef,
  inject,
  signal,
  ChangeDetectionStrategy,
} from "@angular/core";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatTabsModule } from "@angular/material/tabs";
import { MatTableModule } from "@angular/material/table";
import { MatButtonModule } from "@angular/material/button";
import { MatAccordion, MatExpansionPanel } from "@angular/material/expansion";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { CommonModule } from "@angular/common";
import { ServiceCategory } from "../../model/service-category";
import { Period, Phase, Service } from "../../model/service";
import { MatIcon } from "@angular/material/icon";
import {
  MatChipEditedEvent,
  MatChipInputEvent,
  MatChipsModule,
} from "@angular/material/chips";

import { COMMA, ENTER } from "@angular/cdk/keycodes";
import { MatButtonToggleModule } from "@angular/material/button-toggle";
import { Status } from "../../model/service";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatDialog } from "@angular/material/dialog";
import { ServiceModalComponent } from "../services/service-modal/service-modal.component";
import { ServiceManager } from "./service.manager";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import { ConfirmDialogComponent } from "../confirm-dialog/confirm-dialog.component";
import { InputModalComponent } from "../input-modal/input-modal.component";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatTooltipModule } from "@angular/material/tooltip";
import { DocmanService } from "../docman-sync/docman.service";
import { FEATURES } from "../../common/features";

@Component({
  selector: "app-services",
  standalone: true,
  imports: [
    MatInputModule,
    MatTableModule,
    MatButtonModule,
    MatTabsModule,
    MatExpansionPanel,
    MatAccordion,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatFormFieldModule,
    MatSelectModule,
    CommonModule,
    MatIcon,
    MatChipsModule,
    MatButtonToggleModule,
    MatCheckboxModule,
    NgbAlertModule,
    MatProgressBarModule,
    ReactiveFormsModule,
    MatSlideToggleModule,
    MatProgressSpinnerModule,
    MatTooltipModule,
  ],
  templateUrl: "./services.component.html",
  styleUrls: ["./services.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ServicesComponent implements OnInit {
  readonly features = FEATURES;
  serviceForm: FormGroup;

  readonly addOnBlur = true;
  readonly separatorKeysCodes = [ENTER, COMMA] as const;
  readonly statuses = signal<Status[]>([]);
  hasOfficialDeadline = false;
  dialog = inject(MatDialog);
  dataSource: Service[] = [];
  isLoading = false;

  alertMessage: string | null = null;
  categories: ServiceCategory[] = [];

  selectedCategory = this.categories[0]?.id;
  selectedCategoryIndex = 0;
  selectedPeriod: Period = Period.Once;

  periods: Period[] = [Period.Range, Period.Once];
  phaseFormArray = new FormArray([]);
  phasePercentageFormArray = new FormArray([]);
  docmanCategories: any[] = []; 

  docmanSearchControl = new FormControl('');
  filteredDocmanCategories: any[] = [];
  isDocmanLoading = false;

  constructor(
    private fb: FormBuilder,
    private changeDetectionRef: ChangeDetectorRef,
    private serviceManager: ServiceManager,
    private docmanManager: DocmanService
  ) {
    this.selectedCategory = this.categories[0]?.id;
    this.serviceForm = this.fb.group({
      name: ["", Validators.required],
      period: ["", Validators.required],
      docmanCategoryIds: [[]],
      statuses: ["", this.validateStatuses.bind(this)],
      hasOfficialDeadline: false,
      hasPhase: false,
      phases: this.fb.array([]),
    });

    this.loadCategories();
    if (FEATURES.docman) this.loadDocmanCategories();
    this.serviceForm.statusChanges.subscribe((status) => {
      this.changeDetectionRef.detectChanges();
    });
  }

  phases(): FormArray {
    return this.serviceForm.get("phases") as FormArray;
  }

  addPhase() {
    const phaseGroup = this.fb.group({
      name: ["", Validators.required],
      percentage: [
        0,
        [Validators.required, Validators.min(0), Validators.max(100)],
      ],
      orderNumber: this.phases().length + 1,
    });

    this.phases().push(phaseGroup);
  }

  removePhase(index: number): void {
    this.phases().removeAt(index);
  }

  newService: Service = {
    name: "",
    categoryId: "",
    statuses: this.statuses(),
  };

  panelOpenState = false;

  ngOnInit(): void {
    this.docmanSearchControl.valueChanges.subscribe((search: string | null) => {
      const value = search?.toLowerCase() || '';
      const selectedIds = this.serviceForm.get('docmanCategoryIds')?.value || [];

      this.filteredDocmanCategories = this.docmanCategories
        .filter(parent => 
          parent.name.toLowerCase().includes(value) || selectedIds.includes(parent.id)
        )
        .sort((a, b) => {
          const aSelected = selectedIds.includes(a.id);
          const bSelected = selectedIds.includes(b.id);
          return (aSelected === bSelected) ? 0 : (aSelected ? 1 : -1);
        });
    });
  }

  displayedColumns: string[] = ["name", "period", "statuses", "actions"];

  onCategoryChange(event: any) {
    this.selectedCategoryIndex = event.index;
    this.selectedCategory = this.categories[this.selectedCategoryIndex]?.id;
    this.loadServices();
  }

  togglePanel() {
    this.newService.name = "";
    this.panelOpenState = !this.panelOpenState;
    this.changeDetectionRef.detectChanges();
    this.serviceForm.reset();
  }

  loadCategories() {
    this.isLoading = true;
    this.serviceManager.getCategories().subscribe({
      next: (categories) => {
        this.categories = categories;
        this.selectedCategory = categories[0]?.id;
        this.loadServices();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again!!!";
        this.changeDetectionRef.detectChanges();
      },
    });
  }

  loadDocmanCategories() {
    this.isDocmanLoading = true;
    this.docmanManager.getDocmanCategories().subscribe({
      next: (categories) => {
        this.isDocmanLoading = false;
        this.docmanCategories = categories;
        this.filteredDocmanCategories = this.docmanCategories;
      },
      error: (error) => {
        this.isDocmanLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again!!!";
        this.changeDetectionRef.detectChanges();
      },
    });
  }

  loadServices() {
    if (!this.selectedCategory) {
      this.isLoading = false;
      this.dataSource = [];
      this.changeDetectionRef.detectChanges();
      return;
    }
    this.isLoading = true;
    this.serviceManager.getServices(this.selectedCategory).subscribe({
      next: (services) => {
        this.isLoading = false;
        this.dataSource = services;
        this.changeDetectionRef.detectChanges();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again!!!";
        this.changeDetectionRef.detectChanges();
      },
    });
  }

  addService() {
    this.isLoading = true;
    this.newService = this.serviceForm.value;
    this.newService.categoryId = this.selectedCategory;
    // this.newService.statuses = this.statuses();
    this.newService.statuses = this.statuses().map((status, index) => ({
      ...status,
      orderNumber: index + 1, // Assign order based on the current index
    }));
    const phases: Phase[] = this.serviceForm
      ?.get("phases")
      ?.value?.map((phase: Phase) => ({
        name: phase.name,
        percentage: phase.percentage,
        orderNumber: phase.orderNumber,
      }));
    this.newService.phases = phases;
    this.serviceManager.addService(this.newService).subscribe({
      next: (service) => {
        this.serviceForm?.reset();
        this.isLoading = false;
        this.dataSource = [...this.dataSource, service.service];
        this.panelOpenState = !this.panelOpenState;
        this.statuses.set([]);
        this.changeDetectionRef.detectChanges();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again!!!";
        this.changeDetectionRef.detectChanges();
      },
    });
  }

  private selectCategory(index: number) {
    this.selectedCategoryIndex = Math.max(0, Math.min(index, this.categories.length - 1));
    this.selectedCategory = this.categories[this.selectedCategoryIndex]?.id;
    this.loadServices();
  }

  private showError(error: any) {
    this.isLoading = false;
    this.alertMessage = error?.message || "Something went wrong, please try again!!!";
    this.changeDetectionRef.detectChanges();
  }

  addCategory() {
    const dialogRef = this.dialog.open(InputModalComponent, {
      data: { title: "Add Service Category", placeholder: "Category name", submitButtonTitle: "Create" },
    });
    dialogRef.afterClosed().subscribe((name?: string) => {
      if (!name?.trim()) return;
      this.isLoading = true;
      this.serviceManager.addCategory(name.trim()).subscribe({
        next: ({ serviceCategory }) => {
          this.categories = [...this.categories, serviceCategory];
          this.selectCategory(this.categories.length - 1);
        },
        error: (error) => this.showError(error),
      });
    });
  }

  renameCategory() {
    const category = this.categories[this.selectedCategoryIndex];
    if (!category) return;
    const dialogRef = this.dialog.open(InputModalComponent, {
      data: { title: "Rename Service Category", placeholder: "Category name", submitButtonTitle: "Save" },
    });
    dialogRef.componentInstance.inputControl.setValue(category.name);
    dialogRef.afterClosed().subscribe((name?: string) => {
      if (!name?.trim() || name.trim() === category.name) return;
      this.isLoading = true;
      this.serviceManager.renameCategory(category.id, name.trim()).subscribe({
        next: () => {
          this.categories = this.categories.map((c) =>
            c.id === category.id ? { ...c, name: name.trim() } : c,
          );
          this.isLoading = false;
          this.changeDetectionRef.detectChanges();
        },
        error: (error) => this.showError(error),
      });
    });
  }

  deleteCategory() {
    const category = this.categories[this.selectedCategoryIndex];
    if (!category) return;
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Delete Category",
        message: `Delete the category ${category.name}? Only a category with no services can be deleted.`,
      },
    });
    dialogRef.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.isLoading = true;
      this.serviceManager.deleteCategory(category.id).subscribe({
        next: () => {
          this.categories = this.categories.filter((c) => c.id !== category.id);
          this.selectCategory(this.selectedCategoryIndex - 1);
        },
        error: (error) => this.showError(error),
      });
    });
  }

  getPeriodLabel(period: Period): string {
    return Period[period];
  }

  deleteService(event: Event, serviceToDelete: Service) {
    event.stopImmediatePropagation();
    this.openConfirmDialog(serviceToDelete);
  }

  addStatus(event: MatChipInputEvent): void {
    const value = (event.value || "").trim();

    if (value) {
      const newStatus: Status = { name: value };
      this.statuses.update((status) => [...status, newStatus]);
      this.serviceForm.get("statuses")?.updateValueAndValidity();
    }
    event.chipInput!.clear();
  }

  removeStatus(status: Status): void {
    this.statuses.update((statuses) => {
      const index = statuses.indexOf(status);
      if (index < 0) {
        return statuses;
      }

      const updatedStatuses = [...statuses];
      updatedStatuses.splice(index, 1);

      return updatedStatuses;
    });
    this.serviceForm.get("statuses")?.updateValueAndValidity();
  }

  edit(status: Status, event: MatChipEditedEvent) {
    const value = event.value.trim();
    if (!value) {
      this.removeStatus(status);
      return;
    }

    this.statuses.update((statuses) => {
      const index = statuses.indexOf(status);
      if (index >= 0) {
        const updatedStatuses = [...statuses];
        updatedStatuses[index] = { ...updatedStatuses[index], name: value };
        return updatedStatuses;
      }
      return statuses;
    });
  }

  onOpenModal(event: Event, service?: Service) {
    event.stopImmediatePropagation();
    const dialogConfig: any = {
      maxWidth: "600px",
      width: "600px",
      data: service,
    };
    const dialogRef = this.dialog.open(ServiceModalComponent, dialogConfig);

    dialogRef.afterClosed().subscribe((result) => {
      if (result && service) {
        this.isLoading = true;
        this.changeDetectionRef.detectChanges();
        service.hasOfficialDeadline = result.hasOfficialDeadline;
        service.period = result.period;
        service.statuses = result.statuses;
        service.name = result.name;
        service.phases = result.phases;
        if (service.phases !== undefined) {
          service.hasPhase = service.phases.length > 0;
        } else {
          service.hasPhase = false;
        }
        service.docmanCategoryIds = result?.docmanCategoryIds || [];
        this.serviceManager.updateService(service).subscribe({
          next: (services: any) => {
            this.isLoading = false;
            this.dataSource = this.dataSource.map((service) =>
              service.id === result.id ? result : service,
            );
            if (services.docmanSyncFailed) {
              service.docmanCategoryIds = this.docmanCategories.filter(c =>
                service.docmanCategories?.includes(c.id))
            }
            else {
              service.docmanCategories = this.docmanCategories.filter(c =>
                service.docmanCategoryIds?.includes(c.id)
              );
            }
            this.changeDetectionRef.detectChanges();
          },
          error: (error) => {
            this.isLoading = false;
            this.alertMessage =
              error.message || "Something went wrong, please try again!!!";
            this.changeDetectionRef.detectChanges();
          },
        });
      }
    });
  }

  openConfirmDialog(serviceToDelete: Service): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete  ${serviceToDelete.name}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.changeDetectionRef.detectChanges();
        this.serviceManager.deleteService(serviceToDelete.id ?? "").subscribe({
          next: (services) => {
            this.isLoading = false;
            this.dataSource = this.dataSource.filter(
              (service) => service.id !== serviceToDelete.id,
            );
            this.changeDetectionRef.detectChanges();
          },
          error: (error) => {
            this.isLoading = false;
            this.alertMessage =
              error.message || "Something went wrong, please try again!!!";
            this.changeDetectionRef.detectChanges();
          },
        });
      }
    });
  }

  validateStatuses(
    control: AbstractControl,
  ): { [key: string]: boolean } | null {
    if (this.statuses().length === 0) {
      return { required: true };
    }
    return null;
  }

  hasPhaseChanged() {
    this.phases().clear();
    this.serviceForm.get("phases")?.reset();
  }

  getStatusColor(type: string | undefined): string | undefined {
    switch (type) {
      case "INPROGRESS":
        return "orange";
      case "COMPLETED":
        return "green";
      case "TODO":
        return "grey";
      default:
        return undefined; // Default color if no status is found
    }
  }
}
