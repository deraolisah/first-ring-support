import { Link, useLocation } from "react-router-dom";
import {
  ArrowRight,
  Check,
  Clock3,
  Headset,
  MapPin,
  MessageSquareText,
  PhoneCall,
  ShieldCheck,
  Wrench,
} from "lucide-react";

const PAGES = {
  "/features": {
    eyebrow: "PRODUCT FEATURES",
    title: "A receptionist you can configure and review.",
    intro:
      "Set the information your AI receptionist can use, prepare a phone path, and test the experience before activation.",
    cards: [
      [MessageSquareText, "Approved business knowledge", "Add services, FAQs, policies, and business details. The receptionist should use approved information and ask or escalate when it does not have an answer."],
      [Headset, "Receptionist configuration", "Set the receptionist name, language, greeting, disclosure, style, and business context."],
      [PhoneCall, "Phone setup choices", "Provision an eligible new number or use a carrier forwarding checklist for an existing business number."],
      [ShieldCheck, "Test before activation", "A successful provider-authorized test call and ready routing are required before activation."],
      [MapPin, "Business context", "Save service areas and operating details so the receptionist has the business context you provide."],
      [Clock3, "Team workspace", "Invite team members and use role-based access for the workspace operations available today."],
    ],
    noteTitle: "Availability depends on setup",
    note: "Phone number eligibility and carrier forwarding behavior can vary. A user-reported forwarding test is not provider verification.",
  },
  "/how-it-works": {
    eyebrow: "HOW IT WORKS",
    title: "Prepare the call flow before you turn it on.",
    intro:
      "The setup process moves from business details to receptionist configuration, phone routing, and a provider-authorized test call.",
    cards: [
      ["01", "Add business details", "Enter the business profile, service area, operating hours, services, and approved answers."],
      ["02", "Configure the receptionist", "Choose its identity, greeting, disclosure, style, and instructions for unknown questions or human handoff."],
      ["03", "Choose a phone setup path", "Search provider-sourced eligible numbers or work through the checklist for forwarding an existing number."],
      ["04", "Sync and test", "Sync the saved receptionist configuration and place an outbound test call through the voice provider."],
      ["05", "Review the result", "The test outcome is saved. Activation remains blocked unless the test succeeds and routing is ready."],
      ["06", "Continue setup", "The onboarding wizard saves progress so a workspace can return to unfinished setup steps."],
    ],
    noteTitle: "No false completion states",
    note: "The app only marks a test call complete after it reads the provider outcome. Number and carrier operations may still be pending or unavailable.",
  },
  "/industries": {
    eyebrow: "INDUSTRIES",
    title: "Starting with home-service businesses.",
    intro:
      "First Ring Support is being built around service enquiries where callers need to explain a problem, share a location, and hear a clear next step.",
    cards: [
      [Wrench, "Plumbing", "Capture the reported issue, service address, preferred callback window, and other details your business requests."],
      [Clock3, "Heating and cooling", "Give callers a consistent first response for equipment issues, operating hours, and service-area questions."],
      [MapPin, "Garage doors", "Collect a caller’s description and location, then follow the handoff instructions configured by the business."],
      [Headset, "Other local services", "Configure business context and approved knowledge for your service team. First release focus remains home services."],
    ],
    noteTitle: "The receptionist is not an emergency service",
    note: "It does not provide emergency dispatch or professional safety advice. Businesses configure their own safe guidance and escalation rules.",
  },
  "/integrations": {
    eyebrow: "INTEGRATIONS",
    title: "Connect the call workflow to your operations.",
    intro:
      "Provider integrations are being added behind the scenes so the app can show clear setup state and recovery guidance when a provider is unavailable.",
    cards: [
      ["Jobber", "Planned primary integration", "Jobber is the planned field-service integration. OAuth connection and supported synchronization workflows are still in development."],
      ["Voice", "Vapi voice provider", "The voice adapter supports receptionist sync and outbound test-call flows. Live account setup and validation are still required."],
      ["Phone numbers", "Twilio number provider", "Eligible US local number search and purchase flows use provider-sourced inventory. Eligibility and charges depend on the provider and account."],
    ],
    noteTitle: "No unsupported sync promises",
    note: "First Ring Support does not replace Jobber or claim that an enquiry is a confirmed job. We will list supported Jobber operations after they are verified.",
  },
};

function PublicProductPage() {
  const { pathname } = useLocation();
  const page = PAGES[pathname] || PAGES["/features"];

  return (
    <main className="pb-16">
      <section className="py-16 md:py-24">
        <p className="text-xs font-extrabold tracking-[0.18em] text-gold">{page.eyebrow}</p>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-tight text-navy sm:text-5xl">
          {page.title}
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-muted">{page.intro}</p>
        <Link
          to="/register"
          className="mt-7 inline-flex items-center gap-2 rounded-lg bg-yellow px-5 py-3 text-sm font-extrabold text-navy no-underline transition hover:brightness-95"
        >
          Explore workspace setup <ArrowRight size={16} />
        </Link>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {page.cards.map(([IconOrNumber, title, description]) => {
          const isIcon = typeof IconOrNumber !== "string";
          const Icon = isIcon ? IconOrNumber : null;
          void Icon;
          return (
            <article key={title} className="rounded-2xl border border-line bg-white p-6">
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-cream text-gold">
                {isIcon ? <Icon size={20} /> : <span className="text-sm font-extrabold text-navy">{IconOrNumber}</span>}
              </div>
              <h2 className="mt-5 font-display text-lg font-extrabold text-navy">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
            </article>
          );
        })}
      </section>

      <section className="mt-8 flex gap-4 rounded-2xl bg-[#f7f9fb] p-6 sm:p-8">
        <Check size={19} className="mt-1 shrink-0 text-gold" />
        <div>
          <h2 className="font-display text-lg font-extrabold text-navy">{page.noteTitle}</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">{page.note}</p>
        </div>
      </section>

      <section className="mt-12 rounded-[2rem] bg-navy px-6 py-10 text-white sm:px-10 md:flex md:items-center md:justify-between md:gap-8">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-yellow">FIRST RING SUPPORT</p>
          <h2 className="mt-3 max-w-xl font-display text-2xl font-extrabold leading-tight sm:text-3xl">
            Start with your business details and build from there.
          </h2>
        </div>
        <Link
          to="/register"
          className="mt-6 inline-flex w-fit shrink-0 items-center gap-2 rounded-lg bg-yellow px-5 py-3 text-sm font-extrabold text-navy no-underline transition hover:brightness-95 md:mt-0"
        >
          Create a workspace <ArrowRight size={16} />
        </Link>
      </section>
    </main>
  );
}

export default PublicProductPage;
