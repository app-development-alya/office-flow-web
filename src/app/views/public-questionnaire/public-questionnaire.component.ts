import { Component, inject } from "@angular/core";
import {
  FormGroup,
  FormBuilder,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import { ActivatedRoute } from "@angular/router";
import { PublicQuestionnaireService } from "../../common/public-questionnaire-service";
import { BrandingService } from "../../common/services/branding-service";
import { QuestionnaireQuestion } from "../../model/questionnaire";
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatNativeDateModule } from "@angular/material/core";
import { MatDatepickerModule } from "@angular/material/datepicker";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatIconModule } from "@angular/material/icon";
import { MatInputModule } from "@angular/material/input";
import { MatProgressSpinnerModule } from "@angular/material/progress-spinner";
import { MatRadioModule } from "@angular/material/radio";
import { MatSelectModule } from "@angular/material/select";

type PageState = "loading" | "form" | "submitted" | "invalid" | "error";

@Component({
  selector: "app-public-questionnaire",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatRadioModule,
    MatCheckboxModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatButtonModule,
    MatProgressSpinnerModule,
    MatIconModule,
  ],
  templateUrl: "./public-questionnaire.component.html",
  styleUrl: "./public-questionnaire.component.scss",
})
export class PublicQuestionnaireComponent {
  readonly branding = inject(BrandingService).branding;
  readonly year = new Date().getFullYear();
  state: PageState = "loading";
  questions: QuestionnaireQuestion[] = [];
  form!: FormGroup;
  token = "";
  submitting = false;
  errorMessage = "";

  constructor(
    private route: ActivatedRoute,
    private fb: FormBuilder,
    private publicService: PublicQuestionnaireService,
  ) {}

  ngOnInit(): void {
    this.token = this.route.snapshot.paramMap.get("token") || "";
    if (!this.token) {
      this.state = "invalid";
      return;
    }
    this.loadQuestionnaire();
  }

  loadQuestionnaire(): void {
    this.state = "loading";
    this.publicService.getByToken(this.token).subscribe({
      next: (res) => {
        this.questions = res.questions;
        this.buildForm();
        this.state = "form";
      },
      error: (err) => {
        this.errorMessage =
          err?.error?.message || "This link is invalid or has expired.";
        this.state = "invalid";
      },
    });
  }

  buildForm(): void {
    const group: Record<string, any> = {};
    for (const q of this.questions) {
      const validators = q.required ? [Validators.required] : [];
      group[q.id] = q.type === "checkbox" ? [[], validators] : ["", validators];
    }
    this.form = this.fb.group(group);
  }

  isCheckboxChecked(questionId: string, option: string): boolean {
    const value = this.form.get(questionId)?.value || [];
    return value.includes(option);
  }

  onCheckboxToggle(questionId: string, option: string, checked: boolean): void {
    const control = this.form.get(questionId);
    const current: string[] = control?.value || [];
    const updated = checked
      ? [...current, option]
      : current.filter((v) => v !== option);
    control?.setValue(updated);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.submitting = true;
    this.publicService.submit(this.token, this.form.value).subscribe({
      next: () => {
        this.submitting = false;
        this.state = "submitted";
      },
      error: (err) => {
        this.submitting = false;
        if (err?.status === 410) {
          this.errorMessage =
            err?.error?.message || "This link is invalid or has expired.";
          this.state = "invalid";
        } else {
          this.errorMessage =
            err?.error?.message || "Something went wrong. Please try again.";
          this.state = "error";
        }
      },
    });
  }
}
