import { Injectable } from "@angular/core";
import { Router, NavigationStart } from "@angular/router";
import { OverlayContainer } from "@angular/cdk/overlay";

@Injectable({
  providedIn: "root",
})
export class OverlayCleanupService {
  constructor(
    private router: Router,
    private overlayContainer: OverlayContainer,
  ) {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationStart) {
        this.closeAllOverlays();
      }
    });
  }

  closeAllOverlays() {
    const container = this.overlayContainer.getContainerElement();
    container.innerHTML = "";
  }
}
