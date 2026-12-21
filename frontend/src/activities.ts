import type { Stage } from "./deals";

export type ActivityType = "note" | "call" | "email";
export interface Source {
  resource: "contacts" | "deals";
  id: string;
  name: string;
}
interface BaseEvent {
  id: string;
  occurred_at: string;
  source: Source;
}
export interface Activity extends BaseEvent, Attribution {
  kind: "activity";
  type: ActivityType;
  description: string;
  follow_up_date: string | null;
  completed_at: string | null;
}
export interface StageEvent extends BaseEvent {
  kind: "stage";
  from_stage: Stage;
  to_stage: Stage;
}
export type TimelineEvent = Activity | StageEvent;
import type { Attribution } from "./lib/contracts";
