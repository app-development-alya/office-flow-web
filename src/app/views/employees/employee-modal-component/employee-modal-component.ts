import { Component, inject, Inject, Optional } from "@angular/core";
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
import {
  FormBuilder,
  FormControl,
  FormGroup,
  Validators,
} from "@angular/forms";
import { ReactiveFormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { Employee } from "../../../model/employe";
import { MatSelectModule } from "@angular/material/select";
import { MatChipsModule } from "@angular/material/chips";
import { MatIconModule } from "@angular/material/icon";
import {
  MatAutocompleteModule,
  MatAutocompleteSelectedEvent,
} from "@angular/material/autocomplete";
import { startWith, map, Observable } from "rxjs";
import { Region } from "../../../model/region";
import { ENTER, COMMA } from "@angular/cdk/keycodes";
import { RegionService } from "../../regions/region.service";
import {
  Country,
  COUNTRIES,
  findCountryByPhoneNumber,
} from "../../../../app/model/country";
import { formatDate } from "../../../common/date.format";
import { MatDatepickerModule } from "@angular/material/datepicker";

@Component({
  selector: "app-employee-modal-component",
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
    MatIconModule,
    MatAutocompleteModule,
    MatDatepickerModule,
  ],
  templateUrl: "./employee-modal-component.html",
  styleUrl: "./employee-modal-component.scss",
})
export class EmployeeModalComponent {
  readonly dialogRef = inject(MatDialogRef<EmployeeModalComponent>);
  employee?: Employee;
  employeeForm: FormGroup;
  designations: string[] = [
    "Auditor",
    "Accountant",
    "Business Development Officer",
    "Business Setup Consultant",
    "Partner",
    "Senior Auditor",
    "Software Developer",
  ];
  selectedDesignation?: string | null = null;

  separatorKeysCodes: number[] = [ENTER, COMMA];
  selectedRegions: Region[] = [];
  get regionInputControl(): FormControl {
    return this.employeeForm.get("regionInput") as FormControl;
  }
  filteredRegions: Observable<Region[]> = new Observable<Region[]>();
  regions: Region[] = [];
  isLoading = false;
  alertMessage: string | null = null;
  countries: Country[] = COUNTRIES;

  minDate = new Date(1950, 0, 1);
  maxDate = new Date();

  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: Employee,
    private regionService: RegionService
  ) {
    this.maxDate.setFullYear(this.maxDate.getFullYear() - 18);
    this.employee = data;
    this.selectedDesignation = this.designations.find(
      (designation) =>
        designation.trim().toLowerCase() ===
        this.employee?.designation?.trim().toLowerCase()
    );

    let country = findCountryByPhoneNumber(this.employee.phoneNumber ?? "");
    let birthday =
      this.employee.birthday ?? new Date(this.employee.birthday ?? "");
    this.employeeForm = this.fb.group({
      id: [this.employee.id],
      firstName: [this.employee.firstName, Validators.required],
      lastName: [this.employee.lastName, Validators.required],
      email: [this.employee.email, Validators.required],
      countryCode: [country?.code, Validators.required],
      phoneNumber: [this.employee.phoneNumber, Validators.required],
      designation: [this.selectedDesignation, Validators.required],
      regionInput: [""],
      birthday: [birthday],
    });
    this.loadRegions();
  }

  ngOnInit() {
    this.employeeForm
      .get("countryCode")
      ?.valueChanges.subscribe((selectedCode) => {
        const phoneControl = this.employeeForm.get("phoneNumber");
        if (!phoneControl) return;

        const phoneValue = phoneControl.value || "";

        // Check if phone number already starts with the country code
        if (!phoneValue.startsWith(selectedCode)) {
          phoneControl.setValue(`${selectedCode}`);
        }
      });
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
    this.regionInputControl.setValue(this.selectedRegions);
    this.filteredRegions = this.regionInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value))
    );
  }

  selectRegion(event: MatAutocompleteSelectedEvent): void {
    const selectedRegion = this.regions.find(
      (region) => region?.name?.trim() === event.option.viewValue.trim()
    );

    if (selectedRegion && !this.selectedRegions.includes(selectedRegion)) {
      this.selectedRegions.push(selectedRegion);
    }

    this.regionInputControl.setValue(selectedRegion);
    event.option.deselect();
    this.filteredRegions = this.regionInputControl.valueChanges.pipe(
      startWith(""),
      map((value) => this._filter(value))
    );
  }

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {
    let employee = this.employeeForm.value;
    employee.regions = this.selectedRegions;
    employee.phoneNumber = this.employeeForm.value.phoneNumber.replace(
      /\s+/g,
      ""
    );
    const selectedDate = this.employeeForm.get("birthday")?.value;
    const formattedBirthday = formatDate(selectedDate);
    employee.birthday = formattedBirthday;

    this.dialogRef.close(employee);
  }
}
