// discovery-lead-create.component.ts  (NEW)
// Opens a full, editable lead form (prefilled from the discovered business) and saves it
// through your existing LeadManager.addLead. Nothing Google-related is stored on the lead;
// only the source "Lead Discovery" marks where it came from.
// Styled with the --ld-* variables from the discovery screen.
import {
  Component,
  EventEmitter,
  Input,
  Output,
  inject,
  signal,
} from "@angular/core";
import {
  AbstractControl,
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from "@angular/forms";
import { COUNTRIES } from "src/app/model/country";
import { PlaceResult, EnrichResponse } from "src/app/model/lead-discovery";
import { LeadManager } from "../marketing/leads/leads.manager";
// ASSUMPTION: adjust these two import paths to your folder layout.

const LEAD_AUTHORITIES: string[] = [
  "Abu Dhabi Department of Economic Development (ADDED)",
  "Abu Dhabi Global Market (ADGM)",
  "Ajman Department of Economic Development (Ajman DED)",
  "Ajman Free Zone (AFZ)",
  "Department of Economy and Tourism Dubai (DET)",
  "Dubai Airport Free Zone Authority (DAFZA)",
  "Dubai Development Authority (DDA)",
  "Dubai International Financial Centre (DIFC)",
  "Dubai Multi Commodities Centre (DMCC)",
  "Dubai Science Park (DSP)",
  "Dubai Silicon Oasis Authority (DSOA)",
  "Dubai South",
  "Dubai World Central (DWC)",
  "Dubai World Trade Centre",
  "Fujairah Creative City",
  "Fujairah Department of Industry and Economy",
  "Fujairah Free Zone (FFZ)",
  "Hamriyah Free Zone Authority (HFZA)",
  "International Free Zone Authority (IFZA)",
  "Jebel Ali Free Zone Authority (JAFZA)",
  "Khalifa Economic Zones Abu Dhabi (KEZAD)",
  "Masdar City Free Zone",
  "Meydan Free Zone",
  "RAK Digital Assets Oasis (RAK DAO)",
  "Ras Al Khaimah Department of Economic Development (RAK DED)",
  "Ras Al Khaimah Economic Zone (RAKEZ)",
  "Sharjah Airport International Free Zone (SAIF Zone)",
  "Sharjah Department of Economic Development (SEDD)",
  "Sharjah Media City (SHAMS)",
  "Umm Al Quwain Department of Economic Development (UAQ DED)",
  "Umm Al Quwain Free Trade Zone (UAQ FTZ)",
];

const DEFAULT_SOURCE = "Lead Discovery";
// same rules as your lead form
const EMAIL_RE =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)*$/;
const PHONE_RE = /^(\+\d{1,3}[- ]?)?\d{10}$/;
const MAX = 255; // column length in the leads table

const emailList = (c: AbstractControl): ValidationErrors | null => {
  const list = String(c.value ?? "")
    .split(",")
    .map((e) => e.trim());
  return list.every((e) => EMAIL_RE.test(e)) ? null : { invalidEmails: true };
};
const notBlank = (c: AbstractControl): ValidationErrors | null =>
  String(c.value ?? "").trim() ? null : { required: true };

export interface CreatedLead {
  id: string | null;
  lead: any;
}

type Field =
  | "name"
  | "registrationAuthority"
  | "nationality"
  | "address"
  | "contactPerson"
  | "email"
  | "phoneNumber";

const REQUIRED_TEXT: Partial<Record<Field, string>> = {
  name: "Name is required",
  contactPerson: "Contact person is required",
  email: "Email is required",
  phoneNumber: "Phone number is required",
};
const OTHER_TEXT: Partial<Record<Field, string>> = {
  email: "Enter valid email addresses separated by commas",
  phoneNumber: "Enter a valid phone number, including the country code",
};

let nextId = 0;

