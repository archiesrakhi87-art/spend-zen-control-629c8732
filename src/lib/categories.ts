export const SUBSCRIPTION_CATEGORIES = [
  "Streaming",
  "Music",
  "SaaS",
  "Cloud & Hosting",
  "Utilities",
  "Internet & Phone",
  "News & Media",
  "Gaming",
  "Fitness & Wellness",
  "Productivity",
  "AI Tools",
  "Education",
  "Storage",
  "Security",
  "Insurance",
  "Other",
] as const;

export const BILLING_CYCLES = [
  { value: "monthly", label: "Monthly" },
  { value: "yearly", label: "Yearly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "weekly", label: "Weekly" },
  { value: "custom", label: "Custom" },
] as const;

export const SUBSCRIPTION_STATUSES = [
  { value: "active", label: "Active" },
  { value: "trial", label: "Trial" },
  { value: "paused", label: "Paused" },
  { value: "cancelled", label: "Cancelled" },
] as const;