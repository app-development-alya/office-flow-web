import { Component, Input } from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { trigger, style, animate, transition } from "@angular/animations";
import { AuthService } from "../auth/auth.service";
import { toUser, User } from "../../../app/model/user";

@Component({
  selector: "app-birthday-wish",
  standalone: true,
  imports: [MatButtonModule],
  templateUrl: "./birthday-wish.component.html",
  styleUrls: ["./birthday-wish.component.scss"],
  animations: [
    trigger("slideDown", [
      transition(":enter", [
        style({ transform: "translateY(-100%)", opacity: 0 }),
        animate(
          "500ms ease-out",
          style({ transform: "translateY(0)", opacity: 1 }),
        ),
      ]),
      transition(":leave", [
        animate(
          "300ms ease-in",
          style({ transform: "translateY(-100%)", opacity: 0 }),
        ),
      ]),
    ]),
  ],
})
export class BirthdayWishComponent {
  employeeName: string = "";

  showBirthday: boolean = false;
  user?: User | null = null;

  colors: string[] = [
    "#007bff",
    "#28a745",
    "#ffc107",
    "#dc3545",
    "#6f42c1",
    "#fd7e14",
    "#20c997",
  ];

  constructor(private authService: AuthService) {
    this.user = this.authService.getUser();
    this.getUserDetail();
  }
  ngOnInit(): void {
    this.showBirthdayCard();
  }

  hideToday() {
    const hiddenKey = this.getStorageKey();
    localStorage.setItem(hiddenKey, "true");
    this.showBirthday = false;
  }

  getUserDetail() {
    this.authService.getUserDetail().subscribe({
      next: (response) => {
        const currentUser = this.authService.getUser();
        if (currentUser && this.user) {
          const user = toUser(response);
          this.user = user;
        }
        this.showBirthdayCard();
      },
    });
  }

  showBirthdayCard() {
    if (!this.user?.birthday) return;

    const today = new Date();
    const birthdayDate = new Date(this.user?.birthday ?? "");
    this.employeeName = this.capitalizeFirstLetter(this.user?.firstName ?? "");

    // Match birthday
    if (
      today.getDate() === birthdayDate.getDate() &&
      today.getMonth() === birthdayDate.getMonth()
    ) {
      const dateKey = new Date().toISOString().split("T")[0];

      const hiddenKey = this.getStorageKey();

      if (!localStorage.getItem(hiddenKey)) {
        this.showBirthday = true;
      }
    }
  }

  private getStorageKey(): string {
    const dateKey = new Date().toISOString().split("T")[0]; // yyyy-mm-dd
    return `hideBirthday-${this.user?.email}-${dateKey}`;
  }

  getInitials(name?: string): string {
    if (!name?.trim()) return "??"; // Fallback if name is empty or missing

    return name
      .trim()
      .split(/\s+/) // Split on any whitespace (handles multiple spaces)
      .filter((part) => part.length > 0) // Remove empty parts
      .map((part) => part[0].toUpperCase())
      .slice(0, 2)
      .join("");
  }

  getBgColor(): string {
    const index =
      Math.abs(this.hashCode(this.user?.id ?? "")) % this.colors.length;
    return this.colors[index];
  }

  getTextColor(): string {
    let bgColor = this.getBgColor();
    const r = parseInt(bgColor.substr(1, 2), 16);
    const g = parseInt(bgColor.substr(3, 2), 16);
    const b = parseInt(bgColor.substr(5, 2), 16);

    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    return brightness > 125 ? "black" : "white";
  }

  hashCode(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return hash;
  }

  capitalizeFirstLetter(text: string): string {
    if (!text) return text; // Return early if the text is empty or null
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
  }
}
