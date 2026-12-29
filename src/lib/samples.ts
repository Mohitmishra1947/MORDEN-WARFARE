export interface SampleRequest {
  id: string;
  channel: "WhatsApp" | "Email" | "Slack / Chat";
  label: string;
  summary: string;
  text: string;
  sampleFollowUpReply: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: "sample-whatsapp-saas",
    channel: "WhatsApp",
    label: "WhatsApp: SaaS Landing + Portal",
    summary: "Informal founder message with a few solid specs mixed with vague 'ASAP' & 'clean' terms.",
    text: `Hey! We need a landing page and a client portal built ASAP for our bookkeeping startup.
Must be built with Next.js and Tailwind so our internal dev can maintain it later.
For v1 we definitely need Google OAuth login, Stripe subscription checkout, and a CSV export button.
Make it look super clean and modern like Stripe, mobile friendly, etc.
Our max budget is $4,500 fixed price. Copy and logo files will be provided by us on Monday.
Let's discuss exact launch date soon, ideally before next month.`,
    sampleFollowUpReply: `Target launch date is May 22, 2026 so we hit our investor demo.
For the design reference, only match Stripe's pricing table layout and typography—no complex animations needed.
Acceptance criteria: deployed to production on Vercel with zero console errors and staging approval from me.`,
  },
  {
    id: "sample-email-ecommerce",
    channel: "Email",
    label: "Email: Custom Boutique Store",
    summary: "Detailed email with clear deliverables and dates, plus some missing operational details.",
    text: `Hi there,

We are launching our specialty coffee roastery online and need a Shopify store with 4 pages: Home page, Shop page, About page, and Contact page.
We need Stripe and Apple Pay checkout plus a recurring subscription option for monthly bean deliveries.
We will supply all product photos, brand guidelines, and copy by June 2, 2026.
Our target launch date is July 10, 2026. Budget is around $3,200 depending on the subscription setup.
Done means the site is live on our domain with staging sign-off from our marketing lead.

Best,
Maya`,
    sampleFollowUpReply: `We confirmed our firm budget cap is $3,500 USD fixed.
Our team handles domain DNS and ongoing product updates after launch; you will handle initial Shopify theme setup and deployment.`,
  },
  {
    id: "sample-chat-vague",
    channel: "Slack / Chat",
    label: "Chat: Ultra-Vague Redesign",
    summary: "High-risk message packed with vague expectations and missing core decisions.",
    text: `hey can u help revamp our website real quick? needs to feel way more premium and intuitive, maybe add some booking stuff and user accounts if possible. nothing crazy, just standard pages etc. budget is flexible for the right fit, let's get something out soon!`,
    sampleFollowUpReply: `We need 3 pages specifically: Home page, Services page, and Booking page with Calendly embed.
Budget is capped at $1,800 USD and deadline is 2026-06-15.
We will provide all copy and photos, and done means deployed to Vercel with mobile and desktop Chrome/Safari tested.`,
  },
];
