import {
  Component,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ChangeDetectorRef,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  FormBuilder,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from "@angular/forms";
import { MatCardModule } from "@angular/material/card";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatFormFieldModule } from "@angular/material/form-field";
import { MatInputModule } from "@angular/material/input";
import { MatSelectModule } from "@angular/material/select";
import { MatCheckboxModule } from "@angular/material/checkbox";
import { MatDialog } from "@angular/material/dialog";
import { FtaAccount, FtaLoginMethod } from "../../../../model/fta-account";
import { ConfirmDialogComponent } from "../../../confirm-dialog/confirm-dialog.component";
import { FtaAccountService } from "../fta-account-service";
import { MatSnackBar } from "@angular/material/snack-bar";

const REVEAL_TIMEOUT_MS = 30_000;

@Component({
  selector: "app-company-fta-account",
  standalone: true,
  templateUrl: "./company-fta-account.component.html",
  styleUrls: ["./company-fta-account.component.scss"],
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatCheckboxModule,
  ],
})
export class CompanyFtaAccountComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) companyId!: string;
  @Input() companyName = "";
  @Input() trnNumber?: string | null;

  account: FtaAccount | null = null;
  form: FormGroup;
  isLoading = false;
  isSaving = false;
  isBusy = false; // reveal / download in progress
  editing = false;
  message: { type: "success" | "error"; text: string } | null = null;

  revealedPassword: string | null = null;
  private hideTimer?: ReturnType<typeof setTimeout>;

  loginMethods: { value: FtaLoginMethod; label: string }[] = [
    { value: "EMAIL_PASSWORD", label: "Email / Password" },
    { value: "UAE_PASS", label: "UAE Pass" },
  ];

  constructor(
    private fb: FormBuilder,
    private ftaService: FtaAccountService,
    private dialog: MatDialog,
    private cdr: ChangeDetectorRef,
    private snackBar: MatSnackBar,
  ) {
    this.form = this.fb.group({
      loginMethod: ["EMAIL_PASSWORD", Validators.required],
      username: [""],
      password: [""],
      registeredEmail: ["", Validators.email],
      registeredMobile: [""],
      notes: [""],
      markVerified: [false],
    });
    this.form
      .get("loginMethod")!
      .valueChanges.subscribe(() => this.applyValidators());
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes["companyId"] && this.companyId) this.load();
  }

  ngOnDestroy() {
    this.clearReveal();
  }

  get usesPassword(): boolean {
    return this.form.get("loginMethod")?.value === "EMAIL_PASSWORD";
  }

  // ---------- load ----------
  load() {
    this.isLoading = true;
    this.ftaService.get(this.companyId).subscribe({
      next: (acc) => {
        this.account = acc;
        this.isLoading = false;
        this.cdr.detectChanges();
      },
      error: (e) => {
        this.isLoading = false;
        this.showError(e);
      },
    });
  }

  // ---------- edit ----------
  startEdit() {
    this.clearReveal();
    this.message = null;
    this.form.reset({
      loginMethod: this.account?.loginMethod ?? "EMAIL_PASSWORD",
      username: this.account?.username ?? "",
      password: "",
      registeredEmail: this.account?.registeredEmail ?? "",
      registeredMobile: this.account?.registeredMobile ?? "",
      notes: this.account?.notes ?? "",
      markVerified: false,
    });
    this.applyValidators();
    this.editing = true;
  }

  cancelEdit() {
    this.editing = false;
    this.form.reset();
  }

  private applyValidators() {
    const pw = this.form.get("password")!;
    const user = this.form.get("username")!;
    // password is mandatory only when none is stored yet
    if (this.usesPassword && !this.account?.hasPassword) {
      pw.setValidators(Validators.required);
    } else {
      pw.clearValidators();
    }
    this.usesPassword
      ? user.setValidators(Validators.required)
      : user.clearValidators();
    pw.updateValueAndValidity({ emitEvent: false });
    user.updateValueAndValidity({ emitEvent: false });
  }

  save() {
    if (this.form.invalid) return;
    const v = this.form.value;

    const payload: any = {
      loginMethod: v.loginMethod,
      username: this.usesPassword ? v.username?.trim() : null,
      registeredEmail: v.registeredEmail?.trim() || null,
      registeredMobile: v.registeredMobile?.trim() || null,
      notes: v.notes?.trim() || null,
      // the backend overwrites this column on every save, so always send it back
      lastVerifiedAt: v.markVerified
        ? new Date().toISOString()
        : (this.account?.lastVerifiedAt ?? null),
    };
    if (this.usesPassword && v.password) payload.password = v.password;

    this.isSaving = true;
    this.ftaService.save(this.companyId, payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.editing = false;
        this.form.get("password")?.reset(""); // don't keep it in memory
        this.notify("FTA account saved");
        this.load();
      },
      error: (e) => {
        this.isSaving = false;
        this.showError(e);
      },
    });
  }

  // ---------- reveal / copy ----------
  toggleReveal() {
    if (this.revealedPassword) return this.clearReveal();
    this.isBusy = true;
    this.ftaService.reveal(this.companyId).subscribe({
      next: ({ password }) => {
        this.isBusy = false;
        this.revealedPassword = password;
        this.hideTimer = setTimeout(() => {
          this.clearReveal();
          this.cdr.detectChanges();
        }, REVEAL_TIMEOUT_MS);
        this.cdr.detectChanges();
      },
      error: (e) => {
        this.isBusy = false;
        this.showError(e);
      },
    });
  }

  private clearReveal() {
    this.revealedPassword = null;
    if (this.hideTimer) clearTimeout(this.hideTimer);
  }

  copy(text?: string | null) {
    if (!text) return;
    navigator.clipboard.writeText(text).then(() => {
      this.notify("Copied to clipboard");
      this.cdr.detectChanges();
    });
  }

  copyPassword() {
    if (this.revealedPassword) return this.copy(this.revealedPassword);
    this.isBusy = true;
    this.ftaService.reveal(this.companyId).subscribe({
      next: ({ password }) => {
        this.isBusy = false;
        this.copy(password);
      },
      error: (e) => {
        this.isBusy = false;
        this.showError(e);
      },
    });
  }

  // ---------- download ----------
  downloadCredentials() {
    if (!this.account) return;
    if (!this.account.hasPassword) return this.buildAndDownload(null);

    this.isBusy = true;
    this.ftaService.reveal(this.companyId).subscribe({
      next: ({ password }) => {
        this.isBusy = false;
        this.buildAndDownload(password);
      },
      error: (e) => {
        this.isBusy = false;
        this.showError(e);
      },
    });
  }

  private buildAndDownload(password: string | null) {
    const a = this.account!;
    const method = this.loginMethods.find(
      (m) => m.value === a.loginMethod,
    )?.label;
    const lines = [
      "FTA PORTAL (EMARATAX) CREDENTIALS",
      "=================================",
      `Client            : ${this.companyName}`,
      this.trnNumber ? `TRN               : ${this.trnNumber}` : null,
      `Login method      : ${method}`,
      a.username ? `Username          : ${a.username}` : null,
      password ? `Password          : ${password}` : null,
      a.registeredEmail ? `Registered email : ${a.registeredEmail}` : null,
      a.registeredMobile ? `Registered mobile: ${a.registeredMobile}` : null,
      a.notes ? `Notes             : ${a.notes}` : null,
      "",
      `Downloaded on ${new Date().toLocaleString()}`,
      "CONFIDENTIAL - delete this file after use.",
    ].filter((l): l is string => l !== null);

    const blob = new Blob([lines.join("\r\n")], {
      type: "text/plain;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const safeName = (this.companyName || "client").replace(
      /[^a-z0-9]+/gi,
      "_",
    );
    link.href = url;
    link.download = `${safeName}_FTA_credentials.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  // ---------- delete ----------
  deleteAccount() {
    this.dialog
      .open(ConfirmDialogComponent, {
        width: "350px",
        data: {
          title: "Delete FTA credentials",
          message:
            "This permanently removes the stored login for this client. Continue?",
        },
      })
      .afterClosed()
      .subscribe((ok) => {
        if (!ok) return;
        this.clearReveal();
        this.ftaService.delete(this.companyId).subscribe({
          next: () => {
            this.account = null;
            this.notify("FTA credentials deleted");
            this.cdr.detectChanges();
          },
          error: (e) => this.showError(e),
        });
      });
  }

  private showError(e: any) {
    this.notify(
      e?.message || "Something went wrong, please try again later",
      true,
    );
  }

  private notify(text: string, isError = false) {
    this.snackBar.open(text, "Close", {
      duration: 5000,
      panelClass: isError ? "snack-error" : "snack-success",
    });
  }
}
