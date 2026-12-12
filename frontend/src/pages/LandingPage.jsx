import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  FileText,
  Layers,
  Menu,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const PREVIEW_SAMPLES = [
  {
    label: 'E-commerce Request',
    text: 'We need a modern and fast e-commerce website with Stripe checkout, product filtering, and delivery within 6 weeks.',
    confirmed: [
      'Target platform: website',
      'Payment integration: Stripe',
      'Catalog search & filtering',
      'Timeline: within 6 weeks',
    ],
    unclear: [
      '"modern" — No visual style or brand references specified',
      '"fast" — No measurable load-time or concurrency target',
    ],
    missing: ['Shipping & courier rules', 'Refund & cancellation policy'],
  },
  {
    label: 'SaaS / Offline Conflict',
    text: 'Build a user-friendly SaaS app that works 100% offline with zero internet, while sending real-time cloud push notifications.',
    confirmed: ['Target platform: SaaS app', 'Push notifications requested'],
    unclear: ['"user-friendly" — Target personas and accessibility not defined'],
    missing: ['Authentication & user roles', 'Target launch timeline & budget'],
    conflict:
      'Offline-only operation vs. real-time cloud push notifications — requires an offline-first sync strategy.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const [sampleIdx, setSampleIdx] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const activeSample = PREVIEW_SAMPLES[sampleIdx];

  return (
    <div className="min-h-screen w-full overflow-x-hidden bg-[#F5F5F3] text-[#171717]">
      {/* Full-Width Navigation Bar */}
      <header className="sticky top-0 z-30 w-full border-b border-[#E8E8E8] bg-white/95 backdrop-blur-md">
        <div className="flex h-20 w-full items-center justify-between px-6 sm:px-10 lg:px-16">
          <Link to="/" className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#171717] text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="font-display text-lg font-bold tracking-tight text-[#171717]">
              BriefReady
            </span>
          </Link>

          <nav className="hidden items-center gap-9 text-[15px] font-medium text-[#454545] md:flex">
            <a href="#features" className="transition-colors hover:text-[#171717]">
              Features
            </a>
            <a href="#how-it-works" className="transition-colors hover:text-[#171717]">
              How It Works
            </a>
            <a href="#about" className="transition-colors hover:text-[#171717]">
              About
            </a>
          </nav>

          <div className="hidden items-center gap-4 md:flex">
            <Link
              to="/login"
              className="text-[15px] font-medium text-[#454545] transition-colors hover:text-[#171717]"
            >
              Login
            </Link>
            <Link
              to={user ? '/dashboard' : '/register'}
              className="inline-flex items-center gap-2 rounded-full bg-[#171717] px-5 py-2.5 text-[14px] font-semibold text-white transition-all hover:bg-[#5267FF]"
            >
              <UserIcon className="h-4 w-4" />
              {user ? 'Open Workspace' : 'Join Us'}
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="rounded-lg border border-[#E8E8E8] p-2 text-[#171717] md:hidden"
            aria-label="Toggle navigation"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="border-t border-[#E8E8E8] bg-white px-6 py-5 md:hidden">
            <div className="flex flex-col gap-4 text-[15px] font-medium text-[#454545]">
              <a href="#features" onClick={() => setMobileMenuOpen(false)}>
                Features
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)}>
                How It Works
              </a>
              <a href="#about" onClick={() => setMobileMenuOpen(false)}>
                About
              </a>
              <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                Login
              </Link>
              <Link
                to={user ? '/dashboard' : '/register'}
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex w-fit items-center rounded-full bg-[#171717] px-5 py-2.5 text-sm font-semibold text-white"
              >
                {user ? 'Open Workspace' : 'Join Us'}
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* Full-Width Asymmetric Hero Section */}
      <section className="w-full bg-white">
        <div className="grid w-full grid-cols-1 items-center lg:grid-cols-12">
          {/* Left Column */}
          <div className="px-6 py-14 sm:px-10 sm:py-20 lg:col-span-7 lg:py-24 lg:pl-16 lg:pr-12">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#5267FF]">
              INTELLIGENCE FOR BETTER PROJECTS
            </p>

            <h1 className="mt-5 font-display text-4xl font-semibold tracking-[-0.03em] text-[#171717] sm:text-6xl xl:text-[68px] xl:leading-[1.04]">
              Turn complex client ideas into clear project briefs.
            </h1>

            <p className="mt-6 max-w-2xl text-[16px] leading-relaxed text-[#454545] sm:text-[17px]">
              An intelligent requirement engineering assistant that understands client requests,
              identifies missing information, detects conflicts and transforms unclear conversations
              into structured project requirements.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <a
                href="#preview"
                className="inline-flex items-center gap-2 rounded-full bg-[#171717] px-7 py-3.5 text-[15px] font-semibold text-white transition-all hover:bg-[#5267FF]"
              >
                Explore BriefReady
              </a>
              <Link
                to={user ? '/workspace' : '/register'}
                className="inline-flex items-center gap-2 rounded-full border border-[#E8E8E8] bg-[#F5F5F3] px-7 py-3.5 text-[15px] font-semibold text-[#171717] transition-all hover:border-[#171717] hover:bg-white"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          {/* Right Column: Integrated Seamless Humanoid AI Visual */}
          <div className="relative flex min-h-[420px] items-end justify-center overflow-hidden bg-gradient-to-b from-[#F8F8F7] to-[#FFFFFF] lg:col-span-5 lg:min-h-[640px]">
            <img
              src="/briefready-humanoid.jpg"
              alt="BriefReady Futuristic Humanoid AI"
              className="relative z-10 h-full max-h-[640px] w-full object-contain object-bottom"
              style={{
                maskImage: 'radial-gradient(ellipse 88% 90% at 50% 52%, black 65%, transparent 100%)',
                WebkitMaskImage:
                  'radial-gradient(ellipse 88% 90% at 50% 52%, black 65%, transparent 100%)',
              }}
            />

            <div className="absolute bottom-6 left-6 right-6 z-20 hidden items-center justify-between rounded-2xl border border-[#E8E8E8] bg-white/90 px-5 py-3.5 backdrop-blur-md sm:flex">
              <div>
                <p className="font-display text-sm font-semibold text-[#171717]">
                  Evidence-First Requirement Engine
                </p>
                <p className="text-xs text-[#777777]">
                  Hybrid NLP + Scikit-learn classification
                </p>
              </div>
              <span className="rounded-full bg-[#D7E4FF] px-3 py-1 font-mono text-xs font-semibold text-[#171717]">
                LOCAL ML
              </span>
            </div>
          </div>
        </div>

        {/* Horizontal Information Strip */}
        <div className="grid w-full grid-cols-1 divide-y divide-[#E8E8E8] border-y border-[#E8E8E8] bg-[#F0F0EE] md:grid-cols-3 md:divide-x md:divide-y-0">
          {[
            {
              tag: '01',
              title: 'Requirement Intelligence',
              desc: 'Separates concrete functional and non-functional scope from vague wishes.',
            },
            {
              tag: '02',
              title: 'Evidence-First Analysis',
              desc: 'Every extracted finding is directly anchored to the client’s original wording.',
            },
            {
              tag: '03',
              title: 'AI-Assisted Clarification',
              desc: 'Generates prioritized client questions to resolve ambiguity before coding.',
            },
          ].map((item) => (
            <div key={item.tag} className="px-6 py-6 sm:px-10 lg:px-14">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs font-semibold text-[#5267FF]">{item.tag}</span>
                <h2 className="font-display text-base font-semibold text-[#171717]">{item.title}</h2>
              </div>
              <p className="mt-1.5 text-[15px] leading-relaxed text-[#454545]">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Live Preview Band */}
      <section id="preview" className="w-full bg-[#F5F5F3] px-6 py-16 sm:px-10 lg:px-16 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#5267FF]">
              LIVE ANALYSIS PREVIEW
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#171717] sm:text-[42px] sm:leading-tight">
              Inspect how BriefReady structures raw requests
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {PREVIEW_SAMPLES.map((s, idx) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setSampleIdx(idx)}
                className={`rounded-full px-5 py-2.5 text-sm font-semibold transition-all ${
                  sampleIdx === idx
                    ? 'bg-[#171717] text-white'
                    : 'border border-[#E8E8E8] bg-white text-[#454545] hover:text-[#171717]'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between rounded-3xl border border-[#E8E8E8] bg-white p-7 lg:col-span-5">
            <div>
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#777777]">
                Client Message
              </p>
              <p className="mt-4 text-[16px] leading-relaxed text-[#171717]">
                &ldquo;{activeSample.text}&rdquo;
              </p>
            </div>
            <Link
              to={user ? '/workspace' : '/register'}
              className="mt-8 inline-flex items-center gap-2 text-[15px] font-semibold text-[#5267FF] hover:underline"
            >
              Analyse your own client message <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
            <div className="rounded-3xl border border-[#E8E8E8] bg-[#DDE9DF]/55 p-6">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-[#171717]">
                <CheckCircle2 className="h-5 w-5 text-emerald-700" />
                Confirmed Requirements
              </div>
              <ul className="mt-4 space-y-2 text-[15px] text-[#454545]">
                {activeSample.confirmed.map((c) => (
                  <li key={c}>• {c}</li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-[#E8E8E8] bg-[#E8DDAF]/45 p-6">
              <div className="flex items-center gap-2 text-[15px] font-semibold text-[#171717]">
                <AlertTriangle className="h-5 w-5 text-amber-700" />
                Unclear &amp; Missing Scope
              </div>
              <ul className="mt-4 space-y-2 text-[15px] text-[#454545]">
                {activeSample.unclear.map((u) => (
                  <li key={u}>• {u}</li>
                ))}
                {activeSample.missing.map((m) => (
                  <li key={m} className="text-[#777777]">
                    • Missing: {m}
                  </li>
                ))}
              </ul>
            </div>

            {activeSample.conflict && (
              <div className="rounded-3xl bg-[#171717] p-6 text-white sm:col-span-2">
                <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#D7E4FF]">
                  Potential Conflict Flagged
                </p>
                <p className="mt-2 text-[15px] leading-relaxed text-[#F5F5F3]">
                  {activeSample.conflict}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Features Section — Varied Editorial Cards */}
      <section id="features" className="w-full border-t border-[#E8E8E8] bg-white px-6 py-16 sm:px-10 lg:px-16 lg:py-24">
        <div className="max-w-3xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#5267FF]">
            CAPABILITIES
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#171717] sm:text-[44px] sm:leading-tight">
            Six specialized layers of requirement engineering
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-12">
          {/* 01 - Wide Muted Blue */}
          <div className="flex flex-col justify-between rounded-3xl bg-[#D7E4FF] p-8 transition-transform duration-200 hover:-translate-y-1 md:col-span-7">
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold text-[#171717]">01</span>
              <Layers className="h-5 w-5 text-[#171717]" />
            </div>
            <div className="mt-10">
              <h3 className="font-display text-[22px] font-semibold text-[#171717]">
                Requirement Extraction
              </h3>
              <p className="mt-2 max-w-xl text-[15px] leading-relaxed text-[#454545]">
                Extract explicit functional, non-functional, platform, integration, budget, and
                timeline requirements from raw client messages.
              </p>
            </div>
          </div>

          {/* 02 - Dark Charcoal */}
          <div className="flex flex-col justify-between rounded-3xl bg-[#171717] p-8 text-white transition-transform duration-200 hover:-translate-y-1 md:col-span-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold text-[#D7E4FF]">02</span>
              <AlertTriangle className="h-5 w-5 text-[#D7E4FF]" />
            </div>
            <div className="mt-10">
              <h3 className="font-display text-[22px] font-semibold text-white">
                Ambiguity Detection
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#D4D4D4]">
                Identify unclear statements and vague expectations like &ldquo;modern&rdquo;,
                &ldquo;fast&rdquo;, or &ldquo;scalable&rdquo; before estimation.
              </p>
            </div>
          </div>

          {/* 03 - Warm Sand */}
          <div className="flex flex-col justify-between rounded-3xl bg-[#E8DDAF] p-8 transition-transform duration-200 hover:-translate-y-1 md:col-span-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold text-[#171717]">03</span>
              <ShieldAlert className="h-5 w-5 text-[#171717]" />
            </div>
            <div className="mt-10">
              <h3 className="font-display text-[21px] font-semibold text-[#171717]">
                Conflict Detection
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#454545]">
                Find potentially contradictory requirements—such as offline-only operation paired
                with real-time cloud push alerts.
              </p>
            </div>
          </div>

          {/* 04 - Soft Grey */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#E8E8E8] bg-[#F0F0EE] p-8 transition-transform duration-200 hover:-translate-y-1 md:col-span-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold text-[#171717]">04</span>
              <FileText className="h-5 w-5 text-[#171717]" />
            </div>
            <div className="mt-10">
              <h3 className="font-display text-[21px] font-semibold text-[#171717]">
                Missing Information
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#454545]">
                Identify domain-specific details that need client confirmation without assuming
                every item is mandatory.
              </p>
            </div>
          </div>

          {/* 05 - Sage */}
          <div className="flex flex-col justify-between rounded-3xl bg-[#DDE9DF] p-8 transition-transform duration-200 hover:-translate-y-1 md:col-span-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-sm font-bold text-[#171717]">05</span>
              <Wrench className="h-5 w-5 text-[#171717]" />
            </div>
            <div className="mt-10">
              <h3 className="font-display text-[21px] font-semibold text-[#171717]">
                Technical Recommendations
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#454545]">
                Suggest practical architecture, security, and integration approaches grounded in
                confirmed scope.
              </p>
            </div>
          </div>

          {/* 06 - Full-width Crisp White Feature Row */}
          <div className="flex flex-col justify-between gap-6 rounded-3xl border border-[#E8E8E8] bg-white p-8 transition-transform duration-200 hover:-translate-y-1 md:col-span-12 md:flex-row md:items-center">
            <div className="flex items-start gap-5">
              <span className="font-mono text-sm font-bold text-[#5267FF]">06</span>
              <div>
                <h3 className="font-display text-[22px] font-semibold text-[#171717]">
                  Risk Assessment
                </h3>
                <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-[#454545]">
                  Highlight implementation risks, scope-creep exposure, and budget/timeline
                  uncertainties so teams enter delivery with clear eyes.
                </p>
              </div>
            </div>
            <Link
              to={user ? '/new-analysis' : '/register'}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#171717] px-6 py-3 text-sm font-semibold text-white hover:bg-[#5267FF]"
            >
              Try Risk Assessment <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* How It Works — Alternating Editorial Steps */}
      <section id="how-it-works" className="w-full border-t border-[#E8E8E8] bg-[#F5F5F3] px-6 py-16 sm:px-10 lg:px-16 lg:py-24">
        <div className="max-w-3xl">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#5267FF]">
            HOW IT WORKS
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-[#171717] sm:text-[44px] sm:leading-tight">
            From unstructured messages to sign-off ready briefs
          </h2>
        </div>

        <div className="mt-12 space-y-6">
          {[
            {
              num: '01',
              title: 'Submit Client Request',
              desc: 'Paste the raw client message, email thread, or meeting notes into the AI Workspace or New Analysis form.',
              tag: 'INPUT CAPTURE',
              bg: 'bg-white',
            },
            {
              num: '02',
              title: 'AI Analysis',
              desc: 'The hybrid NLP and Scikit-learn ML engine segments sentences, extracts requirements, and classifies signals.',
              tag: 'HYBRID ML/NLP',
              bg: 'bg-[#F0F0EE]',
            },
            {
              num: '03',
              title: 'Identify Gaps',
              desc: 'Discover ambiguity, missing domain information, and potential constraint conflicts with exact evidence quotes.',
              tag: 'GAP & RISK AUDIT',
              bg: 'bg-white',
            },
            {
              num: '04',
              title: 'Generate Project Brief',
              desc: 'Create a structured, editable 14-section project brief and export a consulting-grade PDF for stakeholder approval.',
              tag: 'BRIEF & PDF',
              bg: 'bg-[#D7E4FF]/60',
            },
          ].map((step, i) => (
            <div
              key={step.num}
              className={`grid items-center gap-6 rounded-3xl border border-[#E8E8E8] p-7 sm:p-9 lg:grid-cols-12 ${step.bg}`}
            >
              <div className={`lg:col-span-3 ${i % 2 === 1 ? 'lg:order-2 lg:text-right' : ''}`}>
                <span className="font-display text-5xl font-bold tracking-tight text-[#171717] sm:text-6xl">
                  {step.num}
                </span>
                <p className="mt-1 font-mono text-xs font-semibold tracking-widest text-[#5267FF]">
                  {step.tag}
                </p>
              </div>
              <div className={`lg:col-span-9 ${i % 2 === 1 ? 'lg:order-1' : ''}`}>
                <h3 className="font-display text-2xl font-semibold text-[#171717]">{step.title}</h3>
                <p className="mt-2 max-w-2xl text-[16px] leading-relaxed text-[#454545]">
                  {step.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* About BriefReady — Editorial Dark Contrast Band */}
      <section id="about" className="w-full bg-[#171717] px-6 py-20 text-white sm:px-10 lg:px-16 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#D7E4FF]">
              ABOUT BRIEFREADY
            </p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight text-white sm:text-[44px] sm:leading-tight">
              Built to eliminate guesswork before software begins.
            </h2>
            <p className="mt-6 text-[16px] leading-relaxed text-[#D4D4D4]">
              BriefReady is an intelligent requirement engineering platform designed to help
              developers, teams and project stakeholders convert unstructured client requests into
              clear, organized and actionable project requirements.
            </p>
            <p className="mt-4 text-[16px] leading-relaxed text-[#A3A3A3]">
              Instead of guessing what a client meant by &ldquo;modern&rdquo; or &ldquo;fast&rdquo;,
              BriefReady anchors every finding to exact quotes, separates confirmed scope from
              unconfirmed checklist items, and guides teams to ask the right questions early.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-6">
            <div className="rounded-3xl border border-white/10 bg-[#222222] p-6">
              <ShieldCheck className="h-5 w-5 text-[#D7E4FF]" />
              <h3 className="mt-4 font-display text-lg font-semibold text-white">
                Evidence-First Philosophy
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#B5B5B5]">
                Every confirmed or unclear requirement links directly to its source sentence. Nothing
                is fabricated.
              </p>
            </div>

            <div className="rounded-3xl bg-[#5267FF] p-6 text-white">
              <Bot className="h-5 w-5 text-white" />
              <h3 className="mt-4 font-display text-lg font-semibold text-white">
                Hybrid ML/NLP Approach
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-white/90">
                Combines TF-IDF + Scikit-learn classification with deterministic rules and
                domain-specific checklists.
              </p>
            </div>

            <div className="rounded-3xl bg-[#E8DDAF] p-6 text-[#171717] sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#171717]">
                    AI-Assisted Workflow, 100% Local-First
                  </h3>
                  <p className="mt-1 text-[15px] text-[#454545]">
                    Runs completely locally without paid API keys, with optional LLM support when
                    configured.
                  </p>
                </div>
                <Link
                  to={user ? '/dashboard' : '/register'}
                  className="inline-flex items-center gap-2 rounded-full bg-[#171717] px-6 py-3 text-sm font-semibold text-white hover:bg-[#333333]"
                >
                  {user ? 'Go to Dashboard' : 'Start Free'} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width Footer */}
      <footer className="flex w-full flex-wrap items-center justify-between gap-4 border-t border-[#E8E8E8] bg-[#F0F0EE] px-6 py-8 text-sm text-[#454545] sm:px-10 lg:px-16">
        <span className="font-medium text-[#171717]">
          © {new Date().getFullYear()} BriefReady — AI Requirement Engineering Platform
        </span>
        <span className="font-mono text-xs text-[#777777]">
          Understand Better. Build Smarter. Deliver Right.
        </span>
      </footer>
    </div>
  );
}
