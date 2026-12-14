import { Component, inject, Inject } from "@angular/core";
import { MatDialog } from "@angular/material/dialog";
import { MatIcon } from "@angular/material/icon";
import {
  MAT_SNACK_BAR_DATA,
  MatSnackBarRef,
} from "@angular/material/snack-bar";
import { MessageComponent } from "src/app/views/message/message.component";

@Component({
  selector: "app-notification-popup",
  templateUrl: "./notification-popup.component.html",
  standalone: true,
  imports: [MatIcon],
  styleUrls: ["./notification-popup.component.scss"],
})
export class NotificationPopupComponent {
  maxHeight = window.innerHeight - 100;
  maxWidth = window.innerWidth - 550;
  dialog = inject(MatDialog);
  constructor(
    @Inject(MAT_SNACK_BAR_DATA) public data: any,
    private snackBarRef: MatSnackBarRef<NotificationPopupComponent>,
  ) {
    window.addEventListener("resize", () => {
      this.maxHeight = window.innerHeight - 100;
      this.maxWidth = window.innerWidth - 200;
    });
  }

  close() {
    this.snackBarRef.dismiss();
  }

  onNotificationClick(event: MouseEvent) {
    if (this.data["action"] === "UPDATE_MESSAGE_COUNT") {
      this.openSendMessagePanel();
    }

    this.close();
  }

  async openSendMessagePanel() {
    const dialogConfig: any = {
      width: `${this.maxWidth}px`,
      height: `${this.maxHeight}px`,
    };

    this.dialog.open(MessageComponent, dialogConfig);
  }
}
