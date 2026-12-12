import React from 'react';
import { CheckCircle2, FileText, HelpCircle, Layers, ShieldCheck } from 'lucide-react';
import { SurfaceCard } from '../components/ui';

export default function HelpAboutPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <SurfaceCard className="p-6 sm:p-8">
        <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#777777]">
          [DOCUMENTATION]
        </p>
        <h2 className="mt-1 font-display text-2xl font-semibold text-[#171717]">
          How BriefReady Works
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#525252]">
          BriefReady is an evidence-first Requirement Engineering Agent. It separates explicitly
          stated client requirements from vague wishes, unconfirmed domain checklist items, and
          competing constraints before estimation or engineering begins.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          {[
            {
              icon: CheckCircle2,
              title: 'Confirmed Requirements',
              desc: 'Concrete features, platforms, integrations, timelines, or budgets backed by exact quotes from the client message.',
            },
            {
              icon: HelpCircle,
              title: 'Unclear & Vague Terms',
              desc: 'Subjective descriptors ("modern", "fast", "user-friendly") that need measurable acceptance criteria.',
            },
            {
              icon: Layers,
              title: 'Missing Information',
              desc: 'Project-type checklist areas not yet mentioned. Flagged for confirmation, never assumed mandatory.',
            },
            {
              icon: ShieldCheck,
              title: 'Potential Conflicts & Risks',
              desc: 'Competing constraints (e.g., offline-only vs. real-time cloud notifications) flagged with suggested resolutions.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-2xl border border-[#E8E8E8] bg-[#FAFAFA] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#171717]">
                <Icon className="h-4 w-4 text-[#525252]" />
                {title}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#777777]">{desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-[#E8E8E8] bg-[#F7F7F5] p-4 text-xs text-[#525252]">
          <div className="flex items-center gap-2 font-semibold text-[#171717]">
            <FileText className="h-4 w-4" />
            14-Section Project Brief &amp; PDF Export
          </div>
          <p className="mt-1">
            After running an analysis, open the Project Brief Generator to edit any section and export
            a clean consulting-ready PDF document.
          </p>
        </div>
      </SurfaceCard>
    </div>
  );
}
