export const stages = [
  "new",
  "qualified",
  "proposal",
  "negotiation",
  "won",
  "lost",
] as const;
export type Stage = (typeof stages)[number];
export const defaults: Record<Stage, number> = {
  new: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
};
export const title = (label: string) =>
  label.charAt(0).toUpperCase() + label.slice(1);
export const closed = (stage: Stage) => stage === "won" || stage === "lost";

export interface Summary {
  id: string;
  name: string;
}
export interface Deal extends Summary, Attribution {
  organization_id: string;
  organization_name: string;
  main_contact_id: string;
  main_contact_name: string;
  value_cents: number;
  probability: number;
  stage: Stage;
  expected_close_date: string;
  actual_close_date: string | null;
  late: boolean;
  position: number;
}
import type { Attribution } from "./lib/contracts";
