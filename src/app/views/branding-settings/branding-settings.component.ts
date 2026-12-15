import { Component, OnInit, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatTabsModule } from "@angular/material/tabs";
import { MatCardModule } from "@angular/material/card";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatSnackBar, MatSnackBarModule } from "@angular/material/snack-bar";
import { finalize, forkJoin } from "rxjs";
import { BrandingManager } from "./branding.manager";
import { BrandingService } from "../../common/services/branding-service";
import { PdfBrandingService } from "../../common/services/pdf-branding-service";
import { EmployeeService } from "../employees/employee.service";
import { Branding, DEFAULT_BRANDING } from "../../model/branding";

type ImageField = "logoFull" | "logoIcon" | "favicon" | "stampImage";

interface SignatureRow {
  name: string;
  email: string;
  image: string;
  busy: boolean;
}

/** Larger images make every page load slower, since logos come with the first request. */
const MAX_IMAGE_BYTES = 500 * 1024;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/svg+xml", "image/webp"];

/** Super admin page for the firm's name, logos, colours and everything printed on PDFs. */
@Component({
  selector: "app-branding-settings",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatTabsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSnackBarModule,
  ],
  templateUrl: "./branding-settings.component.html",
  styleUrls: ["./branding-settings.component.scss"],
})
export class BrandingSettingsComponent implements OnInit {
  private fb = inject(FormBuilder);
  private manager = inject(BrandingManager);
  private brandingService = inject(BrandingService);
  private pdfBranding = inject(PdfBrandingService);
  private employeeService = inject(EmployeeService);
  private snack = inject(MatSnackBar);

  loading = true;
  saving = false;

