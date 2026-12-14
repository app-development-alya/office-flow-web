import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { CommonModule } from "@angular/common";
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  inject,
  signal,
  ViewChild,
} from "@angular/core";
import {
  ReactiveFormsModule,
  FormGroup,
  FormArray,
  FormBuilder,
  Validators,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatButtonToggleModule } from "@angular/material/button-toggle";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatChipsModule } from "@angular/material/chips";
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
import { ServiceManager } from "../../services/service.manager";
import { ResourceManager } from "./resource-service";
import { HttpEventType } from "@angular/common/http";
import {
  Resource,
  ResourceCategory,
  ResourceResponse,
  ResourceSubCategory,
} from "../../../model/resource";
import { DocumentViewerComponent } from "../../document-viewer/document-viewer.component";
import { AuthService } from "../../auth/auth.service";
import { MatCardModule } from "@angular/material/card";

@Component({
  selector: "app-resource-listing",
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
    MatCardModule,
  ],
  templateUrl: "./resource-listing.component.html",
  styleUrl: "./resource-listing.component.scss",
})
export class ResourceListingComponent {
  @ViewChild("fileInput") fileInput!: ElementRef<HTMLInputElement>;
  selectedFile: File | null = null;
  resourceForm: FormGroup;
  uploadProgress = 0;
  isDragging = false;
  displayedColumns: string[] = ["name", "actions"];
  readonly addOnBlur = true;
  readonly separatorKeysCodes = [ENTER, COMMA] as const;
  readonly statuses = signal<Status[]>([]);
  hasOfficialDeadline = false;
  dialog = inject(MatDialog);
  dataSource: ResourceResponse[] = [];
  isLoading = false;
  role: string | null = null;
  alertMessage: string | null = null;
  categories: ResourceCategory[] = [];

  selectedCategory = this.categories[0]?.id;
  selectedSubCategory?: number | string;

  selectedCategoryIndex = 0;
  selectedPeriod: Period = Period.Once;

  periods: Period[] = [Period.Range, Period.Once];
  phaseFormArray = new FormArray([]);
  phasePercentageFormArray = new FormArray([]);
  fileInvalid = false;

  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;
  isSidebarOpen: boolean = false;

  searchTerm?: string;
  subCategories: ResourceSubCategory[] = [];

  constructor(
    private fb: FormBuilder,
    private changeDetectionRef: ChangeDetectorRef,
    private resourceManager: ResourceManager,
    private authService: AuthService,
  ) {
    this.role = this.authService.getUser()?.role?.toLowerCase() || null;
    this.selectedCategory = this.categories[0]?.id;
    this.resourceForm = this.fb.group({
      description: ["", Validators.required],
    });

    this.loadCategories();
    this.resourceForm.statusChanges.subscribe((status) => {
      this.changeDetectionRef.detectChanges();
    });

    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = this.isSidebarOpen
        ? window.innerWidth - 550
        : window.innerWidth - 200;
    });
  }

  newService: Service = {
    name: "",
    categoryId: "",
    statuses: this.statuses(),
  };

  panelOpenState = false;

  ngOnInit(): void {}

  onCategoryChange(event: any) {
    this.selectedCategoryIndex = event.index;
    this.selectedCategory = this.categories[this.selectedCategoryIndex]?.id;
    this.loadResources();
  }

  togglePanel(resource?: ResourceResponse) {
    this.selectedSubCategory = resource?.subCategoryId;
    this.newService.name = "";
    this.panelOpenState = !this.panelOpenState;
    this.changeDetectionRef.detectChanges();
    this.resourceForm.reset();
  }

  loadCategories() {
    this.isLoading = true;
    this.resourceManager.getResourcesCategory().subscribe({
      next: (categories) => {
        this.categories = categories;
        this.selectedCategory = categories[0]?.id;
        this.isLoading = false;
        this.loadResources();
      },
      error: (error) => {
        this.isLoading = false;
        this.alertMessage =
          error.message || "Something went wrong, please try again!!!";
      },
    });
  }

  loadResources() {
    if (!this.selectedCategory) {
      return;
    }
    this.isLoading = true;
    this.resourceManager
      .getResources(this.selectedCategory ?? "", this.searchTerm)
      .subscribe({
        next: (resources) => {
          this.isLoading = false;
          this.dataSource = resources;
        },
        error: (error) => {
          this.isLoading = false;
          this.alertMessage =
            error.message || "Something went wrong, please try again!!!";
        },
      });
  }

  applyFilter(event: Event) {
    const input = event.target as HTMLInputElement;
    const filterValue = input.value.trim().toLowerCase();
    this.searchTerm = filterValue;

    this.loadResources();
  }

  onUpload(): void {
    if (this.selectedFile) {
      let resource = this.resourceForm.value;
      resource.categoryId = this.selectedCategory;
      resource.subCategoryId = this.selectedSubCategory;
      resource.file = this.selectedFile;
      resource.extension = this.getFileType();
      this.uploadProgress = 1;
      this.resourceManager.addResource(resource).subscribe({
        next: (event) => {
          if (event.type === HttpEventType.UploadProgress && event.total) {
            this.uploadProgress = Math.round(
              (event.loaded / event.total) * 100,
            );
          } else if (event.type === HttpEventType.Response) {
            this.loadResources();
          }
        },
        error: (err) => {
          this.uploadProgress = 0;
          this.alertMessage = "Upload failed. Please try again.";
        },
        complete: () => {
          this.isLoading = false;
          this.uploadProgress = 0;
          this.selectedFile = null;
          this.resourceForm.get("description")?.reset();
          this.resourceForm.get("description")?.setErrors(null);
          this.resourceForm.get("description")?.markAsPristine();
          this.resourceForm.get("description")?.markAsUntouched();
          this.togglePanel();
        },
      });
    }
  }

  deleteResource(event: Event, resource: Resource) {
    event.stopImmediatePropagation();
    this.openConfirmDialog(resource);
  }

  download(event: Event, resource: Resource) {
    event.stopImmediatePropagation();
    const link = document.createElement("a");
    link.href = resource.publicUrl ?? "";
    link.target = "_blank";
    link.click();
  }

  onOpenModal(event: Event, service?: Service) {
    event.stopImmediatePropagation();
  }

  openConfirmDialog(resourceToDelete: Resource): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Are you sure you want to delete  the resource?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.isLoading = true;
        this.resourceManager.deleteResource(resourceToDelete.id).subscribe({
          next: (services) => {
            this.isLoading = false;
            this.loadResources();
          },
          error: (error) => {
            this.isLoading = false;
            this.alertMessage =
              error.message || "Something went wrong, please try again!!!";
          },
        });
      }
    });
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
      this.resourceForm.patchValue({
        description: fileNameWithoutExt,
      });
    }
  }

  removeFile(): void {
    this.selectedFile = null;
    this.resourceForm.patchValue({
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

  onRowClicked(resource: Resource): void {
    const dialogRef = this.dialog.open(DocumentViewerComponent, {
      data: resource,
      width: `${this.maxWidth}px`,
      height: `${this.maxHeight}px`,
    });

    // You can subscribe to the dialog close event if needed
    dialogRef.afterClosed().subscribe((result) => {});
  }

  isAdmin(): boolean {
    return (
      this.role?.toLowerCase() == "superadmin" ||
      this.role?.toLowerCase() === "admin" ||
      this.role?.toLowerCase() === "restrictedadmin" ||
      this.role?.toLowerCase() === "hr&marketingadmin"
    );
  }
}
