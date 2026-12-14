import { Component } from "@angular/core";
import { CommonModule } from "@angular/common";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { SipService } from "./common/services/sip-service";

/** Put <app-call-overlay /> once in your app shell (e.g. app.component.html). */
@Component({
  selector: "app-call-overlay",
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatIconModule],
  template: ` <div class="call-stack">
    <div
      class="call-error"
      *ngIf="sip.error$ | async as e"
      role="alert"
      (click)="sip.error$.next('')"
    >
      {{ e }}
    </div>
    <div class="call-overlay" *ngIf="sip.call$ | async as call">
      <ng-container *ngIf="call.state !== 'idle'">
        <div class="title" role="status" aria-live="polite">
          <ng-container [ngSwitch]="call.state">
            <span *ngSwitchCase="'incoming'">Incoming call</span>
            <span *ngSwitchCase="'calling'">Calling...</span>
            <span *ngSwitchDefault>On call</span>
          </ng-container>
          <strong>{{ call.remote }}</strong>
        </div>

        <div class="actions" *ngIf="call.state === 'incoming'">
          <button mat-flat-button color="primary" (click)="sip.answer()">
            <mat-icon>call</mat-icon> Answer
          </button>
          <button mat-flat-button color="warn" (click)="sip.reject()">
            <mat-icon>call_end</mat-icon> Decline
          </button>
        </div>

        <div
          class="actions"
          *ngIf="call.state === 'calling' || call.state === 'active'"
        >
          <button
            mat-stroked-button
            *ngIf="call.state === 'active'"
            (click)="sip.toggleMute()"
          >
            <mat-icon>{{ call.muted ? "mic_off" : "mic" }}</mat-icon>
            {{ call.muted ? "Unmute" : "Mute" }}
          </button>
          <button
            mat-stroked-button
            *ngIf="call.state === 'active'"
            (click)="sip.toggleHold()"
          >
            <mat-icon>{{ call.held ? "play_arrow" : "pause" }}</mat-icon>
            {{ call.held ? "Resume" : "Hold" }}
          </button>
          <button mat-flat-button color="warn" (click)="sip.hangup()">
            <mat-icon>call_end</mat-icon> Hang up
          </button>
        </div>
      </ng-container>
    </div>
  </div>`,
  styles: [
    `
      .call-stack {
        position: fixed;
        right: 16px;
        bottom: 16px;
        z-index: 2000;
        display: flex;
        flex-direction: column;
        align-items: flex-end;
        gap: 8px;
        pointer-events: none;
      }
      .call-stack > * {
        pointer-events: auto;
      }
      .call-overlay {
        min-width: 280px;
        background: #fff;
        color: #1d2421;
        border: 1px solid #d5dbd7;
        border-radius: 8px;
        padding: 14px;
        box-shadow: 0 6px 24px rgba(0, 0, 0, 0.18);
      }
      .call-overlay:empty {
        display: none;
      }
      .title {
        display: flex;
        flex-direction: column;
        margin-bottom: 10px;
      }
      .actions {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      .call-error {
        display: none; //currently hiding
        max-width: 320px;
        background: #b3261e;
        color: #fff;
        padding: 10px 14px;
        border-radius: 6px;
        cursor: pointer;
      }
    `,
  ],
})
export class CallOverlayComponent {
  constructor(public sip: SipService) {}
}
