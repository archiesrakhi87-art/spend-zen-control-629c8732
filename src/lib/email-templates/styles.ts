/** Shared inline styles for SpendZen email templates (email clients need inline CSS). */
import type { CSSProperties } from "react";

export const EMAIL_COLORS = {
  background: "#ffffff",
  surface: "#f5f7fb",
  primary: "#1f2b57",
  accent: "#2f6bdd",
  warning: "#b4530a",
  muted: "#5b6478",
  border: "#e4e8f1",
} as const;

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export const body: CSSProperties = {
  backgroundColor: EMAIL_COLORS.background,
  fontFamily: FONT,
  margin: 0,
  padding: "24px 0",
};

export const container: CSSProperties = {
  maxWidth: "560px",
  margin: "0 auto",
  padding: "28px 28px 32px",
  border: `1px solid ${EMAIL_COLORS.border}`,
  borderRadius: "12px",
};

export const brand: CSSProperties = {
  fontSize: "13px",
  fontWeight: 700,
  letterSpacing: "0.08em",
  textTransform: "uppercase",
  color: EMAIL_COLORS.accent,
  margin: "0 0 12px",
};

export const heading: CSSProperties = {
  fontSize: "21px",
  lineHeight: "28px",
  fontWeight: 600,
  color: EMAIL_COLORS.primary,
  margin: "0 0 16px",
};

export const paragraph: CSSProperties = {
  fontSize: "15px",
  lineHeight: "23px",
  color: EMAIL_COLORS.muted,
  margin: "0 0 16px",
};

export const callout: CSSProperties = {
  backgroundColor: EMAIL_COLORS.surface,
  borderLeft: `3px solid ${EMAIL_COLORS.accent}`,
  borderRadius: "8px",
  padding: "14px 16px",
  margin: "0 0 18px",
};

export const note: CSSProperties = {
  fontSize: "12px",
  lineHeight: "18px",
  color: EMAIL_COLORS.muted,
  margin: "12px 0 0",
};
