export const convertTimeToMinutes = (time: string): number => {
  const timeRegex = /(\d+)([hm])/g;
  let totalMinutes = 0;
  let match;

  while ((match = timeRegex.exec(time)) !== null) {
    const value = parseInt(match[1], 10);
    const unit = match[2];

    if (unit === "h") {
      totalMinutes += value * 60;
    } else if (unit === "m") {
      totalMinutes += value;
    }
  }

  return totalMinutes;
};

export const convertMinutesToTime = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return `${hours > 0 ? `${hours} hours` : ""}  ${
    remainingMinutes > 0 ? `${remainingMinutes} minutes` : ""
  }`.trim();
};

export const formatTimeFromString = (time: string): string => {
  if (!time || time.trim() === "") return "0 minutes";

  const minutes = convertTimeToMinutes(time);

  if (minutes === 0) return "0 minutes";

  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;

  const hourStr = hours > 0 ? `${hours} ${hours === 1 ? "hour" : "hours"}` : "";

  const minStr =
    remainingMinutes > 0
      ? `${remainingMinutes} ${remainingMinutes === 1 ? "minute" : "minutes"}`
      : "";

  return [hourStr, minStr].filter(Boolean).join(" ");
};
