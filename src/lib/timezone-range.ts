/**
 * Exact IANA-timezone calendar date & range utilities without external dependencies.
 * Ensures "Today", "Yesterday", "Last 7 days", "Last 30 days", and custom date ranges
 * align strictly to the restaurant's configured timezone (default: Asia/Kolkata).
 */

export type DatePreset = "today" | "yesterday" | "7d" | "30d" | "custom";

export function getDateKeyInTimeZone(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: timeZone || "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  } catch {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "UTC",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(date);
  }
}

function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays, 12, 0, 0));
  return dt.toISOString().slice(0, 10);
}

/**
 * Converts a wall-clock YYYY-MM-DD + time in `timeZone` into an exact UTC Date.
 */
export function zonedWallTimeToUtc(
  dateKey: string,
  timeZone: string,
  endOfDay = false
): Date {
  const [y, m, d] = dateKey.split("-").map(Number);
  const hh = endOfDay ? 23 : 0;
  const mm = endOfDay ? 59 : 0;
  const ss = endOfDay ? 59 : 0;
  const ms = endOfDay ? 999 : 0;

  const utcGuess = Date.UTC(y, m - 1, d, hh, mm, ss, ms);

  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: timeZone || "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });

    const parts = formatter.formatToParts(new Date(utcGuess));
    const get = (type: string) =>
      Number(parts.find((p) => p.type === type)?.value ?? 0);

    const tzHour = get("hour") % 24;
    const tzWallAsUtc = Date.UTC(
      get("year"),
      get("month") - 1,
      get("day"),
      tzHour,
      get("minute"),
      get("second"),
      ms
    );

    const offsetMs = tzWallAsUtc - utcGuess;
    return new Date(utcGuess - offsetMs);
  } catch {
    return new Date(utcGuess);
  }
}

export function resolveTimeZoneRange(params: {
  preset?: string | null;
  from?: string | null;
  to?: string | null;
  timeZone?: string | null;
  now?: Date;
}): {
  preset: DatePreset;
  timeZone: string;
  fromDateKey: string;
  toDateKey: string;
  start: Date;
  end: Date;
} {
  const tz = params.timeZone?.trim() || "Asia/Kolkata";
  const now = params.now ?? new Date();
  const todayKey = getDateKeyInTimeZone(now, tz);

  const rawPreset = params.preset?.trim().toLowerCase();
  const preset: DatePreset =
    rawPreset === "yesterday" ||
    rawPreset === "7d" ||
    rawPreset === "30d" ||
    rawPreset === "custom"
      ? rawPreset
      : "today";

  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  let fromKey = todayKey;
  let toKey = todayKey;

  if (preset === "yesterday") {
    fromKey = addDaysToDateKey(todayKey, -1);
    toKey = fromKey;
  } else if (preset === "7d") {
    fromKey = addDaysToDateKey(todayKey, -6);
    toKey = todayKey;
  } else if (preset === "30d") {
    fromKey = addDaysToDateKey(todayKey, -29);
    toKey = todayKey;
  } else if (preset === "custom") {
    const validFrom = params.from && dateRegex.test(params.from) ? params.from : todayKey;
    const validTo = params.to && dateRegex.test(params.to) ? params.to : validFrom;
    if (validFrom <= validTo) {
      fromKey = validFrom;
      toKey = validTo;
    } else {
      fromKey = validTo;
      toKey = validFrom;
    }
  }

  return {
    preset,
    timeZone: tz,
    fromDateKey: fromKey,
    toDateKey: toKey,
    start: zonedWallTimeToUtc(fromKey, tz, false),
    end: zonedWallTimeToUtc(toKey, tz, true),
  };
}