@Component({
  selector: "app-discovery-lead-create",
  standalone: true,
  imports: [ReactiveFormsModule],
  host: { "[class.dlc-open]": "open()" },
  template: `
    @if (!open()) {
      <button
        type="button"
        class="dlc-btn"
        [class.primary]="primary"
        [class.large]="large"
        (click)="onAdd()"
      >
        {{ label }}
      </button>
    } @else {
      <form
        [formGroup]="form"
        (ngSubmit)="submit()"
        class="dlc-form"
        novalidate
      >
        <p class="dlc-lead">
          Check the details below. You can edit anything before the lead is
          created.
        </p>

        <fieldset class="dlc-section">
          <legend>Company</legend>
          <div class="dlc-grid">
            <label class="dlc-field">
              <span>Name</span>
              <input
                class="dlc-input"
                formControlName="name"
                autocomplete="off"
                [class.invalid]="invalid('name')"
                [attr.aria-invalid]="invalid('name')"
              />
              @if (invalid("name")) {
                <span class="dlc-field-error" role="alert">{{
                  errorText("name")
                }}</span>
              }
            </label>

            <label class="dlc-field">
              <span>Registration authority <em>optional</em></span>
              <input
                class="dlc-input"
                formControlName="registrationAuthority"
                autocomplete="off"
                [attr.list]="uid + '-auth'"
              />
              <datalist [id]="uid + '-auth'">
                @for (a of authorities; track a) {
                  <option [value]="a"></option>
                }
              </datalist>
              @if (invalid("registrationAuthority")) {
                <span class="dlc-field-error" role="alert">{{
                  errorText("registrationAuthority")
                }}</span>
              }
            </label>

            <label class="dlc-field">
              <span>Nationality <em>optional</em></span>
              <input
                class="dlc-input"
                formControlName="nationality"
                autocomplete="off"
                [attr.list]="uid + '-nat'"
              />
              <datalist [id]="uid + '-nat'">
                @for (n of nationalities; track n) {
                  <option [value]="n"></option>
                }
              </datalist>
              @if (invalid("nationality")) {
                <span class="dlc-field-error" role="alert">{{
                  errorText("nationality")
                }}</span>
              }
            </label>

            <label class="dlc-field dlc-full">
              <span>Address <em>optional</em></span>
              <textarea
                class="dlc-input dlc-textarea"
                rows="2"
                formControlName="address"
                [class.invalid]="invalid('address')"
              ></textarea>
              @if (invalid("address")) {
                <span class="dlc-field-error" role="alert">{{
                  errorText("address")
                }}</span>
              }
            </label>
          </div>
        </fieldset>

        <fieldset class="dlc-section">
          <legend>Contact</legend>
          <div class="dlc-grid">
            <label class="dlc-field">
              <span>Contact person</span>
              <input
                class="dlc-input"
                formControlName="contactPerson"
                autocomplete="off"
                [class.invalid]="invalid('contactPerson')"
                [attr.aria-invalid]="invalid('contactPerson')"
              />
              @if (invalid("contactPerson")) {
                <span class="dlc-field-error" role="alert">{{
                  errorText("contactPerson")
                }}</span>
              }
            </label>

            <label class="dlc-field">
              <span>Email</span>
              <input
                class="dlc-input"
                formControlName="email"
                autocomplete="off"
                [class.invalid]="invalid('email')"
                [attr.aria-invalid]="invalid('email')"
              />
              @if (invalid("email")) {
                <span class="dlc-field-error" role="alert">{{
                  errorText("email")
                }}</span>
              }
            </label>

            <label class="dlc-field">
              <span>Phone number</span>
              <input
                class="dlc-input"
                formControlName="phoneNumber"
                autocomplete="off"
                [class.invalid]="invalid('phoneNumber')"
                [attr.aria-invalid]="invalid('phoneNumber')"
              />
              @if (invalid("phoneNumber")) {
                <span class="dlc-field-error" role="alert">{{
                  errorText("phoneNumber")
                }}</span>
              }
            </label>
          </div>
        </fieldset>

        <!-- <p class="dlc-source">
          Source: <strong>{{ source }}</strong>
        </p> -->

        <div class="dlc-actions">
          <button type="submit" class="dlc-btn primary" [disabled]="saving()">
            {{ saving() ? "Creating…" : "Create lead" }}
          </button>
          <button
            type="button"
            class="dlc-btn"
            [disabled]="saving()"
            (click)="open.set(false)"
          >
            Cancel
          </button>
        </div>
      </form>
    }

    @if (error(); as e) {
      <p class="dlc-error" role="alert">{{ e }}</p>
    }
  `,
  styles: [
    `
      :host {
        display: block;
      }
      :host(.dlc-open) {
        flex: 1 1 100%;
      }

      .dlc-btn {
        font: inherit;
        font-size: 0.88rem;
        font-weight: 600;
        cursor: pointer;
        padding: 0.55rem 1.1rem;
        border: 1px solid var(--ld-line, #e2e8f0);
        border-radius: 999px;
        background: var(--ld-surface, #fff);
        color: var(--ld-ink, #1f2937);
        transition:
          background 0.15s ease,
          border-color 0.15s ease;
      }
      .dlc-btn:hover:not(:disabled) {
        background: var(--ld-wash, #f8fafc);
        border-color: #cbd5e1;
      }
      .dlc-btn.primary {
        background: var(--ld-accent, var(--cui-primary));
        border-color: var(--ld-accent, var(--cui-primary));
        color: var(--ld-accent-ink, #fff);
      }
      .dlc-btn.primary:hover:not(:disabled) {
        background: #0a2d6e;
        border-color: #0a2d6e;
      }
      .dlc-btn.large {
        padding: 0.7rem 1.6rem;
        font-size: 0.95rem;
      }
      .dlc-btn:disabled {
        opacity: 0.5;
        cursor: not-allowed;
      }
      .dlc-btn:focus-visible,
      .dlc-input:focus-visible {
        outline: 3px solid var(--ld-accent, var(--cui-primary));
        outline-offset: 2px;
      }

      .dlc-form {
        display: grid;
        gap: 1rem;
        width: 100%;
        box-sizing: border-box;
        padding: 1.1rem 1.2rem;
        background: var(--ld-wash, #f8fafc);
        border: 1px solid var(--ld-line, #e2e8f0);
        border-radius: var(--ld-radius, 10px);
      }
      .dlc-lead {
        margin: 0;
        font-size: 0.9rem;
      }

      .dlc-section {
        border: 0;
        margin: 0;
        padding: 0;
        min-width: 0;
      }
      .dlc-section legend {
        padding: 0;
        margin-bottom: 0.5rem;
        font-size: 0.72rem;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--ld-muted, #64748b);
      }
      .dlc-grid {
        display: grid;
        gap: 0.8rem;
        grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr));
      }
      .dlc-full {
        grid-column: 1 / -1;
      }

      .dlc-field {
        display: grid;
        gap: 0.3rem;
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--ld-muted, #64748b);
      }
      .dlc-field em {
        font-style: normal;
        font-weight: 400;
        color: #94a3b8;
        margin-left: 0.35rem;
      }
      .dlc-input {
        box-sizing: border-box;
        width: 100%;
        height: 44px;
        padding: 0 1rem;
        font: inherit;
        font-size: 0.9rem;
        font-weight: 400;
        color: var(--ld-ink, #1f2937);
        background: var(--ld-surface, #fff);
        border: 1px solid var(--ld-line, #e2e8f0);
        border-radius: 999px;
        outline: 0;
      }
      .dlc-textarea {
        height: auto;
        padding: 0.7rem 1rem;
        border-radius: 14px;
        resize: vertical;
      }
      .dlc-input:focus {
        border-color: var(--ld-accent, var(--cui-primary));
        box-shadow: 0 0 0 3px rgba(var(--cui-primary-rgb), 0.1);
      }
      .dlc-input.invalid {
        border-color: var(--ld-weak, #b42318);
      }

      .dlc-source {
        margin: 0;
        font-size: 0.85rem;
        color: var(--ld-muted, #64748b);
      }
      .dlc-source strong {
        color: var(--ld-ink, #1f2937);
      }
      .dlc-field-error,
      .dlc-error {
        color: var(--ld-weak, #b42318);
        font-weight: 600;
        font-size: 0.8rem;
      }
      .dlc-error {
        margin: 0.6rem 0 0;
      }
      .dlc-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 0.6rem;
      }
    `,
  ],
})
export class DiscoveryLeadCreateComponent {
  private fb = inject(FormBuilder);
  private leads = inject(LeadManager);

