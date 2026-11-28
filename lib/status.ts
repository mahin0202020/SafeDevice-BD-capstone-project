export const STATUS = {
  pending: { label: "Pending", cls: "bg-caution-tint text-caution" },
  under_review: { label: "Under review", cls: "bg-navy-tint text-navy" },
  verified: { label: "Verified", cls: "bg-verified-tint text-verified" },
  rejected: { label: "Rejected", cls: "bg-alert-tint text-alert" },
  recovered: { label: "Recovered", cls: "bg-verified-tint text-verified" },
} as const;
export type ReportStatus = keyof typeof STATUS;
