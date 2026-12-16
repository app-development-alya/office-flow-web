import { Component, OnInit, inject } from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  AbstractControl,
  FormBuilder,
  FormsModule,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from "@angular/forms";
import { MatTabsModule } from "@angular/material/tabs";
import { MatCardModule } from "@angular/material/card";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatSelectModule } from "@angular/material/select";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatSnackBar, MatSnackBarModule } from "@angular/material/snack-bar";
import { finalize, forkJoin } from "rxjs";
import { BrandingManager } from "./branding.manager";
import { BrandingService } from "../../common/services/branding-service";
import { PdfBrandingService } from "../../common/services/pdf-branding-service";
import { EmployeeService } from "../employees/employee.service";
import { AiFeaturesService } from "../../common/services/ai-features.service";
import { EventBusService } from "../../common/event-bus-service";
import { AI_FEATURES, AiFeature, AiSettings } from "../../model/ai-settings";
import {
  Branding,
  DEFAULT_BRANDING,
  MAIL_CATEGORIES,
  MAIL_PRESETS,
  MailAccount,
  MailCategory,
  MailRoute,
  WEEK_DAYS,
  emptyMailRoutes,
} from "../../model/branding";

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
    MatSelectModule,
    MatCheckboxModule,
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
  private aiFeatures = inject(AiFeaturesService);
  private eventBus = inject(EventBusService);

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
    emails: this.fb.nonNullable.group({
      senderName: [""],
      routes: this.fb.nonNullable.group({
        account: routeGroup(this.fb),
        billing: routeGroup(this.fb),
        proposals: routeGroup(this.fb),
        services: routeGroup(this.fb),
        hr: routeGroup(this.fb),
      }),
    }),
    // One row per day, Sunday first
    workWeek: this.fb.nonNullable.array(
      WEEK_DAYS.map(() =>
        this.fb.nonNullable.group({
          off: [false],
          end: ["17:30", [Validators.required, Validators.pattern(/^([01]\d|2[0-3]):[0-5]\d$/)]],
        }),
      ),
    ),
  });

  readonly weekDays = WEEK_DAYS;

  readonly mailCategories = MAIL_CATEGORIES;
  readonly mailPresets = MAIL_PRESETS;

  accounts: MailAccount[] = [];
  accountsLoaded = false;
  /** Which account the editor is open for: "new", an id, or null when closed */
  editingAccount: "new" | number | null = null;
  accountBusy = false;
  testingAccount: number | null = null;

  // Saved on its own, as soon as the super admin clicks Save account
  accountForm = this.fb.nonNullable.group({
    preset: ["google"],
    label: ["", Validators.required],
    email: ["", [Validators.required, Validators.email]],
    host: ["", Validators.required],
    port: [465, Validators.required],
    secure: [true],
    username: [""],
    password: [""],
    isDefault: [false],
  });

  // ── AI: saved on its own with Save AI settings ──
  readonly aiFeatureList = AI_FEATURES;
  aiSettings: AiSettings | null = null;
  aiLoaded = false;
  aiBusy = false;
  aiTesting = false;

  aiForm = this.fb.nonNullable.group({
    apiKey: [""],
    model: ["", Validators.pattern(/^([a-z0-9][a-z0-9.-]*)?$/i)],
    features: this.fb.nonNullable.group(
      Object.fromEntries(AI_FEATURES.map(({ key }) => [key, true])) as Record<
        AiFeature,
        boolean
      >,
    ),
    firmProfile: ["", Validators.maxLength(5000)],
  });

  get presetHint(): string {
    return (
      MAIL_PRESETS.find((p) => p.key === this.accountForm.controls.preset.value)
        ?.hint ?? ""
    );
  }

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
      hint: "Sidebar, emails, invoices, receipts and proposals. A wide logo works best. An SVG is saved as a PNG, because emails can't show SVG.",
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

  /** Signatures and email accounts are loaded when their tab is first opened. */
  onTabChange(label: string): void {
    if (label === "Signatures" && !this.signaturesLoaded) {
      this.loadSignatures();
    }
    if (label === "Emails" && !this.accountsLoaded) {
      this.loadAccounts();
    }
    if (label === "AI" && !this.aiLoaded) {
      this.loadAi();
    }
  }

  // ── AI ──

  saveAi(removeApiKey = false): void {
    if (this.aiForm.invalid) {
      this.aiForm.markAllAsTouched();
      return;
    }
    const value = this.aiForm.getRawValue();
    if (!removeApiKey && !value.apiKey.trim() && !this.aiSettings?.hasApiKey) {
      this.notify("Enter an API key first");
      return;
    }
    this.aiBusy = true;
    this.manager
      .saveAiSettings({
        apiKey: removeApiKey ? undefined : value.apiKey.trim() || undefined,
        removeApiKey,
        model: value.model.trim(),
        features: value.features,
        firmProfile: value.firmProfile.trim(),
      })
      .pipe(finalize(() => (this.aiBusy = false)))
      .subscribe({
        next: (response) => {
          this.setAi(response.settings);
          // Show or hide AI features across the app, including the menu
          this.aiFeatures
            .reload()
            .then(() => this.eventBus.emit({ type: "UPDATE_NAV_ITEMS" }));
          this.notify(removeApiKey ? "AI key removed: AI features are now hidden" : "AI settings saved");
        },
        error: (error) => this.notify(`Could not save: ${error.message}`),
      });
  }

  removeAiKey(): void {
    if (confirm("Remove the AI key? Every AI feature will be hidden until a new key is added.")) {
      this.saveAi(true);
    }
  }

  testAi(): void {
    this.aiTesting = true;
    this.manager
      .testAiSettings()
      .pipe(finalize(() => (this.aiTesting = false)))
      .subscribe({
        next: (response) => this.notify(response.message ?? "The AI key works"),
        error: (error) => this.notify(error.message, 10000),
      });
  }

  private loadAi(): void {
    this.aiLoaded = true;
    this.manager.getAiSettings().subscribe({
      next: (response) => this.setAi(response.settings),
      error: (error) => {
        this.aiLoaded = false;
        this.notify(`Could not load AI settings: ${error.message}`);
      },
    });
  }

  private setAi(settings?: AiSettings): void {
    this.aiSettings = settings ?? null;
    this.aiForm.reset({
      apiKey: "",
      model: settings?.model ?? "",
      features: settings?.features,
      firmProfile: settings?.firmProfile ?? "",
    });
  }

  // ── Email accounts ──

  routeError(category: MailCategory): string | null {
    return (
      this.form.controls.emails.controls.routes.get([category, "cc"])?.errors?.[
        "emailLines"
      ] ?? null
    );
  }

  newAccount(): void {
    const preset = MAIL_PRESETS[0];
    this.accountForm.reset({
      preset: preset.key,
      label: "",
      email: "",
      host: preset.host,
      port: preset.port,
      secure: preset.secure,
      username: "",
      password: "",
      isDefault: !this.accounts.length,
    });
    this.setPasswordRequired(true);
    this.editingAccount = "new";
  }

  editAccount(account: MailAccount): void {
    this.accountForm.reset({
      preset:
        MAIL_PRESETS.find(
          (p) => p.host === account.host && p.port === account.port,
        )?.key ?? "other",
      label: account.label,
      email: account.email,
      host: account.host,
      port: account.port,
      secure: account.secure,
      username: account.username === account.email ? "" : account.username,
      password: "",
      isDefault: account.isDefault,
    });
    this.setPasswordRequired(false);
    this.editingAccount = account.id;
  }

  cancelAccount(): void {
    this.editingAccount = null;
  }

  onPresetChange(key: string): void {
    const preset = MAIL_PRESETS.find((p) => p.key === key);
    if (preset && preset.key !== "other") {
      this.accountForm.patchValue({
        host: preset.host,
        port: preset.port,
        secure: preset.secure,
      });
    }
  }

  /** SSL/TLS goes with port 465 and STARTTLS with 587 */
  onSecurityChange(secure: boolean): void {
    this.accountForm.controls.port.setValue(secure ? 465 : 587);
  }

  saveAccount(): void {
    if (this.accountForm.invalid) {
      this.accountForm.markAllAsTouched();
      return;
    }
    const { preset, ...value } = this.accountForm.getRawValue();
    const id = this.editingAccount === "new" ? undefined : this.editingAccount!;
    this.accountBusy = true;
    this.manager
      .saveMailAccount(
        {
          ...value,
          label: value.label.trim(),
          email: value.email.trim(),
          host: value.host.trim(),
          port: Number(value.port),
          username: value.username.trim() || value.email.trim(),
          password: value.password || undefined,
        },
        id,
      )
      .pipe(finalize(() => (this.accountBusy = false)))
      .subscribe({
        next: (response) => {
          this.setAccounts(response.accounts);
          this.editingAccount = null;
          this.notify("Email account saved");
        },
        error: (error) => this.notify(`Could not save: ${error.message}`),
      });
  }

  makeDefault(account: MailAccount): void {
    const { id, isDefault, ...rest } = account;
    this.accountBusy = true;
    this.manager
      .saveMailAccount({ ...rest, isDefault: true }, id)
      .pipe(finalize(() => (this.accountBusy = false)))
      .subscribe({
        next: (response) => this.setAccounts(response.accounts),
        error: (error) => this.notify(`Could not save: ${error.message}`),
      });
  }

  deleteAccount(account: MailAccount): void {
    if (
      !confirm(
        `Remove ${account.label} (${account.email})? Emails it sends will go through the default account.`,
      )
    ) {
      return;
    }
    this.accountBusy = true;
    this.manager
      .deleteMailAccount(account.id)
      .pipe(finalize(() => (this.accountBusy = false)))
      .subscribe({
        next: (response) => {
          this.setAccounts(response.accounts);
          this.notify("Email account removed");
        },
        error: (error) => this.notify(`Could not remove: ${error.message}`),
      });
  }

  testAccount(account: MailAccount): void {
    this.testingAccount = account.id;
    this.manager
      .testMailAccount(account.id)
      .pipe(finalize(() => (this.testingAccount = null)))
      .subscribe({
        next: (response) => this.notify(response.message ?? "Test email sent"),
        error: (error) => this.notify(error.message, 10000),
      });
  }

  private loadAccounts(): void {
    this.accountsLoaded = true;
    this.manager.getMailAccounts().subscribe({
      next: (response) => this.setAccounts(response.accounts),
      error: (error) => {
        this.accountsLoaded = false;
        this.notify(`Could not load email accounts: ${error.message}`);
      },
    });
  }

  private setAccounts(accounts?: MailAccount[]): void {
    this.accounts = accounts ?? [];
    // Kinds of email set to a removed account now use the default one
    const routes = this.form.controls.emails.controls.routes.controls;
    for (const { key } of MAIL_CATEGORIES) {
      const control = routes[key].controls.accountId;
      if (
        control.value !== null &&
        !this.accounts.some((a) => a.id === control.value)
      ) {
        control.setValue(null);
      }
    }
  }

  private setPasswordRequired(required: boolean): void {
    const password = this.accountForm.controls.password;
    password.setValidators(required ? Validators.required : null);
    password.updateValueAndValidity();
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
    let image = await this.readImage(input);
    // Emails can't show SVG, so the full logo is kept as a PNG
    if (image && field === "logoFull" && image.startsWith("data:image/svg+xml")) {
      image = await this.svgToPng(image);
    }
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
    const { bank, proposal, emails, workWeek } = branding;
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
      emails: {
        senderName: emails.senderName,
        // Branding saved before routes existed has none, so those start empty
        routes: mapRoutes(
          { ...emptyMailRoutes(), ...emails.routes },
          (route: MailRoute) => ({
            accountId: route.accountId,
            senderName: route.senderName,
            cc: lines(route.cc),
          }),
        ),
      },
      workWeek: workWeek.endOfDay.map((end, day) => ({
        off: workWeek.daysOff.includes(day),
        end,
      })),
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
      emails: {
        senderName: value.emails.senderName.trim(),
        routes: mapRoutes(value.emails.routes, (route) => ({
          accountId: route.accountId,
          senderName: route.senderName.trim(),
          cc: splitLines(route.cc),
        })),
      },
      workWeek: {
        daysOff: value.workWeek.flatMap((day, index) => (day.off ? [index] : [])),
        endOfDay: value.workWeek.map((day) => day.end),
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

  /** Draws an SVG into a PNG 280 px high (sharp at email and sidebar sizes) */
  private svgToPng(svgDataUrl: string): Promise<string | null> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        // An SVG without width and height reports 0: assume a wide logo
        const width = img.naturalWidth || 900;
        const height = img.naturalHeight || 300;
        const canvas = document.createElement("canvas");
        canvas.height = 280;
        canvas.width = Math.max(1, Math.round((width / height) * 280));
        canvas.getContext("2d")?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const png = canvas.toDataURL("image/png");
        if (png.length > 680_000) {
          // The server accepts images up to about 500 KB
          this.notify("That logo is too detailed as a PNG. Please choose a smaller PNG or JPEG");
          resolve(null);
          return;
        }
        resolve(png);
      };
      img.onerror = () => {
        this.notify("Could not use that SVG. Please choose a PNG instead");
        resolve(null);
      };
      img.src = svgDataUrl;
    });
  }

  private notify(message: string, duration = 4000): void {
    this.snack.open(message, "Close", { duration });
  }
}

/** One kind of email: which account sends it, the sender name, and copies (one per line) */
const routeGroup = (fb: FormBuilder) =>
  fb.group({
    accountId: fb.control<number | null>(null),
    senderName: fb.nonNullable.control(""),
    cc: fb.nonNullable.control("", emailLines),
  });

/** Applies fn to each kind of email */
function mapRoutes<From, To>(
  routes: Record<MailCategory, From>,
  fn: (route: From) => To,
): Record<MailCategory, To> {
  return Object.fromEntries(
    MAIL_CATEGORIES.map(({ key }) => [key, fn(routes[key])]),
  ) as Record<MailCategory, To>;
}

/** Every non-empty line must be an email address */
function emailLines(control: AbstractControl): ValidationErrors | null {
  const bad = splitLines(control.value ?? "").find(
    (line) => Validators.email({ value: line } as AbstractControl) !== null,
  );
  return bad ? { emailLines: bad } : null;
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
