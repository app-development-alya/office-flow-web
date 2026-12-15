import { CommonModule } from "@angular/common";
import { HttpClient } from "@angular/common/http";
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  inject,
} from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";
import { MatProgressBarModule } from "@angular/material/progress-bar";
import { MarkdownPipe } from "../markdown.pipe";

/**
 * Shows a help document from src/assets/help/<route data.doc>.md.
 * Checklist boxes can be ticked; ticks are kept in this browser only.
 */
@Component({
  selector: "app-help-page",
  standalone: true,
  imports: [CommonModule, MatButtonModule, MatProgressBarModule, MarkdownPipe],
  templateUrl: "./help-page.component.html",
  styleUrl: "./help-page.component.scss",
})
export class HelpPageComponent implements OnInit {
  @ViewChild("body") body?: ElementRef<HTMLElement>;

  private http = inject(HttpClient);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  doc = "";
  content: string | null = null;
  isLoading = true;
  error: string | null = null;
  ticked = 0;
  boxes = 0;

  private get storageKey() {
    return `help-ticks:${this.doc}`;
  }

  ngOnInit(): void {
    this.doc = this.route.snapshot.data["doc"];
    this.http
      .get(`assets/help/${this.doc}.md`, { responseType: "text" })
      .subscribe({
        next: (text) => {
          this.content = text;
          this.isLoading = false;
          this.cdr.detectChanges();
          this.enableCheckboxes();
        },
        error: () => {
          this.isLoading = false;
          this.error = "This page could not be loaded. Please try again.";
        },
      });
  }

  /** marked renders task lists as disabled boxes; make them tickable */
  private enableCheckboxes() {
    const inputs = this.checkboxes();
    const saved = this.readTicks();
    inputs.forEach((input, i) => {
      input.disabled = false;
      input.checked = saved.includes(i);
      input.addEventListener("change", () => this.saveTicks());
    });
    this.boxes = inputs.length;
    this.ticked = saved.filter((i) => i < inputs.length).length;
  }

  clearTicks() {
    this.checkboxes().forEach((input) => (input.checked = false));
    this.saveTicks();
  }

  private checkboxes(): HTMLInputElement[] {
    return Array.from(
      this.body?.nativeElement.querySelectorAll<HTMLInputElement>(
        'input[type="checkbox"]',
      ) ?? [],
    );
  }

  private readTicks(): number[] {
    try {
      const value = JSON.parse(localStorage.getItem(this.storageKey) ?? "[]");
      return Array.isArray(value) ? value.filter(Number.isInteger) : [];
    } catch {
      return [];
    }
  }

  private saveTicks() {
    const ticks = this.checkboxes()
      .map((input, i) => (input.checked ? i : -1))
      .filter((i) => i >= 0);
    localStorage.setItem(this.storageKey, JSON.stringify(ticks));
    this.ticked = ticks.length;
    this.cdr.detectChanges();
  }
}
