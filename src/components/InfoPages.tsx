import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Banknote,
  Bike,
  Car,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Smartphone,
  Truck,
} from 'lucide-react';
import { getApiBaseUrl, setApiBaseUrl } from '../services/api';

const JOURNEY_STEPS = [
  {
    id: 'estimate',
    step: '01',
    title: 'Pin A & B on the live map',
    summary:
      'Search any address or tap directly on the map. Book Easy draws the real road route and fetches live server-side distance and vehicle fares before you confirm.',
    highlight: 'Road-snapped routing · Live km calculation',
  },
  {
    id: 'dispatch',
    step: '02',
    title: 'Instant driver matching',
    summary:
      'Available drivers see your pickup, drop-off, and fare on their Driver Hub feed and accept the trip with single-click concurrency safety.',
    highlight: 'Real-time dispatch · Zero duplicate accepts',
  },
  {
    id: 'otp',
    step: '03',
    title: '4-digit OTP start check',
    summary:
      'Once accepted, a unique 4-digit start code appears on your trip screen. The driver must verify your OTP before the trip can begin.',
    highlight: 'Verified boarding · Cancellation locked mid-trip',
  },
  {
    id: 'settle',
    step: '04',
    title: 'Pay & rate your ride',
    summary:
      'When your trip finishes, settle via UPI, Cash, or Card to generate a transaction receipt and leave a 1 to 5 star driver review.',
    highlight: 'UPI, Cash & Card · Instant receipt & rating',
  },
] as const;

const FLEET_SHOWCASE = [
  {
    id: 'BIKE',
    name: 'Bike',
    tagline: 'Beat peak traffic on solo runs',
    capacity: '1 rider',
    idealFor: 'Quick errands & metro hops (1–8 km)',
    icon: Bike,
  },
  {
    id: 'AUTO',
    name: 'Auto',
    tagline: 'Breezy open-air neighbourhood rides',
    capacity: 'Up to 3 riders',
    idealFor: 'Market trips & daily commutes (2–15 km)',
    icon: Truck,
  },
  {
    id: 'CAB',
    name: 'Cab',
    tagline: 'Air-conditioned sedan comfort',
    capacity: 'Up to 4 riders',
    idealFor: 'Long routes, luggage & highway drives',
    icon: Car,
  },
] as const;

const PAYMENT_PREVIEWS = [
  {
    id: 'UPI',
    label: 'UPI',
    icon: Smartphone,
    detail: 'Pay using GPay, PhonePe, Paytm, or your personal UPI ID and save a digital transaction ID.',
  },
  {
    id: 'CASH',
    label: 'Cash',
    icon: Banknote,
    detail: 'Hand the exact trip fare directly to your driver and confirm settlement in one tap.',
  },
  {
    id: 'CARD',
    label: 'Card',
    icon: CreditCard,
    detail: 'Settle securely with debit or credit card details right from your completed trip panel.',
  },
] as const;

