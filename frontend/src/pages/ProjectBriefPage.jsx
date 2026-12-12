import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Edit3,
  Loader2,
  Save,
  Sparkles,
} from 'lucide-react';
import { briefReadyApi, extractErrorMessage } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const BRIEF_SECTIONS = [
  { key: 'project_overview', label: '1. Project Overview', type: 'text' },
  { key: 'project_objective', label: '2. Project Objective', type: 'text' },
  { key: 'project_scope', label: '3. Project Scope', type: 'text' },
  { key: 'functional_requirements', label: '4. Functional Requirements', type: 'list' },
  { key: 'non_functional_requirements', label: '5. Non-Functional Requirements', type: 'list' },
  { key: 'design_requirements', label: '6. Design Requirements', type: 'list' },
  { key: 'technical_considerations', label: '7. Technical Considerations (Suggested)', type: 'list' },
  { key: 'confirmed_requirements', label: '8. Confirmed Requirements', type: 'list' },
  { key: 'unclear_requirements', label: '9. Unclear Requirements', type: 'list' },
  { key: 'missing_information', label: '10. Missing Information (To Confirm)', type: 'list' },
  { key: 'risks_and_dependencies', label: '11. Risks & Dependencies', type: 'list' },
  {
    key: 'suggested_clarification_questions',
    label: '12. Suggested Clarification Questions',
    type: 'list',
  },
  { key: 'timeline', label: '13. Timeline', type: 'text' },
  { key: 'next_steps', label: '14. Next Steps', type: 'list' },
];

export default function ProjectBriefPage({ showToast }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [briefContent, setBriefContent] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        const data = await briefReadyApi.getProject(id);
        if (!mounted) return;
        setProject(data);
        if (data.brief?.brief_content) {
          setBriefContent(data.brief.brief_content);
        } else if (data.analysis) {
          const gen = await briefReadyApi.generateBrief(id);
          if (!mounted) return;
          setBriefContent(gen.brief.brief_content);
        }
      } catch (err) {
        if (mounted) showToast?.(extractErrorMessage(err), 'error');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    init();
    return () => {
      mounted = false;
    };
  }, [id]);

  const handleFieldChange = (key, value, isList) => {
    setBriefContent((prev) => ({
      ...prev,
      [key]: isList ? value.split('\n').filter((line) => line.trim() !== '') : value,
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await briefReadyApi.updateProject(id, {
        brief_content: briefContent,
      });
      setProject(updated);
      setIsEditing(false);
      showToast?.('Project brief changes saved!', 'success');
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const safeName = (project?.project_name || 'Project_Brief').replace(/[^a-zA-Z0-9_-]/g, '_');
      await briefReadyApi.exportBriefPdf(id, `BriefReady_${safeName}.pdf`);
      showToast?.('PDF downloaded successfully!', 'success');
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleCopyBrief = async () => {
    if (!briefContent) return;
    const formatted = BRIEF_SECTIONS.map((sec) => {
      const val = briefContent[sec.key];
      const body = Array.isArray(val)
        ? val.map((item) => `- ${item}`).join('\n') || 'None'
        : val || 'Not specified';
      return `${sec.label}\n${body}`;
    }).join('\n\n');

    try {
      await navigator.clipboard.writeText(
        `BRIEFREADY PROJECT BRIEF: ${project?.project_name || ''}\n\n${formatted}`
      );
      setCopied(true);
      showToast?.('Project brief copied to clipboard!', 'success');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      showToast?.('Failed to copy brief.', 'error');
    }
  };

  const handleRegenerateBrief = async () => {
    setSaving(true);
    try {
      const res = await briefReadyApi.generateBrief(id);
      setBriefContent(res.brief.brief_content);
      setIsEditing(false);
      showToast?.('Brief regenerated from latest analysis.', 'success');
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner label="Preparing structured project brief..." />;

  if (!project || !briefContent) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-base font-semibold text-slate-900 dark:text-white">
          Unable to load project brief. Run an analysis first.
        </p>
        <button
          type="button"
          onClick={() => navigate('/projects')}
          className="mt-4 rounded-xl bg-teal-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Back to Projects
        </button>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E8E8E8] bg-white p-6 shadow-card lg:flex-row lg:items-center">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-xl font-semibold text-[#171717]">
              {project.project_name}
            </h2>
            <span className="rounded-full border border-[#E8E8E8] bg-[#F7F7F5] px-3 py-0.5 text-xs font-medium text-[#525252]">
              {project.project_type}
            </span>
          </div>
          <p className="mt-1 text-xs text-[#777777]">
            Last updated:{' '}
            {project.brief?.updated_at
              ? new Date(project.brief.updated_at).toLocaleString()
              : 'Just now'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(`/projects/${id}/analysis`)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E8E8] bg-white px-4 py-2 text-xs font-semibold text-[#171717] hover:bg-[#F7F7F5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            View Analysis
          </button>

          <button
            type="button"
            onClick={handleRegenerateBrief}
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E8E8] bg-white px-4 py-2 text-xs font-semibold text-[#171717] hover:bg-[#F7F7F5]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Regenerate
          </button>

          {isEditing ? (
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2A2A2A] disabled:opacity-60"
            >
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
              Save Changes
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E8E8] bg-white px-4 py-2 text-xs font-semibold text-[#171717] hover:bg-[#F7F7F5]"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Edit Brief
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyBrief}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {copied ? <Check className="h-4 w-4 text-teal-600" /> : <Copy className="h-4 w-4" />}
            Copy Brief
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60 dark:bg-teal-600 dark:hover:bg-teal-700"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Download PDF
          </button>
        </div>
      </div>

      {/* 9 Structured Brief Sections */}
      <div className="space-y-4">
        {BRIEF_SECTIONS.map((sec) => {
          const val = briefContent[sec.key];
          const isList = sec.type === 'list';

          return (
            <div
              key={sec.key}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <h3 className="text-base font-bold text-slate-900 dark:text-white">{sec.label}</h3>

              {isEditing ? (
                <div className="mt-3">
                  {isList && (
                    <p className="mb-1.5 text-xs text-slate-400">One item per line</p>
                  )}
                  <textarea
                    rows={isList ? Math.max(4, (val?.length || 1) + 1) : 3}
                    value={isList ? (val || []).join('\n') : val || ''}
                    onChange={(e) => handleFieldChange(sec.key, e.target.value, isList)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              ) : isList ? (
                val && val.length > 0 ? (
                  <ul className="mt-3 space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    {val.map((item, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm italic text-slate-400">None identified.</p>
                )
              ) : (
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {val || 'Not specified.'}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
