import { Pipe, PipeTransform } from "@angular/core";

@Pipe({ name: "money", standalone: true })
export class MoneyPipe implements PipeTransform {
  transform(
    value: number | string | null | undefined,
    currency?: string,
  ): string {
    if (value === null || value === undefined || value === "") return "";

    const code = currency || "AED";
    const locale = code === "INR" ? "en-IN" : "en-US";
    const formatted = new Intl.NumberFormat(locale, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number(value));

    return `${code}\u00A0${formatted}`;
  }
}