export function AboutPage({ onBookNow }: { onBookNow: () => void }) {
  const [activeStepId, setActiveStepId] = useState<(typeof JOURNEY_STEPS)[number]['id']>('estimate');
  const [activeFleetId, setActiveFleetId] = useState<(typeof FLEET_SHOWCASE)[number]['id']>('CAB');
  const [activePayId, setActivePayId] = useState<(typeof PAYMENT_PREVIEWS)[number]['id']>('UPI');

  const activeStep =
    JOURNEY_STEPS.find((s) => s.id === activeStepId) || JOURNEY_STEPS[0];
  const activeFleet =
    FLEET_SHOWCASE.find((f) => f.id === activeFleetId) || FLEET_SHOWCASE[2];
  const activePay =
    PAYMENT_PREVIEWS.find((p) => p.id === activePayId) || PAYMENT_PREVIEWS[0];
  const ActiveFleetIcon = activeFleet.icon;

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl text-balance">
            Built for clear fares, verified pickups, and effortless city rides.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400 sm:text-base">
            Every Book Easy trip connects riders and drivers through live route calculation,
            4-digit OTP boarding verification, and transparent post-ride receipts.
          </p>
        </div>
        <button
          type="button"
          onClick={onBookNow}
          className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 transition-colors whitespace-nowrap shrink-0"
        >
          <span>Book a ride</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>

      {/* Asymmetric Bento Grid */}
      <div className="grid gap-4 md:grid-cols-12">
        {/* Box 1 (Wide 7-col): Interactive 4-Step Ride Lifecycle */}
        <div className="md:col-span-7 flex flex-col justify-between rounded-xl border border-white/10 bg-[#141418] p-6">
          <div>
            <p className="text-xs font-medium text-zinc-400">How every trip works</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-white">
              From map pin to receipt in four stages
            </h2>

            <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {JOURNEY_STEPS.map((item) => {
                const selected = item.id === activeStep.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveStepId(item.id)}
                    className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      selected
                        ? 'border-white bg-white text-zinc-950'
                        : 'border-white/10 bg-[#0B0B0D] text-zinc-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <span
                      className={`block font-mono text-[11px] tabular-nums ${
                        selected ? 'text-zinc-600' : 'text-zinc-500'
                      }`}
                    >
                      {item.step}
                    </span>
                    <span className="mt-0.5 block truncate text-xs font-semibold">
                      {item.id === 'estimate'
                        ? 'Estimate'
                        : item.id === 'dispatch'
                          ? 'Dispatch'
                          : item.id === 'otp'
                            ? 'OTP Start'
                            : 'Pay & Rate'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 border-t border-white/10 pt-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-sky-400">
              <span className="font-mono font-semibold tabular-nums">Stage {activeStep.step}</span>
              <span aria-hidden="true">·</span>
              <span>{activeStep.highlight}</span>
            </div>
            <h3 className="mt-2 text-lg font-semibold text-white">{activeStep.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-300">{activeStep.summary}</p>
          </div>
        </div>

        {/* Box 2 (Side 5-col): Interactive Fleet Explorer */}
        <div className="md:col-span-5 flex flex-col justify-between rounded-xl border border-white/10 bg-[#141418] p-6">
          <div>
            <p className="text-xs font-medium text-zinc-400">Choose your ride</p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight text-white">
              Three vehicles, one booking flow
            </h2>

            <div className="mt-5 flex gap-2">
              {FLEET_SHOWCASE.map((vehicle) => {
                const Icon = vehicle.icon;
                const selected = vehicle.id === activeFleet.id;
                return (
                  <button
                    key={vehicle.id}
                    type="button"
                    onClick={() => setActiveFleetId(vehicle.id)}
                    className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'border-white bg-white text-zinc-950'
                        : 'border-white/10 bg-[#0B0B0D] text-zinc-300 hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{vehicle.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 border-t border-white/10 pt-5">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-[#0B0B0D] text-white">
                <ActiveFleetIcon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-base font-semibold text-white">{activeFleet.name}</p>
                <p className="text-xs text-zinc-400">{activeFleet.tagline}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-300">
              <span>{activeFleet.capacity}</span>
              <span aria-hidden="true">·</span>
              <span className="text-zinc-400">{activeFleet.idealFor}</span>
            </div>
          </div>
        </div>

        {/* Box 3 (4-col): OTP Safety */}
        <div className="md:col-span-4 rounded-xl border border-white/10 bg-[#141418] p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-400">01. Trip verification</span>
            <ShieldCheck className="h-4 w-4 text-sky-400" />
          </div>
          <h3 className="mt-2 text-lg font-semibold text-white">4-digit OTP handshake</h3>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Drivers cannot start your trip until they enter the exact 4-digit start OTP shown only on your rider screen.
          </p>
          <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
            <span className="text-xs text-zinc-400">Example start code</span>
            <span className="font-mono text-base font-bold tracking-[0.3em] text-white tabular-nums">
              4829
            </span>
          </div>
        </div>

        {/* Box 4 (4-col): Rider & Driver Sync */}
        <div className="md:col-span-4 rounded-xl border border-white/10 bg-[#141418] p-6">
          <span className="text-xs font-medium text-zinc-400">02. Dual-sided platform</span>
          <h3 className="mt-2 text-lg font-semibold text-white">Live Rider &amp; Driver Hub</h3>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Riders track requests, pickups, and payments live while drivers toggle online availability, view ratings, and manage earnings.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4 text-xs text-zinc-300">
            <span>Separate tab sessions</span>
            <span aria-hidden="true">·</span>
            <span className="text-zinc-400">Backed by MySQL</span>
          </div>
        </div>

        {/* Box 5 (4-col): Interactive Payment Mode Preview */}
        <div className="md:col-span-4 rounded-xl border border-white/10 bg-[#141418] p-6">
          <span className="text-xs font-medium text-zinc-400">03. Flexible checkout</span>
          <h3 className="mt-2 text-lg font-semibold text-white">Pay your way</h3>
          <div className="mt-3 flex gap-1.5">
            {PAYMENT_PREVIEWS.map((method) => {
              const Icon = method.icon;
              const selected = method.id === activePay.id;
              return (
                <button
                  key={method.id}
                  type="button"
                  onClick={() => setActivePayId(method.id)}
                  className={`flex flex-1 items-center justify-center gap-1 rounded-md border py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'border-sky-400 bg-sky-500/15 text-sky-300'
                      : 'border-white/10 bg-[#0B0B0D] text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{method.label}</span>
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-zinc-400">{activePay.detail}</p>
        </div>
      </div>
    </section>
  );
}

type HelpCategory = 'ALL' | 'BOOKING' | 'SAFETY' | 'PAYMENTS' | 'DRIVER';

interface HelpItem {
  id: string;
  category: Exclude<HelpCategory, 'ALL'>;
  categoryLabel: string;
  featured?: boolean;
  q: string;
  a: string;
}

const HELP_ITEMS: HelpItem[] = [
  {
    id: 'fare',
    category: 'BOOKING',
    categoryLabel: 'Booking & Fares',
    featured: true,
    q: 'How is my ride fare calculated?',
    a: 'When you pick Pickup (A) and Drop-off (B) by search, GPS, or clicking the map, the server computes real distance in kilometres and returns live fares for Bike, Auto, and Cab with any active demand multiplier.',
  },
  {
    id: 'otp',
    category: 'SAFETY',
    categoryLabel: 'Safety & OTP',
    q: 'When do I share the 4-digit OTP?',
    a: 'As soon as a driver accepts your trip, your 4-digit OTP appears on your live trip card. Share it only when boarding so the driver can start the ride.',
  },
  {
    id: 'cancel',
    category: 'SAFETY',
    categoryLabel: 'Safety & OTP',
    q: 'When can I cancel a ride?',
    a: 'You can cancel while a ride is Requested or Accepted. Once the OTP is verified and status turns Ongoing, cancellation is disabled for safety.',
  },
  {
    id: 'pay',
    category: 'PAYMENTS',
    categoryLabel: 'Payments',
    q: 'How do UPI, Cash, and Card payments work?',
    a: 'After a ride is Completed, pick UPI (GPay, PhonePe, Paytm, or UPI ID), Cash hand-off confirmation, or Card details to record your payment and generate a transaction receipt.',
  },
  {
    id: 'review',
    category: 'DRIVER',
    categoryLabel: 'Driver Hub',
    q: 'Where do rider ratings and reviews show up?',
    a: 'After submitting a 1 to 5 star rating and comment, your review saves to the trip and appears automatically on the driver’s Driver Hub under Rider reviews and average rating.',
  },
  {
    id: 'history',
    category: 'BOOKING',
    categoryLabel: 'Booking & Fares',
    q: 'How do I remove old rides or delete my account?',
    a: 'Completed or cancelled trips include a Delete button inside My rides and Driver Hub Trip history. You can also permanently delete your entire account from the Profile page.',
  },
];

const HELP_CATEGORIES: { key: HelpCategory; label: string }[] = [
  { key: 'ALL', label: 'All topics' },
  { key: 'BOOKING', label: 'Booking & Fares' },
  { key: 'SAFETY', label: 'Safety & OTP' },
  { key: 'PAYMENTS', label: 'Payments' },
  { key: 'DRIVER', label: 'Driver Hub' },
];

export function HelpPage() {
  const [serverUrl, setServerUrl] = useState(getApiBaseUrl());
  const [saved, setSaved] = useState(false);
  const [category, setCategory] = useState<HelpCategory>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [openIds, setOpenIds] = useState<Record<string, boolean>>({
    fare: true,
  });

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleFaqs = HELP_ITEMS.filter((item) => {
    const matchesCategory = category === 'ALL' || item.category === category;
    const matchesSearch =
      !normalizedQuery ||
      item.q.toLowerCase().includes(normalizedQuery) ||
      item.a.toLowerCase().includes(normalizedQuery) ||
      item.categoryLabel.toLowerCase().includes(normalizedQuery);
    return matchesCategory && matchesSearch;
  });

  const toggleBox = (id: string) => {
    setOpenIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSaveServer = (e: FormEvent) => {
    e.preventDefault();
    setApiBaseUrl(serverUrl);
    setServerUrl(getApiBaseUrl());
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Help &amp; FAQ
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            Filter topics, click any question to view the answer, or configure your backend API address.
          </p>
        </div>

        {/* Search input */}
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search help topics..."
            className="w-full rounded-lg border border-white/15 bg-[#141418] py-2 pl-9 pr-3 text-xs text-white placeholder:text-zinc-500 focus:border-white/40 focus:outline-none"
          />
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="mb-6 flex flex-wrap items-center gap-1.5">
        {HELP_CATEGORIES.map((tab) => {
          const active = category === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setCategory(tab.key)}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-white bg-white text-zinc-950'
                  : 'border-white/10 bg-[#141418] text-zinc-400 hover:border-white/25 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* One-by-one Interactive FAQ List */}
      {visibleFaqs.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-[#141418] p-8 text-center text-sm text-zinc-400">
          No help topics matched &ldquo;{searchQuery}&rdquo;. Try clearing your search or selecting All topics.
        </div>
      ) : (
        <div className="divide-y divide-white/10 rounded-xl border border-white/10 bg-[#141418]">
          {visibleFaqs.map((item, idx) => {
            const isOpen = Boolean(openIds[item.id]);
            const num = String(idx + 1).padStart(2, '0');
            return (
              <div key={item.id}>
                <button
                  type="button"
                  onClick={() => toggleBox(item.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-white/[0.02] transition-colors sm:px-6"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-zinc-400">
                      <span className="font-mono tabular-nums text-zinc-500">{num}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-sky-400">{item.categoryLabel}</span>
                    </div>
                    <h2 className="mt-1 text-base font-semibold text-white">{item.q}</h2>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform duration-200 ${
                      isOpen ? 'rotate-180 text-white' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-5 pt-0.5 text-sm leading-relaxed text-zinc-300 sm:px-6">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Backend API Base URL Bento Box */}
      <form
        onSubmit={handleSaveServer}
        className="mt-6 rounded-xl border border-white/10 bg-[#141418] p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-xl">
            <p className="text-xs font-medium text-zinc-400">Developer settings</p>
            <h2 className="mt-1 text-base font-semibold text-white">Backend API connection</h2>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Defaults to <span className="font-mono text-zinc-300">http://localhost:8080/api</span>.
              If running Spring Boot behind a tunnel (ngrok / cloudflared), paste its{' '}
              <span className="font-mono text-zinc-300">/api</span> URL here.
            </p>
          </div>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>Backend URL saved</span>
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <input
            type="url"
            value={serverUrl}
            onChange={(e) => setServerUrl(e.target.value)}
            placeholder="http://localhost:8080/api"
            className="flex-1 rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2 font-mono text-xs text-white focus:border-white/50 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg bg-white px-4 py-2 text-xs font-semibold text-zinc-950 hover:bg-zinc-200 whitespace-nowrap shrink-0"
          >
            Save URL
          </button>
        </div>
      </form>
    </section>
  );
}
export function ContactPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSent(true);
    setName('');
    setEmail('');
    setMessage('');
  };

  return (
    <section className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-white">Contact us</h1>
      <p className="mt-2 text-sm text-zinc-400">
        Need support with a trip, receipt, or driver onboarding? Reach out below.
      </p>

      <div className="mt-8 grid gap-8 md:grid-cols-12">
        <div className="space-y-4 md:col-span-5">
          <div className="flex items-start gap-3">
            <Phone className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
            <div>
              <p className="text-xs text-zinc-400">24/7 Trip Support</p>
              <p className="text-sm font-medium text-white tabular-nums">+91 1800 102 4400</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
            <div>
              <p className="text-xs text-zinc-400">Email</p>
              <p className="text-sm font-medium text-white">support@bookeasy.app</p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-400" />
            <div>
              <p className="text-xs text-zinc-400">Operations Desk</p>
              <p className="text-sm font-medium text-white">Connaught Place, New Delhi</p>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-white/10 bg-[#141418] p-6 md:col-span-7"
        >
          {sent && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
              <span>Message recorded. Our support desk will follow up by email.</span>
            </div>
          )}

          <div>
            <label htmlFor="contact-name" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Your name
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Aarav Sharma"
              className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="contact-email" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Email
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="contact-msg" className="mb-1.5 block text-xs font-medium text-zinc-300">
              Message
            </label>
            <textarea
              id="contact-msg"
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your question or ride ID"
              className="w-full rounded-lg border border-white/15 bg-[#0B0B0D] px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:border-white/50 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-zinc-200 transition-colors"
          >
            Send message
          </button>
        </form>
      </div>
    </section>
  );
}