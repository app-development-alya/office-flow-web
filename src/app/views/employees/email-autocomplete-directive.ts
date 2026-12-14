import {
  Directive,
  ElementRef,
  HostListener,
  Input,
  OnDestroy,
  OnInit,
  Renderer2,
} from "@angular/core";
import { NgControl } from "@angular/forms";
import { Subject, takeUntil } from "rxjs";
import { EmailAutocompleteService } from "./email-autocomplete-service";

@Directive({
  selector: "[appEmailAutocomplete]",
  standalone: true,
})
export class EmailAutocompleteDirective implements OnInit, OnDestroy {
  private dropdown: HTMLElement | null = null;
  private destroy$ = new Subject<void>();

  constructor(
    private el: ElementRef<HTMLInputElement>,
    private renderer: Renderer2,
    private emailService: EmailAutocompleteService,
    private control: NgControl,
  ) {}

  ngOnInit() {
    this.createDropdown();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
    this.dropdown?.remove();
  }

  @HostListener("input", ["$event"])
  onInput(event: Event) {
    const input = (event.target as HTMLInputElement).value;
    // Get the last segment after the last comma
    const parts = input.split(",");
    const lastPart = parts[parts.length - 1].trim();

    if (!lastPart) {
      this.hideDropdown();
      return;
    }

    const suggestions = this.emailService.filterEmails(lastPart);
    if (suggestions.length === 0) {
      this.hideDropdown();
      return;
    }

    this.showDropdown(suggestions, parts);
  }

  @HostListener("blur")
  onBlur() {
    // Small delay so click on dropdown item fires first
    setTimeout(() => this.hideDropdown(), 150);
  }

  @HostListener("keydown.escape")
  onEscape() {
    this.hideDropdown();
  }

  private createDropdown() {
    this.dropdown = this.renderer.createElement("div");
    this.renderer.setStyle(this.dropdown, "position", "fixed"); // ← fixed, not absolute
    this.renderer.setStyle(this.dropdown, "z-index", "9999");
    this.renderer.setStyle(this.dropdown, "background", "#fff");
    this.renderer.setStyle(this.dropdown, "border", "1px solid #ccc");
    this.renderer.setStyle(this.dropdown, "border-radius", "4px");
    this.renderer.setStyle(
      this.dropdown,
      "box-shadow",
      "0 2px 8px rgba(0,0,0,0.15)",
    );
    this.renderer.setStyle(this.dropdown, "max-height", "200px");
    this.renderer.setStyle(this.dropdown, "overflow-y", "auto");
    this.renderer.setStyle(this.dropdown, "display", "none");
    this.renderer.setStyle(this.dropdown, "min-width", "200px");
    this.renderer.appendChild(document.body, this.dropdown);
  }

  private showDropdown(suggestions: string[], currentParts: string[]) {
    if (!this.dropdown) return;

    this.dropdown.innerHTML = "";

    suggestions.slice(0, 8).forEach((email) => {
      const item = this.renderer.createElement("div");
      this.renderer.setStyle(item, "padding", "8px 12px");
      this.renderer.setStyle(item, "cursor", "pointer");
      this.renderer.setStyle(item, "font-size", "13px");
      this.renderer.setStyle(item, "color", "#333");
      item.textContent = email;

      this.renderer.listen(item, "mouseenter", () => {
        this.renderer.setStyle(item, "background", "#f5f5f5");
      });
      this.renderer.listen(item, "mouseleave", () => {
        this.renderer.setStyle(item, "background", "#fff");
      });
      this.renderer.listen(item, "mousedown", (e: MouseEvent) => {
        e.preventDefault();
        this.selectEmail(email, currentParts);
      });

      this.renderer.appendChild(this.dropdown, item);
    });

    // Use fixed positioning — works correctly inside MatDialog
    const rect = this.el.nativeElement.getBoundingClientRect();
    const dropdownHeight = Math.min(suggestions.length * 37, 200); // estimate height
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;

    // Place below if there's enough room, otherwise above
    if (spaceBelow >= dropdownHeight || spaceBelow >= spaceAbove) {
      this.renderer.setStyle(this.dropdown, "top", `${rect.bottom + 2}px`);
      this.renderer.removeStyle(this.dropdown, "bottom");
    } else {
      this.renderer.setStyle(
        this.dropdown,
        "top",
        `${rect.top - dropdownHeight - 2}px`,
      );
      this.renderer.removeStyle(this.dropdown, "bottom");
    }

    this.renderer.setStyle(this.dropdown, "left", `${rect.left}px`);
    this.renderer.setStyle(this.dropdown, "width", `${rect.width}px`);
    this.renderer.setStyle(this.dropdown, "display", "block");
  }

  private hideDropdown() {
    if (this.dropdown) {
      this.renderer.setStyle(this.dropdown, "display", "none");
    }
  }

  private selectEmail(email: string, currentParts: string[]) {
    // Replace the last partial entry with the selected email
    const prevParts = currentParts.slice(0, -1);
    const newValue =
      prevParts.length > 0 ? prevParts.join(", ") + ", " + email : email;

    this.control.control?.setValue(newValue);
    this.el.nativeElement.value = newValue;
    this.hideDropdown();
    this.el.nativeElement.focus();
  }
}
