// components/template-form-dialog/template-form-dialog.component.ts
import { Component, Inject, OnInit } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  FormBuilder,
  FormArray,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import {
  MAT_DIALOG_DATA,
  MatDialogRef,
  MatDialogModule,
} from "@angular/material/dialog";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatSnackBar } from "@angular/material/snack-bar";

import { LeadManager } from "../../marketing/leads/leads.manager";
import {
  QuestionnaireTemplate,
  QuestionType,
} from "../../../model/questionnaire";

const QUESTION_TYPES: { value: QuestionType; label: string }[] = [
  { value: "text", label: "Short text" },
  { value: "textarea", label: "Long text" },
  { value: "number", label: "Number" },
  { value: "date", label: "Date" },
  { value: "select", label: "Dropdown" },
  { value: "radio", label: "Single choice" },
  { value: "checkbox", label: "Multiple choice" },
];

@Component({
  selector: "app-template-form-dialog",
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
  ],
  templateUrl: "./template-form-dialog.component.html",
  styleUrl: "./template-form-dialog.component.scss",
})
export class TemplateFormDialogComponent implements OnInit {
  form!: FormGroup;
  questionTypes = QUESTION_TYPES;
  saving = false;
  isEdit = false;

  constructor(
    private fb: FormBuilder,
    private templateService: LeadManager,
    private snackBar: MatSnackBar,
    private dialogRef: MatDialogRef<TemplateFormDialogComponent>,
    @Inject(MAT_DIALOG_DATA)
    public data: { mode: "create" | "edit"; template?: QuestionnaireTemplate },
  ) {}

  ngOnInit(): void {
    this.isEdit = this.data.mode === "edit";

    this.form = this.fb.group({
      name: [this.data.template?.name || "", Validators.required],
      questions: this.fb.array([]),
    });

    if (this.data.template?.questions?.length) {
      this.data.template.questions.forEach((q) =>
        this.questions.push(this.buildQuestionGroup(q)),
      );
    } else {
      this.addQuestion();
    }
  }

  get questions(): FormArray {
    return this.form.get("questions") as FormArray;
  }

  buildQuestionGroup(q?: any): FormGroup {
    const type = q?.type || "text";
    return this.fb.group({
      id: [q?.id || null],
      label: [q?.label || "", Validators.required],
      type: [type, Validators.required],
      required: [q?.required ?? false],
      optionsText: [(q?.options || []).join(", ")], // comma-separated input, parsed on submit
    });
  }

  addQuestion(): void {
    this.questions.push(this.buildQuestionGroup());
  }

  removeQuestion(index: number): void {
    this.questions.removeAt(index);
  }

  needsOptions(index: number): boolean {
    const type = this.questions.at(index).get("type")?.value;
    return ["select", "radio", "checkbox"].includes(type);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const rawQuestions = this.questions.value.map((q: any) => {
      const options = this.needsOptionsFor(q.type)
        ? q.optionsText
            .split(",")
            .map((o: string) => o.trim())
            .filter(Boolean)
        : undefined;

      return {
        id: q.id || undefined,
        label: q.label.trim(),
        type: q.type,
        required: q.required,
        options,
      };
    });

    const invalidOptionQuestion = rawQuestions.find(
      (q: any) =>
        this.needsOptionsFor(q.type) && (!q.options || q.options.length < 2),
    );
    if (invalidOptionQuestion) {
      this.snackBar.open(
        `"${invalidOptionQuestion.label}" needs at least 2 options`,
        "Close",
        { duration: 3000 },
      );
      return;
    }

    const payload = {
      name: this.form.value.name.trim(),
      questions: rawQuestions,
    };
    this.saving = true;

    const request$ = this.isEdit
      ? this.templateService.editTemplate(this.data.template!.id, payload)
      : this.templateService.createTemplate(payload);

    request$.subscribe({
      next: () => {
        this.snackBar.open(
          this.isEdit ? "Template updated" : "Template created",
          "Close",
          { duration: 2000 },
        );
        this.dialogRef.close(true);
      },
      error: (err) => {
        this.saving = false;
        this.snackBar.open(
          err?.error?.message || "Something went wrong",
          "Close",
          { duration: 3000 },
        );
      },
    });
  }

  private needsOptionsFor(type: string): boolean {
    return ["select", "radio", "checkbox"].includes(type);
  }

  cancel(): void {
    this.dialogRef.close(false);
  }
}
