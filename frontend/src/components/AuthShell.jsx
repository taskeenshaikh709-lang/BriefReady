import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';

export default function AuthShell({ eyebrow = '[BRIEFREADY ACCESS]', title, subtitle, children }) {
  return (
    <div className="grid min-h-screen w-full grid-cols-1 bg-white text-[#171717] md:grid-cols-12">
      {/* Left Column: Full-Height Editorial Form */}
      <div className="flex flex-col justify-between px-6 py-8 sm:px-10 sm:py-12 md:col-span-6 lg:px-20 lg:py-14">
        <div className="mx-auto w-full max-w-md lg:mx-0">
          <div className="flex items-center justify-between">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#171717] text-white">
                <Sparkles className="h-4 w-4" />
              </div>
              <span className="font-display text-lg font-bold tracking-tight text-[#171717]">
                BriefReady
              </span>
            </Link>

            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#454545] transition-colors hover:text-[#171717]"
            >
              <ArrowLeft className="h-4 w-4" />
              Home
            </Link>
          </div>

          <div className="mt-12">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#5267FF]">
              {eyebrow}
            </p>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight text-[#171717] sm:text-4xl">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-2.5 text-[15px] leading-relaxed text-[#454545]">
                {subtitle}
              </p>
            )}
          </div>

          <div className="mt-8">{children}</div>
        </div>

        <p className="mx-auto mt-10 w-full max-w-md border-t border-[#E8E8E8] pt-5 text-xs text-[#777777] lg:mx-0">
          Intelligence for better projects • Evidence-first requirement engineering
        </p>
      </div>

      {/* Right Column: Prominent Seamless Humanoid Visual */}
      <div className="relative hidden min-h-screen items-end justify-center overflow-hidden border-l border-[#E8E8E8] bg-[#F5F5F3] md:col-span-6 md:flex">
        <img
          src="/briefready-humanoid.jpg"
          alt="BriefReady Futuristic Humanoid AI"
          className="relative z-10 h-full max-h-[820px] w-full object-contain object-bottom"
          style={{
            maskImage: 'radial-gradient(ellipse 88% 92% at 50% 52%, black 66%, transparent 100%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 88% 92% at 50% 52%, black 66%, transparent 100%)',
          }}
        />

        <div className="absolute bottom-8 left-10 right-10 z-20 flex items-center justify-between rounded-2xl border border-[#E8E8E8] bg-white/90 px-6 py-4 backdrop-blur-md">
          <div>
            <p className="font-display text-sm font-semibold text-[#171717]">
              BriefReady AI Workspace
            </p>
            <p className="text-xs text-[#454545]">
              Turn unstructured client messages into clear project briefs.
            </p>
          </div>
          <span className="rounded-full bg-[#D7E4FF] px-3 py-1 font-mono text-xs font-semibold text-[#171717]">
            LOCAL ML
          </span>
        </div>
      </div>
    </div>
  );
}
