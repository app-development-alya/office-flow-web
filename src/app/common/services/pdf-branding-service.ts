import { Injectable, inject } from "@angular/core";
import { firstValueFrom } from "rxjs";
import { Branding, ProposalContent } from "../../model/branding";
import { BrandingService } from "./branding-service";
import { BrandingManager } from "../../views/branding-settings/branding.manager";

const PIXELS_PER_MM = 12;
/** The theme colour when none is set, as in styles.scss */
const DEFAULT_COLOR = "#001c4c";

/** The firm's theme colour and shades of it, as #rrggbb */
export interface PdfPalette {
  /** Headings, accents and colour blocks */
  main: string;
  /** Behind white text */
  dark: string;
  /** Large light areas */
  light: string;
  /** Very light backgrounds, e.g. table rows */
  tint: string;
}

/** Mixes a #rrggbb colour with another: amount 0 keeps it, 1 gives the other */
const mix = (hex: string, other: string, amount: number): string => {
  const channels = (value: string) =>
    [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));
  const [a, b] = [channels(hex), channels(other)];
  return (
    "#" +
    a
      .map((channel, i) =>
        Math.round(channel + (b[i] - channel) * amount)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
};

/** Firm details for generated PDFs. Anything left blank in the branding settings is left off the page. */
@Injectable({ providedIn: "root" })
export class PdfBrandingService {
  private brandingService = inject(BrandingService);
  private manager = inject(BrandingManager);
  /** Signature image per email, so a bulk statement asks the backend once per person */
  private signatures = new Map<string, Promise<string | null>>();

  get branding(): Branding {
    return this.brandingService.branding;
  }

  /** Colours for generated documents, from the theme colour in Settings → Branding */
  palette(): PdfPalette {
    const color = this.branding.primaryColor;
    const main = /^#[0-9a-f]{6}$/i.test(color ?? "") ? color : DEFAULT_COLOR;
    return {
      main,
      dark: mix(main, "#000000", 0.35),
      light: mix(main, "#ffffff", 0.55),
      tint: mix(main, "#ffffff", 0.88),
    };
  }

  /** Logo for a slot of the given size. Defaults to the 110 x 16 mm letterhead. */
  async logo(widthMm = 110, heightMm = 16): Promise<string> {
    await this.brandingService.ready();
    return this.fitImage(this.branding.logoFull, widthMm, heightMm, "left");
  }

  /** Square PNG logo, e.g. for the middle of a QR code. */
  async icon(): Promise<string> {
    await this.brandingService.ready();
    return this.fitImage(this.branding.logoIcon, 20, 20, "center", "image/png");
  }

  /** Company stamp for a 50 x 44 mm slot. Blank when none is configured, leaving room to sign by hand. */
  async stamp(): Promise<string> {
    await this.brandingService.ready();
    return this.fitImage(this.branding.stampImage, 50, 44, "center");
  }

  /** The employee's own signature, or null so the line stays blank. Never falls back to someone else's. */
  signature(email?: string | null): Promise<string | null> {
    const key = email?.trim().toLowerCase();
    if (!key) {
      return Promise.resolve(null);
    }
    if (!this.signatures.has(key)) {
      this.signatures.set(key, this.loadSignature(key));
    }
    return this.signatures.get(key)!;
  }

  /** Call after a signature is changed in the branding settings. */
  forgetSignature(email: string): void {
    this.signatures.delete(email.trim().toLowerCase());
  }

  private async loadSignature(email: string): Promise<string | null> {
    try {
      const { image } = await firstValueFrom(
        this.manager.getSignature(email),
      );
      if (!image) {
        return null;
      }
      return await this.fitImage(image, 15, 15, "center", "image/png");
    } catch {
      this.signatures.delete(email); // e.g. offline: try again next time
      return null;
    }
  }

  /** Address block printed under the logo. */
  addressBlock(): string[] {
    const { addressLines, email } = this.branding;
    return [...addressLines, this.taxLine(), email].filter(Boolean);
  }

  /** Contact lines in the top right corner of a receipt. */
  contactLines(): string[] {
    const { phone, mobile, shortAddress, email } = this.branding;
    return [
      phone && `Tel: ${phone}`,
      mobile && `Mob: ${mobile}`,
      shortAddress,
      email,
    ].filter(Boolean);
  }

  bankRows(): [label: string, value: string][] {
    const { bank } = this.branding;
    const rows: [string, string][] = [
      ["Account holder:", bank.accountHolder],
      ["A/c No:", bank.accountNumber],
      ["Bank Name:", bank.bankName],
      ["Swift Code:", bank.swiftCode],
      ["IBAN:", bank.iban],
    ];
    return rows.filter(([, value]) => value);
  }

  /** The two centred lines at the bottom of proposal letters. */
  footerLines(): [string, string] {
    const { phone, mobile, shortAddress, email, website } = this.branding;
    const join = (parts: string[]) => parts.filter(Boolean).join("   ");
    return [
      join([
        shortAddress,
        phone && `Tel: ${phone}`,
        mobile && `Mob: ${mobile}`,
      ]),
      join([email && `Email: ${email}`, website && `Web: ${website}`]),
    ];
  }

  /** Proposal wording with "{firm}" filled in. */
  proposalContent(): ProposalContent {
    const { proposal, legalName } = this.branding;
    const fill = (text: string) => text.split("{firm}").join(legalName);
    return {
      aboutFirm: proposal.aboutFirm.map(fill),
      purpose: fill(proposal.purpose),
      whatWeDo: proposal.whatWeDo.map(fill),
      whyChooseUs: proposal.whyChooseUs.map(fill),
      registrations: fill(proposal.registrations),
      qualityStatement: fill(proposal.qualityStatement),
      credentials: proposal.credentials.map(fill),
      indemnityInsurance: fill(proposal.indemnityInsurance),
    };
  }

  private taxLine(): string {
    const { taxNumber } = this.branding;
    return taxNumber && `TRN ${taxNumber}`;
  }

  /**
   * Draws the image inside a box of the given size without stretching it, so logos of
   * any shape (and SVGs) work. JPEGs get a white background: transparency would print black.
   */
  private async fitImage(
    source: string,
    widthMm: number,
    heightMm: number,
    align: "left" | "center",
    type: "image/jpeg" | "image/png" = "image/jpeg",
  ): Promise<string> {
    const { canvas, context } = this.createCanvas(widthMm, heightMm);

    if (type === "image/jpeg") {
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    if (source) {
      const img = await this.loadImage(source);
      this.drawContained(
        context,
        img,
        0,
        0,
        canvas.width,
        canvas.height,
        align,
      );
    }
    return canvas.toDataURL(type, 0.85);
  }

  private createCanvas(widthMm: number, heightMm: number) {
    const canvas = document.createElement("canvas");
    canvas.width = widthMm * PIXELS_PER_MM;
    canvas.height = heightMm * PIXELS_PER_MM;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Unable to get canvas context.");
    }
    return { canvas, context };
  }

  private drawContained(
    context: CanvasRenderingContext2D,
    img: HTMLImageElement,
    x: number,
    y: number,
    boxWidth: number,
    boxHeight: number,
    align: "left" | "center",
  ): void {
    const scale = Math.min(boxWidth / img.width, boxHeight / img.height);
    const width = img.width * scale;
    const height = img.height * scale;
    const offsetX = align === "left" ? 0 : (boxWidth - width) / 2;
    context.drawImage(
      img,
      x + offsetX,
      y + (boxHeight - height) / 2,
      width,
      height,
    );
  }

  private loadImage(source: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous"; // images on another host must allow CORS, or the canvas can't be exported
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Could not load image: ${source}`));
      img.src = source;
    });
  }
}
