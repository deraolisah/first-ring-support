// src/components/layout/Footer.jsx
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  PhoneCall, Bot, CalendarCheck, ShieldCheck, ArrowUpRight,
  Mail, MapPin, Phone, CheckCircle2,
  XCircle, Loader2,
} from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5555";

const PRODUCT_LINKS = [
  { label: "AI Receptionist",    to: "/product/ai-receptionist",  },
  // { label: "Call Capture",       to: "/product/call-capture",    icon: PhoneCall },
  // { label: "Appointment Booking",to: "/product/booking",         icon: CalendarCheck },
  { label: "Pricing",            to: "/pricing" },
  { label: "Integrations",       to: "/integrations" },
  { label: "Changelog",          to: "/changelog" },
];

const SOLUTION_LINKS = [
  { label: "For Service Businesses", to: "/solutions/service-businesses" },
  { label: "For Contruction Businesses", to: "/solutions/healthcare" },
  // { label: "For Real Estate",         to: "/solutions/real-estate" },
  // { label: "For Legal Firms",         to: "/solutions/legal" },
  { label: "For Home Services",       to: "/solutions/home-services" },
];

const COMPANY_LINKS = [
  { label: "About Us",    to: "/about" },
  { label: "Customers",   to: "/customers" },
  { label: "Careers",     to: "/careers" },
  { label: "Blog",        to: "/blog" },
  { label: "Contact",     to: "/contact" },
];

const RESOURCE_LINKS = [
  { label: "Help Center",   to: "/help" },
  { label: "API Docs",      to: "/docs" },
  { label: "Security",      to: "/security" },
  { label: "Status",        to: "/status" },
  // { label: "ROI Calculator",to: "/tools/roi-calculator" },
];

const LEGAL_LINKS = [
  { label: "Privacy Policy",   to: "/legal/privacy" },
  { label: "Terms of Service", to: "/legal/terms" },
  { label: "Cookie Policy",    to: "/legal/cookies" },
  { label: "DPA",              to: "/legal/dpa" },
];

const Footer = () => {
  const [apiStatus, setApiStatus] = useState("checking");
  const [year] = useState(() => new Date().getFullYear());

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_URL}/api/v1/health`)
      .then((res) => {
        if (!res.ok) throw new Error("API unavailable");
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        setApiStatus(data.status === "ok" ? "online" : "degraded");
      })
      .catch(() => {
        if (!cancelled) setApiStatus("offline");
      });
    return () => { cancelled = true; };
  }, []);

  const statusMeta = {
    checking: { label: "Checking status…", dot: "bg-soft animate-pulse", Icon: Loader2, spin: true },
    online:   { label: "All systems operational", dot: "bg-emerald-400", Icon: CheckCircle2 },
    degraded: { label: "Degraded performance",   dot: "bg-amber-400",  Icon: CheckCircle2 },
    offline:  { label: "Status unavailable",     dot: "bg-rose-400",   Icon: XCircle },
  }[apiStatus];

  return (
    <footer className="bg-navy text-white border-t border-line">
      {/* ── Divider ───────────────────────────────────────────── */}
      <div className="border-t border-white/10" />

      {/* ── Link grid ─────────────────────────────────────────── */}
      <div className="container py-12">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-8 lg:gap-6">

          {/* Brand column */}
          <div className="col-span-2 md:col-span-3 lg:col-span-1">
            <Link to="/" aria-label="First Ring Support home" className="-mt-2 flex items-center gap-2 font-semibold text-white no-underline">
              <img src="/first-ring-logo.webp" alt="" className="h-fit w-8 rounded-md" />
              <span className="font-display text-sm font-bold tracking-tight">
                First Ring Support
              </span>
            </Link>
            <p className="mt-4 text-xs text-muted leading-relaxed max-w-xs">
              AI-powered support, starting with the first ring. Our receptionist answers every call, captures every opportunity, and keeps your team focused on the work that matters.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2.5 text-[11px] text-soft">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck size={13} />
                <span>SOC 2 Type II • GDPR ready</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin size={13} className="text-yellow" />
                <span className="text-white font-semibold"> Texas, USA</span>
              </span>
            </div>
          </div>

          {/* Product */}
          <FooterCol title="Product" links={PRODUCT_LINKS} />
          {/* Solutions */}
          <FooterCol title="Solutions" links={SOLUTION_LINKS} />
          {/* Company */}
          <FooterCol title="Company" links={COMPANY_LINKS} />
          {/* Resources */}
          <FooterCol title="Resources" links={RESOURCE_LINKS} />
        </div>
      </div>

      {/* ── Divider ───────────────────────────────────────────── */}
      <div className="border-t border-white/10" />

      {/* ── Bottom bar ────────────────────────────────────────── */}
      <div className="container py-6">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">

          {/* Legal links */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-soft">
            {/* <span className="text-muted">© {year} First Ring Support, Inc.</span> */}
            {LEGAL_LINKS.map((l) => (
              <Link key={l.to} to={l.to} className="hover:text-white transition">
                {l.label}
              </Link>
            ))}
          </div>

          {/* Status + social */}
          <div className="flex items-center justify-between gap-4">
            {/* Inline location pill */}
            <span
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[11px] text-white"
              title="Operating across Texas, USA"
            >
              <MapPin size={12} className="text-yellow" />
              <span>Texas, USA</span>
            </span>

            <Link
              to="/status"
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-[11px] text-soft hover:bg-white/10 transition"
              title="System status"
            >
              <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
              <statusMeta.Icon size={12} className={statusMeta.spin ? "animate-spin" : ""} />
              <span>{statusMeta.label}</span>
            </Link>

            <div className="flex items-center gap-1">
              <SocialLink href="https://linkedin.com/company/first-ring-support" label="LinkedIn">
                {/* <Linkedin size={15} /> */}
              </SocialLink>
              <SocialLink href="https://twitter.com/firstring" label="Twitter">
                {/* <Twitter size={15} /> */}
              </SocialLink>
              <SocialLink href="mailto:hello@firstringsupport.ai" label="Email">
                <Mail size={15} />
              </SocialLink>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

// ── Sub-components ────────────────────────────────────────────
const FooterCol = ({ title, links }) => (
  <div>
    <h3 className="text-xs font-bold uppercase tracking-wider text-white mb-4 md:mb-6">
      {title}
    </h3>
    <ul className="space-y-2.5">
      {links.map(({ label, to, icon: Icon }) => (
        <li key={to}>
          <Link
            to={to}
            className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-white transition-colors"
          >
            {Icon && <Icon size={13} className="shrink-0" />}
            {label}
          </Link>
        </li>
      ))}
    </ul>
  </div>
);

const SocialLink = ({ href, label, children }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={label}
    className="p-2 rounded-lg text-soft hover:text-white hover:bg-white/10 transition"
  >
    {children}
  </a>
);

export default Footer;