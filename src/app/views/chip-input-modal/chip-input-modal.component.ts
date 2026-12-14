import { Component, Inject } from "@angular/core";
import {
  ReactiveFormsModule,
  FormControl,
  Validators,
  FormGroup,
  FormBuilder,
} from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatDialogRef, MAT_DIALOG_DATA } from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { ConfirmDialogComponent } from "../confirm-dialog/confirm-dialog.component";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { MatChipsModule } from "@angular/material/chips";
import { MatIconModule } from "@angular/material/icon";
import { MatSelectModule } from "@angular/material/select";
import { CommonModule } from "@angular/common";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { map, Observable, startWith } from "rxjs";
import { Region } from "../../../app/model/region";
import { RegionService } from "../regions/region.service";

@Component({
  selector: "app-chip-input-modal",
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatSelectModule,
    MatChipsModule,
    MatIconModule,
    MatAutocompleteModule,
    CommonModule,
  ],
  templateUrl: "./chip-input-modal.component.html",
  styleUrl: "./chip-input-modal.component.scss",
})
export class ChipInputModalComponent {
  inputForm: FormGroup;
  confirmButtonTitle = "Confirm";
  cancelButtonTitle = "Cancel";
  inputControl = new FormControl("", [Validators.required]);

  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedRegions: Region[] = [];
  get regionInputControl(): FormControl {
    return this.inputForm.get("regionInput") as FormControl;
  }

  filteredRegions: Observable<Region[]> = new Observable<Region[]>();
  regions: Region[] = [];

  constructor(
    public dialogRef: MatDialogRef<ConfirmDialogComponent>,
    @Inject(MAT_DIALOG_DATA)
    public data: {
      title: string;
      placeholder?: string;
      cancelButtonTitle?: string;
      submitButtonTitle?: string;
    },
    private fb: FormBuilder,
    private regionService: RegionService,
  ) {
    if (data.submitButtonTitle)
      this.confirmButtonTitle = data.submitButtonTitle;
    if (data.cancelButtonTitle) this.cancelButtonTitle = data.cancelButtonTitle;
    this.inputForm = this.fb.group({
      regionInput: [""],
    });
    this.loadRegions();
  }

  onConfirm(): void {
    this.dialogRef.close(this.selectedRegions);
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  loadRegions() {
    this.regionService.getAllRegions().subscribe({
      next: (regions) => {
        this.regions = regions.data || [];
        this.filteredRegions = this.regionInputControl.valueChanges.pipe(
          startWith(""),
          map((value) => this._filter(value)),
        );

        if ((regions?.data?.length ?? 0) <= 1) {
          this.selectedRegions = regions.data ?? [];
        } else if (regions?.data?.length ?? 0 > 1) {
          const firstRegion = regions?.data?.[0];
          if (firstRegion) {
            this.selectedRegions.push(firstRegion);
          }
        }
      },
      error: () => {},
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
      region.name?.toLowerCase().includes(filterValue),
    );
  }

  removeRegion(region: Region): void {
    const index = this.selectedRegions.indexOf(region);

    if (index >= 0) {
      this.selectedRegions.splice(index, 1);
    }
    this.regionInputControl.setValue(this.selectedRegions);
    this.filteredRegions = this.regionInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value)),
    );
  }

  selectRegion(event: MatAutocompleteSelectedEvent): void {
    const selectedRegion = this.regions.find(
      (region) => region?.name?.trim() === event.option.viewValue.trim(),
    );

    if (selectedRegion && !this.selectedRegions.includes(selectedRegion)) {
      this.selectedRegions.push(selectedRegion);
    }

    this.regionInputControl.setValue(selectedRegion);
    event.option.deselect();
    this.filteredRegions = this.regionInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value)),
    );
  }
}
