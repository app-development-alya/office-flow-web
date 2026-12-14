// components/send-questionnaire-dialog/send-questionnaire-dialog.component.ts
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
import { LeadManager } from "../leads.manager";
import {
  QuestionType,
  QuestionnaireTemplate,
} from "../../../../model/questionnaire";
import { validateEmails } from "../../../vat-checklist-modal/vat-checklist-modal.component";
import {
  MatSlideToggle,
  MatSlideToggleModule,
} from "@angular/material/slide-toggle";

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
  selector: "app-send-questionnaire-dialog",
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
    MatSlideToggleModule,
  ],
  templateUrl: "./send-questionnaire-dialog.component.html",
  styleUrl: "./send-questionnaire-dialog.component.scss",
})
export class SendQuestionnaireDialogComponent implements OnInit {
  form!: FormGroup;
  questionTypes = QUESTION_TYPES;
  templates: QuestionnaireTemplate[] = [];
  saving = false;
  loadingTemplates = false;

  constructor(
    private fb: FormBuilder,
    private leadManager: LeadManager,
    private snackBar: MatSnackBar,
    private dialogRef: MatDialogRef<SendQuestionnaireDialogComponent>,
    @Inject(MAT_DIALOG_DATA)
    public data: {
      leadEmail: string;
      leadId: string;
      leadName: string;
      leadEamil?: string;
    },
  ) {}

  ngOnInit(): void {
    this.form = this.fb.group({
      title: ["", Validators.required],
      templateId: [null],
      questions: this.fb.array([]),
      message: [""],
      email: [
        this.data?.leadEmail || "",
        [Validators.required, validateEmails.bind(this)],
      ],
      cc: ["", validateEmails.bind(this)],
      isReply: [false],
      originalSubject: [""],
      messageId: [""],
    });

    this.form.get("isReply")!.valueChanges.subscribe((isReply: boolean) => {
      const subjectCtrl = this.form.get("originalSubject")!;
      const messageIdCtrl = this.form.get("messageId")!;

      if (isReply) {
        subjectCtrl.setValidators([Validators.required]);
        messageIdCtrl.setValidators([Validators.required]);
      } else {
        subjectCtrl.clearValidators();
        messageIdCtrl.clearValidators();
        subjectCtrl.setValue("");
        messageIdCtrl.setValue("");
      }
      subjectCtrl.updateValueAndValidity();
      messageIdCtrl.updateValueAndValidity();
    });

    this.loadingTemplates = true;
    this.leadManager.getTemplates().subscribe({
      next: (templates) => {
        this.templates = templates;
        this.loadingTemplates = false;
      },
      error: () => {
        this.loadingTemplates = false;
        this.snackBar.open("Failed to load templates", "Close", {
          duration: 3000,
        });
      },
    });
  }

  get questions(): FormArray {
    return this.form.get("questions") as FormArray;
  }

  onTemplateSelected(templateId: string): void {
    const template = this.templates.find((t) => t.id === templateId);
    this.questions.clear();
    if (template) {
      template.questions.forEach((q) =>
        this.questions.push(this.buildQuestionGroup(q)),
      );
      if (!this.form.value.title) {
        this.form.patchValue({ title: template.name });
      }
    }
  }

  buildQuestionGroup(q?: any): FormGroup {
    const type = q?.type || "text";
    return this.fb.group({
      id: [q?.id || null],
      label: [q?.label || "", Validators.required],
      type: [type, Validators.required],
      required: [q?.required ?? false],
      optionsText: [(q?.options || []).join(", ")],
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

  private needsOptionsFor(type: string): boolean {
    return ["select", "radio", "checkbox"].includes(type);
  }

  submit(): void {
    if (this.form.invalid || this.questions.length === 0) {
      this.form.markAllAsTouched();
      if (this.questions.length === 0) {
        this.snackBar.open("Add at least one question", "Close", {
          duration: 3000,
        });
      }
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

    this.saving = true;
    this.leadManager
      .sendQuestionnaire({
        ownerId: this.data.leadId,
        title: this.form.value.title.trim(),
        templateId: this.form.value.templateId,
        questions: rawQuestions,
        message: this.form.value.message?.trim() || undefined,
        email: this.form.value.email.trim(),
        cc: this.form.value.cc?.trim() || undefined,
        inReplyTo: this.form.value.messageId?.trim() || undefined,
        originalSubject: this.form.value.isReply
          ? this.form.value.originalSubject?.trim() || undefined
          : undefined,
      })
      .subscribe({
        next: () => {
          this.snackBar.open("Questionnaire sent", "Close", { duration: 2000 });
          this.dialogRef.close(true);
        },
        error: (err) => {
          this.saving = false;
          this.snackBar.open(
            err?.error?.message || "Failed to send questionnaire",
            "Close",
            { duration: 3000 },
          );
        },
      });
  }

  cancel(): void {
    this.dialogRef.close(false);
  }
}
