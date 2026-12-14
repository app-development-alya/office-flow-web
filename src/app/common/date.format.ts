import { Injectable } from "@angular/core";
import { NativeDateAdapter } from "@angular/material/core";

@Injectable({
  providedIn: "root",
})
export class CustomDateAdapter extends NativeDateAdapter {
  override parse(value: any): Date | null {
    if (typeof value === "string" && value.indexOf("/") > -1) {
      const str = value.split("/");
      const day = +str[0];
      const month = +str[1] - 1;
      const year = +str[2];
      return new Date(year, month, day);
    }
    return super.parse(value);
  }

  override format(date: Date, displayFormat: Object): string {
    const day = date.getDate();
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    return `${this._to2digit(day)}/${this._to2digit(month)}/${year}`;
  }

  private _to2digit(n: number) {
    return ("00" + n).slice(-2);
  }
}

export function getEndOfWeek(
  date: Date = new Date(),
  endOfWeekDay: number = 6,
): Date {
  // Ensure endOfWeekDay is within 0 (Sunday) to 6 (Saturday)
  if (endOfWeekDay < 0 || endOfWeekDay > 6) {
    throw new Error("endOfWeekDay must be between 0 (Sunday) and 6 (Saturday)");
  }

  // Clone the provided date or use the current date
  const currentDate = new Date(date);

  // Calculate how many days until the end of the week day
  const daysUntilEndOfWeek = endOfWeekDay - currentDate.getDay();

  // Set the date to the end of the week
  currentDate.setDate(currentDate.getDate() + daysUntilEndOfWeek);

  // Reset time to end of day
  currentDate.setHours(23, 59, 59, 999);

  return currentDate;
}

export function timeAgo(date: string | Date): string {
  const now = new Date();
  const diff = Math.floor((now.getTime() - new Date(date).getTime()) / 1000); // in seconds

  const intervals: { [key: string]: number } = {
    year: 365 * 24 * 60 * 60,
    month: 30 * 24 * 60 * 60,
    week: 7 * 24 * 60 * 60,
    day: 24 * 60 * 60,
    hour: 60 * 60,
    minute: 60,
    second: 1,
  };

  for (const [unit, seconds] of Object.entries(intervals)) {
    const amount = Math.floor(diff / seconds);
    if (amount >= 1) {
      return amount === 1 ? `1 ${unit} ago` : `${amount} ${unit}s ago`;
    }
  }

  return "just now";
}

/**
 * Converts a Date or date string to MySQL-compatible date format (YYYY-MM-DD).
 * Ensures correct zero-padding and works with different time zones.
 */
export function formatDate(date: Date | string): string {
  if (!date) return "";

  const d = typeof date === "string" ? new Date(date) : date;

  // Normalize to local time (or UTC if needed)
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, "0");
  const day = d.getDate().toString().padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function formatDateToDMY(date: Date | string): string {
  if (!date) return "";

  const d = typeof date === "string" ? new Date(date) : date;

  // Normalize to local time (or UTC if needed)
  const year = d.getFullYear();
  const month = (d.getMonth() + 1).toString().padStart(2, "0");
  const day = d.getDate().toString().padStart(2, "0");

  return `${day}-${month}-${year}`;
}
