export function formatWithCommas(total?: number | string): string {
  if (total == null) return ""; // Handle null or undefined gracefully
  const num = typeof total === "string" ? parseFloat(total) : total;
  if (isNaN(num)) return ""; // Handle invalid numbers
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatWithOutPaddingZeros(total?: number | string): string {
  if (total == null) return ""; // Handle null or undefined gracefully
  const num = typeof total === "string" ? parseFloat(total) : total;
  if (isNaN(num)) return ""; // Handle invalid numbers
  return num.toLocaleString("en-US");
}

export const round2 = (val: any): number =>
  parseFloat(Number(val ?? 0).toFixed(2));
