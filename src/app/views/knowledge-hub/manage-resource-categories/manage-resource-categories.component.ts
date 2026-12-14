import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { CommonModule } from "@angular/common";
import { ChangeDetectorRef, Component, inject, signal } from "@angular/core";
import {
  ReactiveFormsModule,
  FormGroup,
  FormArray,
  FormBuilder,
  Validators,
  AbstractControl,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatButtonToggleModule } from "@angular/material/button-toggle";
import { MatCheckboxModule } from "@angular/material/checkbox";
import {
  MatChipsModule,
  MatChipInputEvent,
  MatChipEditedEvent,
} from "@angular/material/chips";
import { MatDialog } from "@angular/material/dialog";
import { MatExpansionPanel, MatAccordion } from "@angular/material/expansion";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIcon } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MatSelectModule } from "@angular/material/select";
import { MatSlideToggleModule } from "@angular/material/slide-toggle";
import { MatTableModule } from "@angular/material/table";
import { MatTabsModule } from "@angular/material/tabs";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { NgbAlertModule } from "@ng-bootstrap/ng-bootstrap";
import { Status, Service, Period, Phase } from "../../../model/service";
import { ServiceCategory } from "../../../model/service-category";
import { ConfirmDialogComponent } from "../../confirm-dialog/confirm-dialog.component";
import { ServiceModalComponent } from "../../services/service-modal/service-modal.component";
import { ServiceManager } from "../../services/service.manager";
import { ResourceManager } from "../resource-listing/resource-service";
import { ResourceCategory, ResourceSubCategory } from "../../../model/resource";
import { InputModalComponent } from "../../input-modal/input-modal.component";

@Component({
  selector: "app-manage-resource-categories",
  standalone: true,
  imports: [
    MatInputModule,
    MatTableModule,
    MatButtonModule,
    MatTabsModule,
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
  ],
  templateUrl: "./manage-resource-categories.component.html",
  styleUrl: "./manage-resource-categories.component.scss",
})
export class ManageResourceCategoriesComponent {
  categoryForm: FormGroup;
  subCategoryForm: FormGroup;
  readonly addOnBlur = true;
  readonly separatorKeysCodes = [ENTER, COMMA] as const;
  readonly statuses = signal<Status[]>([]);
  hasOfficialDeadline = false;
  dialog = inject(MatDialog);
  dataSource: ResourceCategory[] = [];
  isLoading = false;

  alertMessage: string | null = null;
  categories: ResourceCategory[] = [];
  subCategories: ResourceSubCategory[] = [];

  selectedCategory = this.categories[0]?.id;
  selectedCategoryIndex = 0;
  selectedPeriod: Period = Period.Once;

  periods: Period[] = [Period.Range, Period.Once];
  phaseFormArray = new FormArray([]);
  phasePercentageFormArray = new FormArray([]);

  constructor(
    private fb: FormBuilder,
    private changeDetectionRef: ChangeDetectorRef,
    private resourceManager: ResourceManager
  ) {
    this.selectedCategory = this.categories[0]?.id;
    this.categoryForm = this.fb.group({
      name: ["", Validators.required],
    });

    this.subCategoryForm = this.fb.group({
      name: ["", Validators.required],
    });

    this.loadCategories();
  }

  newCategory: ResourceCategory = {
    name: "",
  };

  newSubCategory: ResourceSubCategory = {
    name: "",
  };

  panelOpenState = false;

  panelStateForSubCategory = false;

  ngOnInit(): void {}

  displayedColumns: string[] = ["name", "actions"];

  onCategoryChange(event: any) {
    this.selectedCategoryIndex = event.index;
    this.selectedCategory = this.categories[this.selectedCategoryIndex]?.id;
  }

  togglePanel() {
    this.newCategory.name = "";
    this.panelOpenState = !this.panelOpenState;
    this.changeDetectionRef.detectChanges();
    this.categoryForm.reset();
  }

  togglePanelForSubCategory(category: ResourceCategory) {
    this.selectedCategory = category.id;
    this.newSubCategory.name = "";
    this.panelStateForSubCategory = !this.panelStateForSubCategory;
    this.changeDetectionRef.detectChanges();
    this.categoryForm.reset();
  }

  loadCategories() {
    this.isLoading = true;
    this.resourceManager.getResourcesCategory().subscribe({
      next: (categories) => {
        this.isLoading = false;
        this.categories = categories ?? [];
        this.selectedCategory = categories[0]?.id;
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again!!!";
        this.changeDetectionRef.detectChanges();
      },
    });
  }

  addCategory(): void {
    const dialogRef = this.dialog.open(InputModalComponent, {
      data: {
        title: "Add New Category",
        placeholder: "Category Name",
        submitButtonTitle: "Create",
      },
    });

    dialogRef.afterClosed().subscribe((categoryName) => {
      if (categoryName) {
        this.isLoading = true;
        const newCategory = {
          name: categoryName,
        };

        this.resourceManager.addResourceCategory(newCategory).subscribe({
          next: (service) => {
            this.loadCategories();
            // this.alertMessage = "Category added successfully!";
            this.isLoading = false;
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

  // addSubCategory() {
  //   this.isLoading = true;
  //   this.newSubCategory = this.subCategoryForm.value;
  //   this.newSubCategory.categoryId = this.selectedCategory;
  //   this.resourceManager.addResourceSubCategory(this.newSubCategory).subscribe({
  //     next: (service) => {
  //       this.categoryForm?.reset();
  //       this.panelStateForSubCategory = !this.panelStateForSubCategory;
  //       this.loadCategories();
  //     },
  //     error: (error) => {
  //       this.isLoading = false;
  //       this.alertMessage =
  //         error.message || "Something went wrong, please try again!!!";
  //       this.changeDetectionRef.detectChanges();
  //     },
  //   });
  // }

  // component.ts
  addSubCategory(category: ResourceSubCategory): void {
    const dialogRef = this.dialog.open(InputModalComponent, {
      data: {
        title: "Add New Subcategory",
        placeholder: "Subcategory Name",
        submitButtonTitle: "Create",
      },
    });

    dialogRef.afterClosed().subscribe((subCategoryName) => {
      if (subCategoryName) {
        this.isLoading = true;
        const newSubCategory = {
          name: subCategoryName,
          categoryId: category.id, // Use the passed category's ID
        };

        this.resourceManager.addResourceSubCategory(newSubCategory).subscribe({
          next: (service) => {
            this.loadCategories();
            // this.alertMessage = "Subcategory added successfully!";
            this.isLoading = false;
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

  deleteSubCategory(event: Event, categoryToDelete: ResourceSubCategory) {
    event.stopImmediatePropagation();
    this.openConfirmDialog(categoryToDelete);
  }

  openConfirmDialog(categoryToDelete: ResourceSubCategory): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete  ${categoryToDelete.name}?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.changeDetectionRef.detectChanges();
        this.resourceManager
          .deleteResourceSubCategory(categoryToDelete.id ?? "")
          .subscribe({
            next: (services) => {
              this.isLoading = false;
              this.loadCategories();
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

  // Add this method to your component
  deleteCategory(event: Event, category: ResourceCategory) {
    event.stopPropagation();

    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Delete Category",
        message: `Are you sure you want to delete "${category.name}" and all its resources?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.resourceManager
          .deleteResourceCategory(category.id ?? "")
          .subscribe({
            next: () => {
              this.loadCategories();
              this.isLoading = false;
            },
            error: (error) => {
              this.isLoading = false;
              this.alertMessage = error.message || "Failed to delete category";
            },
          });
      }
    });
  }
}
