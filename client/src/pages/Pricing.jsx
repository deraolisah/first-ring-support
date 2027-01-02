import { Link } from "react-router-dom";
import {
  ArrowRight,
  Check,
  CircleDollarSign,
  Headset,
  PhoneCall,
  Wrench,
} from "lucide-react";

const pricingFactors = [
  {
    icon: PhoneCall,
    title: "Phone setup",
    description:
      "Number availability, carrier forwarding, and provider charges can vary by setup.",
  },
  {
    icon: Headset,
    title: "Call usage",
    description:
      "Voice and AI usage need to be measured and explained clearly in each plan.",
  },
  {
    icon: Wrench,
    title: "Business needs",
    description:
      "The right plan should match the receptionist and workflow your business uses.",
  },
];

const includedItems = [
  "Configure a business-specific AI receptionist",
  "Add approved services, FAQs, policies, and operating details",
  "Choose a phone setup path and review its status",
  "Place a provider-authorized test call before activation",
];

function Pricing() {
  return (
    <main className="pb-16">
      <section className="grid gap-10 py-16 md:grid-cols-[1fr_0.9fr] md:items-center md:py-24">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-gold">PRICING</p>
          <h1 className="mt-4 max-w-2xl font-display text-4xl font-extrabold leading-tight tracking-tight text-navy sm:text-5xl">
            Clear plans start with honest numbers.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-muted">
            We are measuring voice and phone-provider costs before publishing
            plan prices. That way, businesses can see what is included and how
            usage affects the bill.
          </p>
          <Link
            to="/register"
            className="mt-7 inline-flex items-center gap-2 rounded-lg bg-yellow px-5 py-3 text-sm font-extrabold text-navy no-underline transition hover:brightness-95"
          >
            Explore setup <ArrowRight size={16} />
          </Link>
        </div>

        <aside className="rounded-[2rem] border border-line bg-[#f7f9fb] p-6 sm:p-8">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-cream text-gold">
            <CircleDollarSign size={23} />
          </div>
          <p className="mt-5 text-xs font-extrabold uppercase tracking-widest text-muted">
            Current status
          </p>
          <h2 className="mt-2 font-display text-2xl font-extrabold text-navy">
            Plan prices are not published yet.
          </h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            Phone availability and provider charges can change by number and
            usage. We will show provider-sourced costs and plan details when
            they are ready.
          </p>
        </aside>
      </section>

      <section className="grid gap-10 border-y border-line py-14 md:grid-cols-[0.8fr_1.2fr] md:py-16">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-gold">WHAT SETUP COVERS</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight text-navy">
            Get the call flow ready before activation.
          </h2>
          <p className="mt-4 text-sm leading-6 text-muted">
            Your workspace setup helps you configure the receptionist and
            prepare a phone path. Provider approval and number eligibility may
            still affect what is available.
          </p>
        </div>
        <ul className="grid content-start gap-3 sm:grid-cols-2">
          {includedItems.map((item) => (
            <li key={item} className="flex gap-3 rounded-2xl border border-line p-4 text-sm font-semibold leading-6 text-navy">
              <Check size={17} className="mt-1 shrink-0 text-gold" />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section className="py-16 md:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-extrabold tracking-[0.18em] text-gold">HOW WE’RE APPROACHING PRICING</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold text-navy sm:text-4xl">
            No surprise provider costs.
          </h2>
          <p className="mt-4 text-sm leading-6 text-muted">
            Pricing will be based on measured provider economics and clearly
            described usage. We will not present estimates as final plan prices.
          </p>
        </div>
        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {pricingFactors.map(({ icon: Icon, title, description }) => {
            void Icon;
            return (
              <article key={title} className="rounded-2xl border border-line p-6">
                <Icon size={21} className="text-gold" />
                <h3 className="mt-4 font-display text-base font-extrabold text-navy">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="rounded-[2rem] bg-navy px-6 py-10 text-white sm:px-10 md:flex md:items-center md:justify-between md:gap-8">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-yellow">READY TO LOOK AROUND?</p>
          <h2 className="mt-3 max-w-xl font-display text-2xl font-extrabold leading-tight sm:text-3xl">
            Explore the workspace setup while plan details are being finalized.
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

export default Pricing;
