import type { DemoTimelineStep } from "./use-demo-timeline";

export type WorkflowStageId = "scan" | "order" | "prepare" | "bill" | "settle";

export interface WorkflowStage extends DemoTimelineStep {
  id: WorkflowStageId;
  label: string;
  title: string;
  summary: string;
  caption: string;
}

export const WORKFLOW_STAGES = [
  {
    id: "scan",
    start: 0,
    duration: 2400,
    label: "Scan",
    title: "The guest scans the QR at Table 4.",
    summary:
      "The menu opens in the phone browser, already tied to the table. No app, no login, and the guest can switch language before ordering.",
    caption: "Table 4 opens its live menu.",
  },
  {
    id: "order",
    start: 2400,
    duration: 2400,
    label: "Order",
    title: "Round 1 goes to the kitchen.",
    summary:
      "Paneer Tikka Masala (Half) and two Butter Naan are added to Table 4. The kitchen gets a clean KOT; the guest gets a clear total.",
    caption: "Round 1 is sent to the live kitchen queue.",
  },
  {
    id: "prepare",
    start: 4800,
    duration: 2400,
    label: "Kitchen",
    title: "The kitchen works the ticket.",
    summary:
      "KOT #104 moves from New to Preparing. Each status change shows up on the guest's phone without a call to the counter.",
    caption: "KOT #104 is being prepared.",
  },
  {
    id: "bill",
    start: 7200,
    duration: 2400,
    label: "Bill",
    title: "Round 2 joins the same table.",
    summary:
      "Dal Makhani is added without re-entering a name or phone. The running bill becomes ₹460 and the counter sees both rounds together.",
    caption: "Round 2 joins the same running bill.",
  },
  {
    id: "settle",
    start: 9600,
    duration: 2400,
    label: "Settle",
    title: "UPI clears. Table 4 resets.",
    summary:
      "The guest pays the merchant UPI directly. The counter verifies the payment, prints or shares the receipt, and closes the table.",
    caption: "Payment verified. Table 4 is closed.",
  },
] as const satisfies readonly WorkflowStage[];

export const WORKFLOW_TOTAL_MS =
  WORKFLOW_STAGES[WORKFLOW_STAGES.length - 1].start +
  WORKFLOW_STAGES[WORKFLOW_STAGES.length - 1].duration;
