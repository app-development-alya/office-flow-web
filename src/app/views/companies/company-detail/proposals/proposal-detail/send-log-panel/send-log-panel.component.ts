// src/app/features/proposals/send-log-panel/send-log-panel.component.ts
import {
  Component,
  Input,
  Output,
  EventEmitter,
  OnChanges,
  SimpleChanges,
} from "@angular/core";
import { CommonModule, DatePipe } from "@angular/common";
import { MatIconModule } from "@angular/material/icon";
import { MatButtonModule } from "@angular/material/button";
import { MatTooltipModule } from "@angular/material/tooltip";
import { ProposalSendLog } from "../../../../../../model/proposal-send-log";

@Component({
  selector: "app-send-log-panel",
  standalone: true,
  imports: [
    CommonModule,
    MatIconModule,
    MatButtonModule,
    MatTooltipModule,
    DatePipe,
  ],
  templateUrl: "./send-log-panel.component.html",
  styleUrl: "./send-log-panel.component.scss",
})
export class SendLogPanelComponent implements OnChanges {
  /** All send/activity log entries for this proposal */
  @Input() logs: ProposalSendLog[] = [];
  /** Whether the parent is currently loading logs */
  @Input() loading = false;
  /** Emits when user clicks "Resend Proposal" */
  @Output() resend = new EventEmitter<void>();
  /** Emits when user clicks "Log Activity" */
  @Output() logActivity = new EventEmitter<void>();
  @Output() sendFollowUp = new EventEmitter<void>();

  expanded = true;
  latestSend: ProposalSendLog | null = null;
  daysSinceLastSend: number | null = null;

  ngOnChanges(changes: SimpleChanges): void {
    if (changes["logs"]) {
      this.computeStats();
    }
  }

  private computeStats(): void {
    // proposal_send = sent via the email modal, email = manually logged email
    const sentLogs = (this.logs || []).filter(
      (l) => l.type === "email" || l.type === "proposal_send",
    );
    if (sentLogs.length === 0) {
      this.latestSend = null;
      this.daysSinceLastSend = null;
      return;
    }
    // Already ordered DESC from API, so first is most recent
    this.latestSend = sentLogs[0];
    const sentDate = new Date(this.latestSend.sentAt!);
    const now = new Date();
    this.daysSinceLastSend = Math.floor(
      (now.getTime() - sentDate.getTime()) / (1000 * 60 * 60 * 24),
    );
  }

  toggle(): void {
    this.expanded = !this.expanded;
  }

  getTypeIcon(type: string | undefined): string {
    switch (type) {
      case "email":
      case "proposal_send":
        return "email";
      case "whatsapp":
        return "chat";
      case "call":
        return "phone";
      case "manual":
      case "followup":
        return "edit_note";
      default:
        return "history";
    }
  }

  getTypeLabel(type: string | undefined): string {
    switch (type) {
      case "email":
      case "proposal_send":
        return "Email Sent";
      case "whatsapp":
        return "WhatsApp";
      case "call":
        return "Phone Call";
      case "manual":
        return "Manual Note";
      case "followup":
        return "Follow up";
      default:
        return "Activity";
    }
  }

  getAgingClass(): string {
    if (this.daysSinceLastSend === null) return "";
    if (this.daysSinceLastSend <= 3) return "aging-fresh";
    if (this.daysSinceLastSend <= 6) return "aging-mild";
    if (this.daysSinceLastSend <= 15) return "aging-warm";
    return "aging-hot";
  }

  getAgingLabel(): string {
    if (this.daysSinceLastSend === null) return "Not sent yet";
    if (this.daysSinceLastSend === 0) return "Sent today";
    if (this.daysSinceLastSend === 1) return "1 day ago";
    return `${this.daysSinceLastSend} days ago`;
  }

  // Add this getter to the component class
  get hasAnySendActivity(): boolean {
    return (this.logs || []).some(
      (l) => l.type === "email" || l.type === "proposal_send",
    );
  }

  get hasAnyActivity(): boolean {
    return (this.logs || []).length > 0;
  }
}
