import React from "react";
import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { TemplateEntry } from "./registry";
import { EMAIL_COLORS, body, container, brand, heading, paragraph, note, callout } from "./styles";

interface Props {
  title?: string;
  body?: string;
}

const RenewalReminderEmail = ({ title, body: message }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{title ?? "A subscription renews soon"}</Preview>
    <Body style={body}>
      <Container style={container}>
        <Text style={brand}>SpendZen</Text>
        <Heading style={heading}>{title ?? "A subscription renews soon"}</Heading>
        <Section style={callout}>
          <Text style={{ ...paragraph, margin: 0, color: EMAIL_COLORS.primary }}>
            {message ?? "One of your tracked subscriptions is about to renew."}
          </Text>
        </Section>
        <Text style={paragraph}>
          Review it in SpendZen if you'd rather pause or cancel before you're charged.
        </Text>
        <Hr />
        <Text style={note}>
          You're receiving this because renewal reminders are switched on for your workspace. You
          can change the reminder window in Settings.
        </Text>
      </Container>
    </Body>
  </Html>
);

export const template = {
  component: RenewalReminderEmail,
  subject: (data: Record<string, any>) => data['title'] ?? "A subscription renews soon",
  displayName: "Renewal reminder",
  previewData: {
    title: "Netflix renews in 3 days",
    body: "Netflix renews on 20 Aug 2026 for $15.49.",
  },
} satisfies TemplateEntry;
