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
import { FormBuilder, FormGroup, Validators } from "@angular/forms";
import { ReactiveFormsModule } from "@angular/forms";
import { CommonModule } from "@angular/common";
import { MatSelectModule } from "@angular/material/select";
import { Region } from "../../../model/region";

@Component({
  selector: "app-region-modal",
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
  ],
  templateUrl: "./region-modal.component.html",
  styleUrl: "./region-modal.component.scss",
})
export class RegionModalComponent {
  readonly dialogRef = inject(MatDialogRef<RegionModalComponent>);
  region?: Region;
  regionForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    @Optional() @Inject(MAT_DIALOG_DATA) public data: Region
  ) {
    this.region = data;

    this.regionForm = this.fb.group({
      id: [this.region.id],
      name: [this.region.name, Validators.required],
    });
  }

  onCancel() {
    this.dialogRef.close();
  }

  onSave() {
    let region = this.regionForm.value;
    this.dialogRef.close(region);
  }
}
