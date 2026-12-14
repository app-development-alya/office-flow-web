import {
  ChangeDetectorRef,
  Component,
  inject,
  Inject,
  Optional,
} from "@angular/core";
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
import { FormBuilder, FormControl, FormGroup } from "@angular/forms";
import { ReactiveFormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { MatSelectModule } from "@angular/material/select";
import { EmployeeRegion } from "../../../../model/employee-region";
import { Region } from "../../../../model/region";
import { RegionService } from "../../region.service";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { Observable, startWith, map } from "rxjs";
import { MatChipsModule } from "@angular/material/chips";
import { MatIconModule } from "@angular/material/icon";

@Component({
  selector: "app-employee-region-modal",
  standalone: true,
  imports: [
    MatButtonModule,
    MatDialogActions,
    MatDialogTitle,
    MatDialogContent,
    MatInputModule,
    ReactiveFormsModule,
    CommonModule,
    MatSelectModule,
    MatChipsModule,
    MatAutocompleteModule,
    MatIconModule,
  ],
  templateUrl: "./employee.region.modal.component.html",
  styleUrl: "./employee.region.modal.component.scss",
})
export class EmployeeRegionModalComponent {
  readonly dialogRef = inject(MatDialogRef<EmployeeRegionModalComponent>);
  employeeRegion?: EmployeeRegion;
  employeeForm: FormGroup;
  regions: Region[] = [];
  isLoading = false;
  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedRegions: Region[] = [];
  get regionInputControl(): FormControl {
    return this.employeeForm.get("regionInput") as FormControl;
  }
  filteredRegions: Observable<Region[]> = new Observable<Region[]>();
  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: EmployeeRegion,
    private regionService: RegionService,
    private changeDetectorRef: ChangeDetectorRef
  ) {
    this.employeeRegion = data;

    this.employeeForm = this.fb.group({
      id: [this.employeeRegion.employeeId],
      regionInput: [""],
    });
    this.loadRegions();
  }

  loadRegions() {
    this.isLoading = true;
    this.regionService.getAllRegions().subscribe({
      next: (regions) => {
        this.isLoading = false;
        this.regions = regions.data || [];
        this.filteredRegions = this.regionInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filter(value))
        );
        this.selectedRegions = this.regions.filter((region) =>
          this.data?.regions?.some((dataRegion) => dataRegion.id === region.id)
        );
      },
      error: (error) => {
        this.isLoading = false;
      },
    });
  }

  private _filter(value: string | Region): Region[] {
    let filterValue: string;

    if (typeof value === "string") {
      filterValue = value.toLowerCase();
    } else if (typeof value === "object" && value !== null && "name" in value) {
      filterValue = (value as Region)?.name?.toLowerCase() ?? "";
    } else {
      filterValue = "";
    }

    return this.regions.filter((region) =>
      region.name?.toLowerCase().includes(filterValue)
    );
  }

  removeRegion(region: Region): void {
    const index = this.selectedRegions.indexOf(region);

    if (index >= 0) {
      this.selectedRegions.splice(index, 1);
    }
  }

  selectRegion(event: MatAutocompleteSelectedEvent): void {
    const selectedRegion = this.regions.find(
      (region) => region?.name?.trim() === event.option.viewValue.trim()
    );

    if (selectedRegion && !this.selectedRegions.includes(selectedRegion)) {
      this.selectedRegions.push(selectedRegion);
    }

    this.regionInputControl.setValue("");
    event.option.deselect();
  }

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {
    this.dialogRef.close(this.selectedRegions);
  }
}
