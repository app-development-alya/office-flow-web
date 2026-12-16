import { DOCUMENT } from "@angular/common";
import { Injectable, inject } from "@angular/core";
import { Title } from "@angular/platform-browser";
import { firstValueFrom } from "rxjs";
import {
  Branding,
  BrandingResponse,
  DEFAULT_BRANDING,
  DEFAULT_IMAGE_FIELDS,
  normalizeWorkWeek,
} from "../../model/branding";
import { environment } from "../../environments/environment";
import { BrandingManager } from "../../views/branding-settings/branding.manager";

/** Optional defaults for this installation, used until the super admin saves branding in the portal. */
const BRANDING_URL = "assets/branding/branding.json";
/** What the backend lets anyone see before login: name, colour, logos, favicon. */
const PUBLIC_BRANDING_URL = `${environment.apiUrl}/public/branding`;

/**
 * Branding is layered: DEFAULT_BRANDING, then branding.json, then what the super admin saved.
 * `branding` is updated in place, so components holding a reference see changes after a save.
 */
@Injectable({ providedIn: "root" })
export class BrandingService {
  private document = inject(DOCUMENT);
  private titleService = inject(Title);
  private manager = inject(BrandingManager);

  readonly branding: Branding = structuredClone(DEFAULT_BRANDING);
  private fullBranding?: Promise<void>;

  /** Runs before the app renders. Never rejects: a bad config must not block startup. */
  async load(): Promise<void> {
    // fetch, not HttpClient: these must not go through AuthInterceptor
    const [file, saved] = await Promise.all([
      this.fetchJson<Partial<Branding>>(BRANDING_URL),
      this.fetchJson<BrandingResponse>(PUBLIC_BRANDING_URL),
    ]);
    this.merge(file);
    this.merge(saved?.branding);
    this.applyTheme();
  }

  /** Loads the parts only logged-in users may see. Called by the logged-in layout. */
  loadFull(): Promise<void> {
    this.fullBranding ??= firstValueFrom(this.manager.getBranding()).then(
      (response) => this.apply(response.branding),
      (error) => {
        console.error("Could not load saved branding", error);
        this.fullBranding = undefined; // try again next time
      },
    );
    return this.fullBranding;
  }

  /** Resolves once loadFull() has finished, so PDFs don't miss the stamp or address. */
  ready(): Promise<void> {
    return this.fullBranding ?? Promise.resolve();
  }

  /** Shows new branding straight away, e.g. after the super admin saves. */
  apply(config?: Partial<Branding> | null): void {
    this.merge(config);
    this.applyTheme();
  }

  private merge(config?: Partial<Branding> | null): void {
    if (!config) {
      return;
    }
    Object.assign(this.branding, config, {
      bank: { ...this.branding.bank, ...config.bank },
      proposal: { ...this.branding.proposal, ...config.proposal },
      emails: { ...this.branding.emails, ...config.emails },
      workWeek: config.workWeek
        ? normalizeWorkWeek(config.workWeek)
        : this.branding.workWeek,
    });
    for (const field of DEFAULT_IMAGE_FIELDS) {
      this.branding[field] ||= DEFAULT_BRANDING[field];
    }
  }

  private async fetchJson<T>(url: string): Promise<T | null> {
    try {
      const response = await fetch(url, { cache: "no-cache" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return await response.json();
    } catch (error) {
      console.warn(`Could not load branding from ${url}`, error);
      return null;
    }
  }

  private applyTheme(): void {
    this.titleService.setTitle(this.branding.appName);
    this.applyFavicon();
    this.applyPrimaryColor();
  }

  private applyFavicon(): void {
    this.document
      .querySelector("link[rel='icon']")
      ?.setAttribute("href", this.branding.favicon);
  }

  /** Overrides the theme variables declared in styles.scss. */
  private applyPrimaryColor(): void {
    const color = this.branding.primaryColor;
    const rootStyle = this.document.documentElement.style;
    if (!color) {
      // back to the stylesheet defaults, in case a colour was set before
      Object.keys(this.colorVariables("#000000")).forEach((name) =>
        rootStyle.removeProperty(name),
      );
      return;
    }
    if (!/^#[0-9a-f]{6}$/i.test(color)) {
      console.error(`Branding primaryColor must look like #1a2b3c: "${color}"`);
      return;
    }
    Object.entries(this.colorVariables(color)).forEach(([name, value]) =>
      rootStyle.setProperty(name, value),
    );
  }

  private colorVariables(color: string): Record<string, string> {
    const rgb = [1, 3, 5]
      .map((start) => parseInt(color.slice(start, start + 2), 16))
      .join(", ");
    const shade = (percent: number, mixWith: string) =>
      `color-mix(in srgb, ${color} ${percent}%, ${mixWith})`;

    return {
      "--cui-primary": color,
      "--cui-primary-rgb": rgb,
      "--cui-link-color": color,
      "--cui-link-color-rgb": rgb,
      "--cui-link-hover-color": color,
      "--cui-link-hover-color-rgb": rgb,
      "--brand-primary-300": shade(55, "white"),
      "--brand-primary-400": shade(70, "white"),
      "--brand-primary-600": shade(88, "black"),
    };
  }
}
