/** Cancellation steps for widely used subscription services, used by the public cancellation guide. */
export interface CancellationGuide {
  slug: string;
  name: string;
  category: "Streaming" | "Software" | "Productivity" | "Music" | "Cloud";
  steps: string[];
  gotcha: string;
  helpUrl: string;
}

export const CANCELLATION_GUIDES: CancellationGuide[] = [
  {
    slug: "netflix",
    name: "Netflix",
    category: "Streaming",
    steps: [
      "Sign in at netflix.com on a browser (the mobile app hides billing on iOS).",
      "Open Account from the profile menu.",
      "Under Membership & Billing, choose Cancel Membership and confirm.",
    ],
    gotcha:
      "If you signed up through Apple, Google, or a mobile carrier, cancel with that provider instead — Netflix cannot cancel it for you.",
    helpUrl: "https://help.netflix.com/en/node/407",
  },
  {
    slug: "adobe-creative-cloud",
    name: "Adobe Creative Cloud",
    category: "Software",
    steps: [
      "Sign in at account.adobe.com and open Plans.",
      "Select Manage plan, then Cancel your plan.",
      "Work through the retention offers until you see a cancellation confirmation email.",
    ],
    gotcha:
      "Annual plans paid monthly carry an early-termination fee of up to 50% of the remaining term unless you cancel within 14 days of purchase or renewal.",
    helpUrl: "https://helpx.adobe.com/manage-account/using/cancel-subscription.html",
  },
  {
    slug: "spotify",
    name: "Spotify Premium",
    category: "Music",
    steps: [
      "Sign in at spotify.com/account.",
      "Open Manage your plan and scroll to Available plans.",
      "Choose Cancel Premium and confirm.",
    ],
    gotcha:
      "Premium stays active until the end of the paid period, then drops to the free tier — your playlists are kept.",
    helpUrl: "https://support.spotify.com/us/article/cancel-premium/",
  },
  {
    slug: "linkedin-premium",
    name: "LinkedIn Premium",
    category: "Productivity",
    steps: [
      "Open the Me menu on linkedin.com and pick Settings & Privacy.",
      "Go to Subscriptions & payments, then Manage Premium account.",
      "Select Cancel subscription and confirm.",
    ],
    gotcha:
      "Cancelling stops the next charge but does not refund the current month; Premium features run to the period end.",
    helpUrl: "https://www.linkedin.com/help/linkedin/answer/a548681",
  },
  {
    slug: "amazon-prime",
    name: "Amazon Prime",
    category: "Streaming",
    steps: [
      "Open Your Account, then Prime membership.",
      "Choose Manage membership, then End membership.",
      "Confirm — Amazon may offer a partial refund if you have not used benefits.",
    ],
    gotcha:
      "Prime Video channels (e.g. add-on subscriptions) are billed separately and must be cancelled individually under Channels.",
    helpUrl: "https://www.amazon.com/gp/help/customer/display.html?nodeId=G4G4A5G6P4F6P5EK",
  },
  {
    slug: "microsoft-365",
    name: "Microsoft 365",
    category: "Productivity",
    steps: [
      "Sign in at account.microsoft.com/services.",
      "Find the Microsoft 365 subscription and open Manage.",
      "Choose Cancel subscription and confirm.",
    ],
    gotcha:
      "Cancelling within 30 days of a new purchase or renewal usually qualifies for a prorated refund; after that the term runs out.",
    helpUrl: "https://support.microsoft.com/en-us/office/cancel-a-microsoft-365-subscription-7cdaba51-79a7-4e08-96e9-1fcaeb0c8ac7",
  },
  {
    slug: "google-one",
    name: "Google One",
    category: "Cloud",
    steps: [
      "Open one.google.com and sign in.",
      "Choose Settings, then Cancel membership.",
      "Confirm and review the storage downgrade warning.",
    ],
    gotcha:
      "If you are storing more than 15 GB after downgrade, Google stops new uploads and may delete content after two years over quota — export first.",
    helpUrl: "https://support.google.com/googleone/answer/9188739",
  },
  {
    slug: "apple-subscriptions",
    name: "Apple (App Store) subscriptions",
    category: "Software",
    steps: [
      "On iPhone, open Settings and tap your name, then Subscriptions.",
      "Select the subscription you want to stop.",
      "Tap Cancel Subscription and confirm.",
    ],
    gotcha:
      "Anything bought through the App Store can only be cancelled at Apple — cancelling in the app's own website does nothing.",
    helpUrl: "https://support.apple.com/en-us/HT202039",
  },
];

export const CANCELLATION_FAQ = [
  {
    q: "Does cancelling a subscription refund the current month?",
    a: "Usually not. Most services keep access until the end of the period you already paid for and simply stop the next charge. Annual plans and recent renewals are the exception — Adobe, Microsoft, and Amazon all offer refund windows if you act quickly.",
  },
  {
    q: "Why does a charge keep appearing after I cancelled?",
    a: "Almost always because the subscription was purchased through a different store than the one you cancelled in — Apple App Store, Google Play, a mobile carrier, or a reseller. Check your app-store subscriptions list before assuming the charge is a mistake.",
  },
  {
    q: "How do I find subscriptions I forgot about?",
    a: "Search your email for words like 'receipt', 'your invoice', 'renews on', and 'payment confirmation'. Log each one you find with its price and renewal date so the next renewal is never a surprise.",
  },
  {
    q: "Do I need to link my bank account to track subscriptions?",
    a: "No. SpendZen never asks for bank credentials. You add subscriptions manually, or paste a receipt email and let SpendZen read the vendor, amount, and renewal date from it.",
  },
];
