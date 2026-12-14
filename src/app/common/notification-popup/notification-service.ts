import { Injectable } from "@angular/core";
import { MatSnackBar } from "@angular/material/snack-bar";
import { NotificationPopupComponent } from "./notification-popup.component"; // Import your component

@Injectable({
  providedIn: "root",
})
export class NotificationService {
  constructor(private snackBar: MatSnackBar) {}

  showNotification(
    title: string,
    message: string,
    action: string = "",
    duration: number = 15000
  ) {
    this.snackBar.openFromComponent(NotificationPopupComponent, {
      duration: duration,
      verticalPosition: "top",
      horizontalPosition: "right",
      data: { title, message, action },
      panelClass: ["white-snackbar"],
    });
  }
}
