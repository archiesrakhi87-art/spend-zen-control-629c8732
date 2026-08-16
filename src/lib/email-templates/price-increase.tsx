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

const PriceIncreaseEmail = ({ title, body: message }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{title ?? "A subscription price went up"}</Preview>
    <Body style={body}>
      <Container style={container}>
        <Text style={brand}>SpendZen</Text>
        <Heading style={heading}>{title ?? "A subscription price went up"}</Heading>
        <Section style={{ ...callout, borderLeftColor: EMAIL_COLORS.warning }}>
          <Text style={{ ...paragraph, margin: 0, color: EMAIL_COLORS.primary }}>
            {message ?? "The cost of one of your tracked subscriptions increased."}
          </Text>
        </Section>
        <Text style={paragraph}>
          Open SpendZen to see the change in context and decide whether it's still worth keeping.
        </Text>
        <Hr />
        <Text style={note}>
          You're receiving this because price-increase alerts are switched on for your workspace.
          You can change the threshold in Settings.
        </Text>
      </Container>
    </Body>
  </Html>
);

export const template = {
  component: PriceIncreaseEmail,
  subject: (data: Record<string, any>) => data['title'] ?? "A subscription price went up",
  displayName: "Price increase alert",
  previewData: {
    title: "Spotify went up 20%",
    body: "Spotify increased from $9.99 to $11.99 per month.",
  },
} satisfies TemplateEntry;