  // Lists are edited as text: one item per line, or paragraphs separated by a blank line
  form = this.fb.nonNullable.group({
    appName: ["", Validators.required],
    legalName: ["", Validators.required],
    primaryColor: ["", Validators.pattern(/^(#[0-9a-fA-F]{6})?$/)],
    addressLines: [""],
    shortAddress: [""],
    taxNumber: [""],
    phone: [""],
    mobile: [""],
    email: ["", Validators.email],
    website: [""],
    signatoryName: [""],
    signatoryTitle: [""],
    bank: this.fb.nonNullable.group({
      accountHolder: [""],
      accountNumber: [""],
      bankName: [""],
      swiftCode: [""],
      iban: [""],
    }),
    proposal: this.fb.nonNullable.group({
      aboutFirm: [""],
      purpose: [""],
      whatWeDo: [""],
      whyChooseUs: [""],
      registrations: [""],
      qualityStatement: [""],
      credentials: [""],
      indemnityInsurance: [""],
    }),
  });

  images: Record<ImageField, string> = {
    logoFull: "",
    logoIcon: "",
    favicon: "",
    stampImage: "",
  };

  readonly imageSlots: { field: ImageField; label: string; hint: string }[] = [
    {
      field: "logoFull",
      label: "Full logo",
      hint: "Sidebar, invoices, receipts and proposals. A wide logo works best.",
    },
    {
      field: "logoIcon",
      label: "Icon",
      hint: "Collapsed sidebar, proposal banner and QR codes. Square.",
    },
    {
      field: "favicon",
      label: "Browser tab icon",
      hint: "Square, at least 32 × 32 px.",
    },
    {
      field: "stampImage",
      label: "Company stamp",
      hint: "Printed next to the authorised signature. Leave empty to stamp by hand.",
    },
  ];

  signatures: SignatureRow[] = [];
  signatureFilter = "";
  signaturesLoaded = false;

  get filteredSignatures(): SignatureRow[] {
    const filter = this.signatureFilter.trim().toLowerCase();
    return this.signatures.filter(
      (row) =>
        !filter ||
        row.name.toLowerCase().includes(filter) ||
        row.email.includes(filter),
    );
  }

  ngOnInit(): void {
    this.manager
      .getBranding()
      .pipe(finalize(() => (this.loading = false)))
      .subscribe({
        // Before the first save nothing is stored, so this starts from what the app shows now
        next: (response) => {
          this.brandingService.apply(response.branding);
          this.fill(this.brandingService.branding);
        },
        error: (error) => {
          this.fill(this.brandingService.branding);
          this.notify(`Could not load saved branding: ${error.message}`);
        },
      });
  }

  /** Signatures are loaded when their tab is first opened. */
  onTabChange(index: number): void {
    if (index === 4 && !this.signaturesLoaded) {
      this.loadSignatures();
    }
  }

  isDefaultImage(field: ImageField): boolean {
    return field !== "stampImage" && !this.images[field];
  }

  preview(field: ImageField): string {
    return (
      this.images[field] ||
      (field === "stampImage" ? "" : DEFAULT_BRANDING[field])
    );
  }

  async onImagePicked(field: ImageField, input: HTMLInputElement) {
    const image = await this.readImage(input);
    if (image) {
      this.images[field] = image;
      this.form.markAsDirty();
    }
  }

  /** The theme colour when none is set, as in styles.scss */
  readonly defaultColor = "#001c4c";

  pickColor(input: HTMLInputElement): void {
    this.form.controls.primaryColor.setValue(input.value);
    this.form.markAsDirty();
  }

  removeImage(field: ImageField): void {
    this.images[field] = "";
    this.form.markAsDirty();
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notify("Please fix the highlighted fields");
      return;
    }
    const branding = this.toBranding();
    this.saving = true;
    this.manager
      .saveBranding(branding)
      .pipe(finalize(() => (this.saving = false)))
      .subscribe({
        next: (response) => {
          this.brandingService.apply(response.branding ?? branding);
          this.form.markAsPristine();
          this.notify("Branding saved");
        },
        error: (error) => this.notify(`Could not save: ${error.message}`),
      });
  }

  async onSignaturePicked(row: SignatureRow, input: HTMLInputElement) {
    const image = await this.readImage(input);
    if (!image) {
      return;
    }
    row.busy = true;
    this.manager
      .saveSignature(row.email, image)
      .pipe(finalize(() => (row.busy = false)))
      .subscribe({
        next: () => {
          row.image = image;
          this.pdfBranding.forgetSignature(row.email);
          this.notify(`Signature saved for ${row.name}`);
        },
        error: (error) => this.notify(`Could not save: ${error.message}`),
      });
  }

  removeSignature(row: SignatureRow): void {
    row.busy = true;
    this.manager
      .deleteSignature(row.email)
      .pipe(finalize(() => (row.busy = false)))
      .subscribe({
        next: () => {
          row.image = "";
          this.pdfBranding.forgetSignature(row.email);
          this.notify(`Signature removed for ${row.name}`);
        },
        error: (error) => this.notify(`Could not remove: ${error.message}`),
      });
  }

  private loadSignatures(): void {
    this.signaturesLoaded = true;
    forkJoin([
      this.employeeService.getAllEmployees(),
      this.manager.getSignatures(),
    ]).subscribe({
      next: ([employees, saved]) => {
        const images = new Map(
          (saved.signatures ?? []).map((s) => [s.email.toLowerCase(), s.image]),
        );
        this.signatures = (employees.data ?? [])
          .filter((employee) => employee.email)
          .map((employee) => {
            const email = employee.email!.trim().toLowerCase();
            return {
              name:
                [employee.firstName, employee.lastName]
                  .filter(Boolean)
                  .join(" ") || email,
              email,
              image: images.get(email) ?? "",
              busy: false,
            };
          })
          .sort((a, b) => a.name.localeCompare(b.name));
      },
      error: (error) => {
        this.signaturesLoaded = false;
        this.notify(`Could not load signatures: ${error.message}`);
      },
    });
  }

  private fill(branding: Branding): void {
    const { bank, proposal } = branding;
    this.form.reset({
      appName: branding.appName,
      legalName: branding.legalName,
      primaryColor: branding.primaryColor,
      addressLines: lines(branding.addressLines),
      shortAddress: branding.shortAddress,
      taxNumber: branding.taxNumber,
      phone: branding.phone,
      mobile: branding.mobile,
      email: branding.email,
      website: branding.website,
      signatoryName: branding.signatoryName,
      signatoryTitle: branding.signatoryTitle,
      bank,
      proposal: {
        ...proposal,
        aboutFirm: paragraphs(proposal.aboutFirm),
        whatWeDo: paragraphs(proposal.whatWeDo),
        whyChooseUs: paragraphs(proposal.whyChooseUs),
        credentials: lines(proposal.credentials),
      },
    });
    // Show the default logos as "default" rather than as uploaded images
    for (const { field } of this.imageSlots) {
      const value = branding[field];
      this.images[field] =
        field !== "stampImage" && value === DEFAULT_BRANDING[field]
          ? ""
          : value;
    }
  }

  private toBranding(): Branding {
    const value = this.form.getRawValue();
    return {
      ...value,
      ...this.images,
      primaryColor: value.primaryColor.toLowerCase(),
      addressLines: splitLines(value.addressLines),
      proposal: {
        ...value.proposal,
        aboutFirm: splitParagraphs(value.proposal.aboutFirm),
        whatWeDo: splitParagraphs(value.proposal.whatWeDo),
        whyChooseUs: splitParagraphs(value.proposal.whyChooseUs),
        credentials: splitLines(value.proposal.credentials),
      },
    };
  }

  /** Reads the picked file as a data URL, or explains why it can't be used. */
  private readImage(input: HTMLInputElement): Promise<string | null> {
    const file = input.files?.[0];
    input.value = ""; // so picking the same file again still triggers a change
    if (!file) {
      return Promise.resolve(null);
    }
    if (!IMAGE_TYPES.includes(file.type)) {
      this.notify("Please choose a PNG, JPEG, SVG or WebP image");
      return Promise.resolve(null);
    }
    if (file.size > MAX_IMAGE_BYTES) {
      this.notify("Please choose an image smaller than 500 KB");
      return Promise.resolve(null);
    }
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => {
        this.notify("Could not read that file");
        resolve(null);
      };
      reader.readAsDataURL(file);
    });
  }

  private notify(message: string): void {
    this.snack.open(message, "Close", { duration: 4000 });
  }
}

const lines = (items?: string[]) => (items ?? []).join("\n");
const paragraphs = (items?: string[]) => (items ?? []).join("\n\n");
const splitLines = (text: string) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
const splitParagraphs = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim().replace(/\s*\n\s*/g, " "))
    .filter(Boolean);
