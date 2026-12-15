import { Component, inject, OnInit } from "@angular/core";
import { NavigationEnd, Router, RouterOutlet } from "@angular/router";
import { Title } from "@angular/platform-browser";

import { IconSetService } from "@coreui/icons-angular";
import { iconSubset } from "./icons/icon-subset";
import { FcmService, firebaseEnabled } from "../app/common/fcm-service";
import { getMessaging, onMessage } from "firebase/messaging";
import { NotificationService } from "./common/notification-popup/notification-service";
import { NotificationSoundService } from "./common/notification-popup/notification-sound.service";
import { EventBusService } from "./common/event-bus-service";
import { OverlayCleanupService } from "./overlay-clean-up";
import { EmailAutocompleteService } from "./views/employees/email-autocomplete-service";
import { CallOverlayComponent } from "./call-overlay.component";
import { SipService } from "./common/services/sip-service";
import { AuthService } from "./views/auth/auth.service";
import { BrandingService } from "./common/services/branding-service";

@Component({
  selector: "app-root",
  template: "<router-outlet/><app-call-overlay />",
  standalone: true,
  imports: [RouterOutlet, CallOverlayComponent],
})
export class AppComponent implements OnInit {
  title = inject(BrandingService).branding.appName;
  messaging = firebaseEnabled ? getMessaging() : null;
  private overlayCleanupService = inject(OverlayCleanupService);
  private sip = inject(SipService); // new
  private authService = inject(AuthService);
  private notificationSound = inject(NotificationSoundService);
  constructor(
    private router: Router,
    private titleService: Title,
    private iconSetService: IconSetService,
    private fcmService: FcmService,
    private notificationService: NotificationService,
    private eventBus: EventBusService,
    private emailService: EmailAutocompleteService,
  ) {
    this.titleService.setTitle(this.title);
    this.iconSetService.icons = { ...iconSubset };
  }

  ngOnInit(): void {
    this.router.events.subscribe((evt) => {
      if (!(evt instanceof NavigationEnd)) {
        return;
      }
    });

    this.receieveMessage();

    if (navigator.serviceWorker) {
      navigator.serviceWorker.addEventListener("message", (event: any) => {
        const data = event.data;

        // firebase-messaging-sw.js sends this for pushes received in the background.
        // Foreground pushes chime in receieveMessage() instead.
        if (data?.payload && !data.isFirebaseMessaging) {
          this.notificationSound.play();
        }

        if (data?.type === "UPDATE_MESSAGE_COUNT") {
          this.eventBus.emit({ type: "UPDATE_MESSAGE_COUNT" });
        }
      });
    }
    const isPublicQuestionnaire = window.location.hash.startsWith("#/q/");
    if (!isPublicQuestionnaire) {
      this.emailService.loadEmails().subscribe();
      if (this.authService.getUser()) this.sip.start();
    }
  }

  receieveMessage() {
    if (!this.messaging) {
      return;
    }
    onMessage(this.messaging, (payload) => {
      this.notificationService.showNotification(
        payload.data?.["title"] ?? "",
        payload.data?.["body"] ?? "",
        payload.data?.["action"] ?? "",
      );
      this.notificationSound.play();

      if (payload.data?.["action"] === "UPDATE_MESSAGE_COUNT") {
        this.sendMessageCountEvent();
      }
    });
  }

  sendMessageCountEvent(): void {
    this.eventBus.emit({ type: "UPDATE_MESSAGE_COUNT" });
  }
}
