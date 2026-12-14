// src/app/features/proposals/log-activity-modal/log-activity-modal.component.ts
import { Component, Inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import {
  MatDialogRef,
  MAT_DIALOG_DATA,
  MatDialogModule,
} from "@angular/material/dialog";
import { MatButtonModule } from "@angular/material/button";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatIconModule } from "@angular/material/icon";

export interface LogActivityData {
  proposalNumber?: string | number;
}

export interface LogActivityResult {
  type: "email" | "whatsapp" | "call" | "manual";
  sentTo: string;
  notes: string;
}

@Component({
  selector: "app-log-activity-modal",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
  ],
  templateUrl: "./log-activity-modal.component.html",
  styleUrl: "./log-activity-modal.component.scss",
})
export class LogActivityModalComponent {
  type: "email" | "whatsapp" | "call" | "manual" = "manual";
  sentTo = "";
  notes = "";

  readonly typeOptions = [
    { value: "email", label: "Email", icon: "email" },
    { value: "whatsapp", label: "WhatsApp", icon: "chat" },
    { value: "call", label: "Phone Call", icon: "phone" },
    { value: "manual", label: "Manual Note", icon: "edit_note" },
  ];

  get requiresRecipient(): boolean {
    return this.type === "email" || this.type === "whatsapp";
  }

  get isValid(): boolean {
    if (this.requiresRecipient && !this.sentTo.trim()) return false;
    if (!this.notes.trim()) return false;
    return true;
  }

  constructor(
    public dialogRef: MatDialogRef<LogActivityModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: LogActivityData,
  ) {}

  confirm(): void {
    if (!this.isValid) return;
    const result: LogActivityResult = {
      type: this.type,
      sentTo: this.sentTo.trim() || "manual-followup",
      notes: this.notes.trim(),
    };
    this.dialogRef.close(result);
  }

  cancel(): void {
    this.dialogRef.close(null);
  }

  getSelectedTypeOption() {
    return this.typeOptions.find((opt) => opt.value === this.type) ?? null;
  }
}
