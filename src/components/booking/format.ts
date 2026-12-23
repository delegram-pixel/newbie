export const bookingDay = (timeZone: string) => new Intl.DateTimeFormat("en-GB", {
  timeZone, weekday: "long", day: "numeric", month: "long", year: "numeric",
});

export const bookingShortDay = (timeZone: string) => new Intl.DateTimeFormat("en-GB", {
  timeZone, weekday: "short", day: "numeric", month: "short",
});

export const bookingDayKey = (timeZone: string) => new Intl.DateTimeFormat("en-CA", {
  timeZone, year: "numeric", month: "2-digit", day: "2-digit",
});

export const bookingHour = (timeZone: string) => new Intl.DateTimeFormat("en-GB", {
  timeZone, hour: "2-digit", hourCycle: "h23",
});

export const bookingTime = (timeZone: string) => new Intl.DateTimeFormat("en-GB", {
  timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export const bookingClock = (timeZone: string) => new Intl.DateTimeFormat("en-GB", {
  timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZoneName: "short",
});