  @Input({ required: true }) place!: PlaceResult;
  @Input() enriched: EnrichResponse | null = null;
  @Input() label = "Add as lead";
  @Input() primary = true;
  @Input() large = false;
  @Output() created = new EventEmitter<CreatedLead>();

  readonly open = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);

  readonly uid = `dlc-${nextId++}`;
  readonly source = DEFAULT_SOURCE;
  readonly authorities = LEAD_AUTHORITIES;
  readonly nationalities: string[] = (COUNTRIES as any[]).map((c) =>
    String(c.name),
  );
  form: FormGroup = this.fb.group({});

  invalid(name: Field): boolean {
    const c = this.form.get(name);
    return !!c && c.invalid && c.touched;
  }

  errorText(name: Field): string {
    const c = this.form.get(name);
    if (c?.hasError("required"))
      return REQUIRED_TEXT[name] ?? "This field is required";
    if (c?.hasError("maxlength")) return `Too long (maximum ${MAX} characters)`;
    return OTHER_TEXT[name] ?? "Invalid value";
  }

  onAdd(): void {
    this.error.set(null);
    const d = this.enriched?.draft ?? {};
    this.form = this.fb.group({
      name: [
        (d.name || this.place.name || "").trim(),
        [notBlank, Validators.maxLength(MAX)],
      ],
      registrationAuthority: ["", [Validators.maxLength(MAX)]],
      nationality: ["", [Validators.maxLength(MAX)]],
      address: [
        (d.address || this.place.address || "").trim(),
        [Validators.maxLength(MAX)],
      ],
      contactPerson: ["", [notBlank, Validators.maxLength(MAX)]],
      email: [
        (d.email ?? "").trim(),
        [notBlank, emailList, Validators.maxLength(MAX)],
      ],
      phoneNumber: [
        (d.phoneNumber ?? "").trim() || "+971",
        [notBlank, Validators.pattern(PHONE_RE)],
      ],
    });
    this.open.set(true);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.create(this.form.value);
  }

  private countryCodeOf(phone: string): string {
    const codes = (COUNTRIES as any[])
      .map((c) => String(c.code))
      .filter((c) => phone.startsWith(c))
      .sort((a, b) => b.length - a.length);
    return codes[0] ?? "+971";
  }

  private create(v: Record<Field, string>): void {
    const phone = v.phoneNumber.replace(/\s+/g, "");

    // Same shape your lead form sends to addLead.
    const payload: Record<string, unknown> = {
      name: v.name.trim(),
      address: (v.address ?? "").trim(),
      email: v.email.replace(/\s/g, ""),
      countryCode: this.countryCodeOf(phone),
      phoneNumber: phone,
      contactPerson: v.contactPerson.trim(),
      source: this.enriched?.suggestedSource ?? DEFAULT_SOURCE,
      referredBy: null,
      registrationAuthority: (v.registrationAuthority ?? "").trim() || null,
      contactPersonNationality: (v.nationality ?? "").trim() || null,
    };

    this.saving.set(true);
    this.error.set(null);
    this.leads.addLead(payload as any).subscribe({
      next: (res: any) => {
        this.saving.set(false);
        this.open.set(false);
        // ASSUMPTION: addLead returns the created lead (or { data: lead }) including its id.
        const lead = res && typeof res === "object" ? (res.data ?? res) : null;
        const id: string | null = lead?.company?.id ?? null;
        this.created.emit({ id, lead: id ? lead : { ...payload, id } });
      },
      error: (err: any) => {
        this.saving.set(false);
        this.error.set(
          err?.message || "Something went wrong, please try again.",
        );
      },
    });
  }
}
