import { Injectable, Injector } from "@angular/core";
import { Messaging, getToken, deleteToken } from "@angular/fire/messaging";
import { AuthService } from "../views/auth/auth.service";
import { environment } from "../environments/environment";

/** Push notifications are off until environment.firebaseConfig is filled in. */
export const firebaseEnabled = !!environment.firebaseConfig.apiKey;

@Injectable({
  providedIn: "root",
})
export class FcmService {
  constructor(
    private injector: Injector,
    private authService: AuthService,
  ) {
    this.requestPermissionAndRegisterToken();
  }

  async requestPermissionAndRegisterToken() {
    if (!firebaseEnabled || !this.isSupported()) {
      return;
    }

    try {
      const notificationPermission = await Notification.requestPermission();
      if (notificationPermission === "denied") {
        return;
      }

      // The service worker can't import environment.ts, so it gets the config in its URL
      const { vapidKey, ...firebaseConfig } = environment.firebaseConfig;
      const serviceWorkerRegistration = await navigator.serviceWorker.register(
        `/firebase-messaging-sw.js?config=${encodeURIComponent(JSON.stringify(firebaseConfig))}`,
        { type: "module" },
      );

      const token = await getToken(this.injector.get(Messaging), {
        vapidKey,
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
    if (!firebaseEnabled) {
      return;
    }
    try {
      await deleteToken(this.injector.get(Messaging));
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
