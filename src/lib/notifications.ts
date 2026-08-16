/** Shared notification constants and types (browser + server safe). */

export const NOTIFICATION_TYPES = {
  renewalReminder: "renewal_reminder",
  priceIncrease: "price_increase",
} as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

export const NOTIFICATION_CHANNELS = {
  email: "email",
  inApp: "in_app",
} as const;

export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[keyof typeof NOTIFICATION_CHANNELS];

export const THRESHOLD_TYPES = {
  renewalDaysBefore: "renewal_days_before",
  priceIncreasePct: "price_increase_pct",
} as const;

export type ThresholdType = (typeof THRESHOLD_TYPES)[keyof typeof THRESHOLD_TYPES];

/** Threshold type that drives each notification type. */
export const THRESHOLD_FOR_TYPE: Record<NotificationType, ThresholdType> = {
  [NOTIFICATION_TYPES.renewalReminder]: THRESHOLD_TYPES.renewalDaysBefore,
  [NOTIFICATION_TYPES.priceIncrease]: THRESHOLD_TYPES.priceIncreasePct,
};

export const DEFAULT_RENEWAL_DAYS_BEFORE = 3;
export const DEFAULT_PRICE_INCREASE_PCT = 10;

/** How far back the sweep looks for price changes. */
export const PRICE_CHANGE_LOOKBACK_DAYS = 7;

/** In-app notification centre. */
export const NOTIFICATION_PAGE_SIZE = 20;
export const NOTIFICATION_POLL_MS = 60_000;

export type NotificationRow = {
  id: string;
  account_id: string;
  user_id: string;
  type: NotificationType;
  title: string;
  body: string;
  subscription_id: string | null;
  event_date: string;
  read_at: string | null;
  created_at: string;
};

export const NOTIFICATION_LABELS: Record<NotificationType, string> = {
  [NOTIFICATION_TYPES.renewalReminder]: "Renewal reminder",
  [NOTIFICATION_TYPES.priceIncrease]: "Price increase",
};
