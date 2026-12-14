// lead-discovery.component.ts  (NEW)
import { HttpErrorResponse } from "@angular/common/http";
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";

import {
  CreatedLead,
  DiscoveryLeadCreateComponent,
} from "./discovery-lead-create.component";
import {
  PlaceResult,
  Usage,
  EnrichResponse,
  SearchQuery,
  LeadAnalysis,
} from "src/app/model/lead-discovery";
import { LeadManager } from "../marketing/leads/leads.manager";

interface Band {
  label: string;
  cls: "strong" | "possible" | "weak" | "competitor";
}

@Component({
  selector: "app-lead-discovery",
  standalone: true,
  imports: [FormsModule, DiscoveryLeadCreateComponent],
  templateUrl: "./lead-discovery.component.html",
  styleUrls: ["./lead-discovery.component.scss"],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeadDiscoveryComponent {
  private api = inject(LeadManager);
  private router = inject(Router);

  // form fields
  category = "";
  area = "Dubai";

  // state
  readonly results = signal<PlaceResult[]>([]);
  readonly nextPageToken = signal<string | null>(null);
  readonly searching = signal(false);
  readonly loadingMore = signal(false);
  readonly searched = signal(false);
  readonly searchError = signal<string | null>(null);
  readonly hideKnown = signal(true);
  readonly usage = signal<Usage | null>(null);

  readonly selectedId = signal<string | null>(null);
  readonly analyses = signal<Record<string, EnrichResponse>>({});
  readonly analysingId = signal<string | null>(null);
  readonly analyseError = signal<string | null>(null);
  readonly copied = signal(false);
  readonly createdLeads = signal<Record<string, CreatedLead>>({});

  private lastQuery: SearchQuery | null = null;

  readonly visible = computed(() =>
    this.hideKnown()
      ? this.results().filter((p) => !p.duplicate)
      : this.results(),
  );
  readonly hiddenCount = computed(
    () => this.results().length - this.visible().length,
  );

  readonly selected = computed(
    () => this.results().find((p) => p.placeId === this.selectedId()) ?? null,
  );
  readonly enriched = computed(() => {
    const s = this.selected();
    return s ? (this.analyses()[s.placeId] ?? null) : null;
  });
  readonly analysis = computed<LeadAnalysis | null>(
    () => this.enriched()?.analysis ?? null,
  );

  readonly detailsLeft = computed(() => {
    const u = this.usage()?.details_enterprise;
    return u ? Math.max(0, u.cap - u.used) : null;
  });
  readonly detailsLow = computed(() => {
    const u = this.usage()?.details_enterprise;
    return !!u && u.cap - u.used <= Math.ceil(u.cap * 0.1);
  });

  search(): void {
    const category = this.category.trim();
    const area = this.area.trim();
    if (category.length < 2 || area.length < 2) {
      this.searchError.set(
        "Enter a business type and an area, at least 2 characters each.",
      );
      return;
    }
    this.lastQuery = { category, area };
    this.searching.set(true);
    this.searchError.set(null);
    this.selectedId.set(null);

    this.api.search(this.lastQuery).subscribe({
      next: (res) => {
        this.results.set(res.results);
        this.nextPageToken.set(res.nextPageToken);
        this.usage.set(res.usage);
        this.searched.set(true);
        this.searching.set(false);
      },
      error: (err) => {
        this.searchError.set(this.errorMessage(err));
        this.searching.set(false);
      },
    });
  }

  loadMore(): void {
    if (!this.lastQuery || !this.nextPageToken() || this.loadingMore()) return;
    this.loadingMore.set(true);
    this.searchError.set(null);

    this.api.search(this.lastQuery, this.nextPageToken()).subscribe({
      next: (res) => {
        const seen = new Set(this.results().map((r) => r.placeId));
        this.results.update((cur) => [
          ...cur,
          ...res.results.filter((r) => !seen.has(r.placeId)),
        ]);
        this.nextPageToken.set(res.nextPageToken);
        this.usage.set(res.usage);
        this.loadingMore.set(false);
      },
      error: (err) => {
        this.searchError.set(this.errorMessage(err));
        this.loadingMore.set(false);
      },
    });
  }

  select(p: PlaceResult): void {
    this.selectedId.set(p.placeId);
    this.analyseError.set(null);
    this.copied.set(false);
  }

  closeDetail(): void {
    this.selectedId.set(null);
  }

  analyse(p: PlaceResult): void {
    if (this.analyses()[p.placeId] || this.analysingId() || p.duplicate) return;
    this.analysingId.set(p.placeId);
    this.analyseError.set(null);

    this.api.enrich(p.placeId).subscribe({
      next: (res) => {
        this.analyses.update((m) => ({ ...m, [p.placeId]: res }));
        this.usage.set(res.usage);
        this.analysingId.set(null);
      },
      error: (err) => {
        this.analyseError.set(this.errorMessage(err));
        this.analysingId.set(null);
      },
    });
  }

  createdFor(placeId: string): CreatedLead | null {
    return this.createdLeads()[placeId] ?? null;
  }

  // Called when the child component has saved the lead.
  onCreated(p: PlaceResult, c: CreatedLead): void {
    this.createdLeads.update((m) => ({ ...m, [p.placeId]: c }));
    // mark it as a lead in the list so it cannot be added twice
    this.results.update((rs) =>
      rs.map((r) =>
        r.placeId === p.placeId
          ? { ...r, duplicate: { type: "lead" as const, name: p.name } }
          : r,
      ),
    );
  }

  // Optional: jump to the lead's own page.
  openLead(c: CreatedLead): void {
    console.log("create lead", c);
    this.router.navigate(
      [c.id ? `marketing/leads/${c.id}` : "marketing/leads"],
      {
        state: { lead: c.lead, isFromLeadDiscovery: true },
      },
    );
  }

  async copyOpeningLine(text: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    } catch {
      /* clipboard unavailable: the text stays selectable on screen */
    }
  }

  scoreFor(placeId: string): LeadAnalysis | null {
    return this.analyses()[placeId]?.analysis ?? null;
  }

  band(a: LeadAnalysis): Band {
    if (a.isCompetitor)
      return { label: "Likely a competitor", cls: "competitor" };
    if (a.score >= 70) return { label: "Strong fit", cls: "strong" };
    if (a.score >= 40) return { label: "Possible fit", cls: "possible" };
    return { label: "Weak fit", cls: "weak" };
  }

  typeLabel(p: PlaceResult): string {
    const t = p.primaryType ?? p.types?.[0];
    if (!t) return "";
    const s = t.replace(/_/g, " ");
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  sizeLabel(s: LeadAnalysis["sizeSignal"]): string {
    return {
      small: "Small business",
      medium: "Mid-sized",
      large: "Large business",
      unknown: "Size unclear",
    }[s];
  }

  jurisdictionLabel(j: LeadAnalysis["jurisdiction"]): string {
    return {
      free_zone: "Free zone",
      mainland: "Mainland",
      unknown: "Jurisdiction unclear",
    }[j];
  }

  private errorMessage(err: unknown): string {
    if (
      err instanceof HttpErrorResponse &&
      typeof err.error?.message === "string"
    ) {
      return err.error.message;
    }
    return "Something went wrong. Check your connection and try again.";
  }
}
