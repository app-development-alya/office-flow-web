import { Component, computed, inject, Inject, Optional, signal } from "@angular/core";
import {
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from "@angular/material/dialog";
import { MatInputModule } from "@angular/material/input";
import { MatButtonModule } from "@angular/material/button";
import { MAT_DIALOG_DATA } from "@angular/material/dialog";
import { FormArray, FormBuilder, FormControl, FormGroup, Validators } from "@angular/forms";
import { ReactiveFormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { Period, Phase, Service, Status } from "../../../model/service";
import {
  MatChipEditedEvent,
  MatChipInputEvent,
  MatChipsModule,
} from "@angular/material/chips";
import { LiveAnnouncer } from "@angular/cdk/a11y";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatIcon } from "@angular/material/icon";
import { MatSelectModule } from "@angular/material/select";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { DocmanService } from "../../docman-sync/docman.service";
import {MatProgressSpinnerModule} from '@angular/material/progress-spinner';
import { DocmanBluePrint } from "../../../model/docman";
import { FEATURES } from "../../../common/features";

@Component({
  selector: "app-service-modal-component",
  standalone: true,
  imports: [
    MatButtonModule,
    MatDialogActions,
    MatDialogClose,
    MatDialogTitle,
    MatDialogContent,
    MatInputModule,
    ReactiveFormsModule,
    CommonModule,
    MatChipsModule,
    MatCheckboxModule,
    MatIcon,
    MatSelectModule,
    MatSlideToggleModule,
    MatProgressSpinnerModule
  ],
  templateUrl: "./service-modal.component.html",
  styleUrls: ["./service-modal.component.scss"],
})
export class ServiceModalComponent {
  readonly features = FEATURES;
  readonly dialogRef = inject(MatDialogRef<ServiceModalComponent>);
  readonly addOnBlur = true;
  readonly separatorKeysCodes = [ENTER, COMMA] as const;
  readonly statuses = signal<Status[]>([]);
  /** Positions of the statuses that ask for a reviewer */
  readonly reviewerStatusIndexes = computed(() =>
    this.statuses().flatMap((status, index) => (status.requiresReviewer ? [index] : [])),
  );
  service?: Service;
  serviceForm: FormGroup;
  periods: Period[] = [Period.Range, Period.Once];
  docmanCategories: any[] = [];
  isLoading = false;

  docmanSearchControl = new FormControl('');
  filteredDocmanCategories: any[] = [];
  isDocmanLoading = false;

  phases(): FormArray {
    return this.serviceForm.get("phases") as FormArray;
  }

  constructor(
    private fb: FormBuilder,
    private docmanManager: DocmanService,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: Service
  ) {
    this.service = data;
    if (FEATURES.docman) this.loadDocmanBlueprint();
    this.serviceForm = this.fb.group({
      name: [this.service.name, Validators.required],
      period: [this.service.period],
      docmanCategoryIds: [[]],
      statuses: [this.service.statuses, Validators.required],
      hasOfficialDeadline: [this.service.hasOfficialDeadline],
      phases: this.fb.array([]),
      hasPhase: [this.service.hasPhase],
    });
    this.statuses.set(this.service.statuses || []);
    if (FEATURES.docman) this.loadDocmanCategories();
    this.initializePhases();
  }

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {
    const updatedStatuses = this.statuses().map((status, index) => ({
      ...status,
      orderNumber: status.orderNumber || index + 1,
    }));

    this.serviceForm.get("statuses")?.setValue(updatedStatuses);
    this.dialogRef.close(this.serviceForm.value);
  }

  add(event: MatChipInputEvent): void {
    const value = (event.value || "").trim();

    if (value) {
      const newStatus: Status = { name: value };
      this.statuses.update((status) => [...status, newStatus]);
      this.updateStatusesInForm();
    }
    event.chipInput!.clear();
  }

  remove(status: Status): void {
    this.statuses.update((statuses) => {
      const index = statuses.indexOf(status);
      if (index < 0) {
        return statuses;
      }

      const updatedStatuses = [...statuses];
      updatedStatuses.splice(index, 1);
      return updatedStatuses;
    });
    this.updateStatusesInForm();
  }

  edit(status: Status, event: MatChipEditedEvent) {
    const value = event.value.trim();
    if (!value) {
      this.remove(status);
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
    this.updateStatusesInForm();
  }

  setReviewerStatuses(indexes: number[]): void {
    this.statuses.update((statuses) =>
      statuses.map((status, index) => ({
        ...status,
        requiresReviewer: indexes.includes(index),
      })),
    );
    this.updateStatusesInForm();
  }

  getPeriodLabel(period: Period): string {
    return Period[period];
  }

  private updateStatusesInForm() {
    this.serviceForm.get("statuses")?.setValue(this.statuses());
  }

  loadDocmanCategories() {
    this.isDocmanLoading = true;
    this.docmanManager.getDocmanCategories().subscribe({
      next: (categories) => {
        this.isDocmanLoading = false;
        this.docmanCategories = categories;
        this.filteredDocmanCategories = this.docmanCategories;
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
      },
      error: (error) => {
        this.isDocmanLoading = false;
      },
    });
  }

  loadDocmanBlueprint() {
    this.isDocmanLoading = true;
    let id = this.service?.id || null;
    this.docmanManager.getDocmanBlueprintData(id).subscribe({
      next: (docmanBlueprint: DocmanBluePrint) => {
        this.isDocmanLoading = false;
        if (this.service) {
          this.service.docmanCategories = docmanBlueprint?.categories || [];
          this.service.docmanBlueprintId = docmanBlueprint?.id;
          this.serviceForm.patchValue({
            docmanCategoryIds: this.service.docmanCategories
              ? this.service.docmanCategories.map(c => c.id)
              : []
          });
        }
      },
      error: (error) => {
        console.error("Error fetching Docman blueprint data:", error);
        this.isDocmanLoading = false;
      }
    });
  }

  initializePhases() {
    if (this.service?.phases) {
      this.service.phases.forEach((phase) => {
        this.addPhase(phase);
      });
    }
  }

  addPhase(phase?: Phase) {
    const phaseGroup = this.fb.group({
      id: [phase?.id || ""],
      name: [phase?.name || "", Validators.required],
      percentage: [
        phase?.percentage || 0,
        [Validators.required, Validators.min(0), Validators.max(100)],
      ],
      orderNumber: phase?.orderNumber ?? this.phases().length + 1,
    });
    this.phases().push(phaseGroup);
  }

  removePhase(index: number) {
    this.phases().removeAt(index);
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
