import type { Kind } from "./circulation";

export type Policy = {
  kind: Kind;
  maxBooks: number;
  loanDays: number;
  renewalDays: number;
  maxRenewals: number;
  holdDays: number;
  blockOverdue: boolean;
};

export const policyFields = [
  { key: "maxBooks", label: "Số bản sao tối đa", min: 1, max: 100 },
  { key: "loanDays", label: "Số ngày cho mượn", min: 1, max: 365 },
  { key: "renewalDays", label: "Số ngày mỗi lần gia hạn", min: 1, max: 365 },
  { key: "maxRenewals", label: "Số lượt gia hạn tối đa", min: 0, max: 20 },
  { key: "holdDays", label: "Số ngày giữ lượt đặt", min: 1, max: 90 },
] as const satisfies readonly { key: Exclude<keyof Policy, "kind" | "blockOverdue">; label: string; min: number; max: number }[];
