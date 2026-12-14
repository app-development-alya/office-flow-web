import { Component } from "@angular/core";
import { MatDialog, MatDialogModule } from "@angular/material/dialog";
import { MatSnackBar } from "@angular/material/snack-bar";
import { QuestionnaireTemplate } from "../../model/questionnaire";
import { TemplateFormDialogComponent } from "./template-form-dialog/template-form-dialog.component";
import { LeadManager } from "../marketing/leads/leads.manager";
import { CommonModule } from "@angular/common";
import { ReactiveFormsModule } from "@angular/forms";
import { MatButtonModule } from "@angular/material/button";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatTableModule } from "@angular/material/table";
import { BreadcrumbComponent, BreadcrumbItemComponent } from "@coreui/angular";
import { ConfirmDialogComponent } from "../confirm-dialog/confirm-dialog.component";
import { MatProgressBarModule } from "@angular/material/progress-bar";

@Component({
  selector: "app-questionnaire-template-list",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    BreadcrumbComponent,
    BreadcrumbItemComponent,
    MatProgressBarModule,
  ],
  templateUrl: "./questionnaire-template-list.component.html",
  styleUrl: "./questionnaire-template-list.component.scss",
})
export class QuestionnaireTemplateListComponent {
  templates: QuestionnaireTemplate[] = [];
  displayedColumns = ["name", "questionCount", "createdAt", "actions"];
  loading = false;

  constructor(
    private templateService: LeadManager,
    private dialog: MatDialog,
    private snackBar: MatSnackBar,
  ) {}

  ngOnInit(): void {
    this.loadTemplates();
  }

  loadTemplates(): void {
    this.loading = true;
    this.templateService.getTemplates().subscribe({
      next: (data) => {
        this.templates = data;
        this.loading = false;
      },
      error: () => {
        this.snackBar.open("Failed to load templates", "Close", {
          duration: 3000,
        });
        this.loading = false;
      },
    });
  }

  openCreateDialog(): void {
    const ref = this.dialog.open(TemplateFormDialogComponent, {
      width: "95vw",
      maxHeight: "90vh",
      data: { mode: "create" },
    });

    ref.afterClosed().subscribe((result) => {
      if (result) this.loadTemplates();
    });
  }

  openEditDialog(template: QuestionnaireTemplate): void {
    const ref = this.dialog.open(TemplateFormDialogComponent, {
      width: "95vw",
      maxHeight: "90vh",
      data: { mode: "edit", template },
    });

    ref.afterClosed().subscribe((result) => {
      if (result) this.loadTemplates();
    });
  }

  deleteTemplate(template: QuestionnaireTemplate): void {
    const dialogRef = this.dialog.open(ConfirmDialogComponent, {
      width: "350px",
      data: {
        title: "Confirm Delete",
        message: `Delete template "${template.name}"?`,
      },
    });

    dialogRef.afterClosed().subscribe((result) => {
      if (result) {
        this.templateService.deleteTemplate(template.id).subscribe({
          next: () => {
            this.snackBar.open("Template deleted", "Close", { duration: 2000 });
            this.loadTemplates();
          },
          error: () =>
            this.snackBar.open("Failed to delete template", "Close", {
              duration: 3000,
            }),
        });
      }
    });
  }
}
