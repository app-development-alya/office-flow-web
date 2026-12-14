import { Injectable } from "@angular/core";
import { Messaging, getToken, deleteToken } from "@angular/fire/messaging";
import { AuthService } from "../views/auth/auth.service";

@Injectable({
  providedIn: "root",
})
export class FcmService {
  constructor(
    private msg: Messaging,
    private authService: AuthService,
  ) {
    this.requestPermissionAndRegisterToken();
  }

  async requestPermissionAndRegisterToken() {
    if (!this.isSupported()) {
      return;
    }

    try {
      const notificationPermission = await Notification.requestPermission();
      if (notificationPermission === "denied") {
        return;
      }

      const serviceWorkerRegistration = await navigator.serviceWorker.register(
        "/firebase-messaging-sw.js",
        { type: "module" },
      );

      const token = await getToken(this.msg, {
        vapidKey: `BDYBci7jr6JOiRhUHOkwMF9u0PY_otYhzmpGYumWFq5TdPOjmF8d2tN4-RZ7y96LfyUwLjzKWqrkBL_6adpDfZM`,
        serviceWorkerRegistration,
      });

      if (token) {
        const result = this.authService.sendPushTokenToBackend(token);
        if (result) {
          result.subscribe({
            next: () => {},
            error: (error) => {
              console.error("Error saving token to backend", error);
            },
          });
        }
      }
    } catch (err) {
      console.error("Error during FCM token registration:", err);
    }
  }

  async deleteToken() {
    try {
      await deleteToken(this.msg);
    } catch (err) {
      console.error("Error deleting FCM token:", err);
    }
  }
  private isSupported() {
    return (
      "Notification" in window &&
      "serviceWorker" in navigator &&
      "PushManager" in window
    );
  }
}
