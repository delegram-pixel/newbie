export type HomePromoMode = "event-countdown" | "registration-countdown" | "live" | "past" | "unset";

export type HomePromoData = {
  mode: HomePromoMode;
  targetIso: string | null;
  whenLabel: string | null;
};
