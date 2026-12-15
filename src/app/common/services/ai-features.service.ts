import { Injectable, inject } from "@angular/core";
import { AiFeature, noAiFeatures } from "../../model/ai-settings";
import { BrandingManager } from "../../views/branding-settings/branding.manager";

/**
 * Which AI features to show. All are hidden until the status arrives, and stay hidden
 * unless a super admin has saved an AI key and left the feature on.
 */
@Injectable({ providedIn: "root" })
export class AiFeaturesService {
  private manager = inject(BrandingManager);

  /** Updated in place, so templates holding it see the change */
  readonly features: Record<AiFeature, boolean> = noAiFeatures();
  private loading?: Promise<void>;

  /** Loads once per session; call reload() after the settings change. */
  load(): Promise<void> {
    this.loading ??= this.reload();
    return this.loading;
  }

  reload(): Promise<void> {
    return new Promise((resolve) => {
      this.manager.getAiStatus().subscribe({
        next: (response) => {
          Object.assign(this.features, noAiFeatures(), response.features);
          resolve();
        },
        // An old API without AI settings: keep everything hidden
        error: () => resolve(),
      });
    });
  }

  isOn(feature: AiFeature): boolean {
    return this.features[feature];
  }
}
