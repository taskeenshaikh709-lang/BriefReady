import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  FileText,
  HelpCircle,
  Loader2,
  RefreshCw,
  SearchCheck,
  Sparkles,
} from 'lucide-react';
import { briefReadyApi, extractErrorMessage } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';

const TABS = [
  { id: 'confirmed', label: 'Confirmed Requirements' },
  { id: 'unclear', label: 'Unclear Requirements' },
  { id: 'missing', label: 'Missing Information' },
  { id: 'conflicts', label: 'Potential Conflicts' },
  { id: 'vague', label: 'Vague Terms' },
  { id: 'evidence', label: 'Evidence Viewer' },
  { id: 'recommendations', label: 'Technical Recommendations' },
  { id: 'risks', label: 'Risk Assessment' },
  { id: 'ml', label: 'ML Predictions' },
  { id: 'questions', label: 'Clarification Questions' },
];

export default function AnalysisResultsPage({ showToast }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('confirmed');
  const [generatingBrief, setGeneratingBrief] = useState(false);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [regeneratingQ, setRegeneratingQ] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  const loadProject = async () => {
    setLoading(true);
    try {
      const data = await briefReadyApi.getProject(id);
      setProject(data);
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProject();
  }, [id]);

  const handleCopy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      showToast?.('Copied to clipboard', 'success');
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      showToast?.('Could not copy to clipboard', 'error');
    }
  };

  const handleGenerateBrief = async () => {
    setGeneratingBrief(true);
    try {
      await briefReadyApi.generateBrief(project.id);
      showToast?.('Project brief generated!', 'success');
      navigate(`/projects/${project.id}/brief`);
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setGeneratingBrief(false);
    }
  };

  const handleReanalyse = async () => {
    if (!project) return;
    setReanalyzing(true);
    try {
      const updated = await briefReadyApi.analyze({
        project_id: project.id,
        project_name: project.project_name,
        project_type: project.project_type,
        project_description: project.project_description,
        client_request: project.original_request,
      });
      setProject(updated);
      showToast?.('Project re-analyzed with latest NLP rules.', 'success');
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setReanalyzing(false);
    }
  };

  const handleRegenerateQuestions = async () => {
    setRegeneratingQ(true);
    try {
      const questions = await briefReadyApi.regenerateQuestions({ project_id: project.id });
      setProject((prev) => ({
        ...prev,
        analysis: { ...prev.analysis, clarification_questions: questions },
      }));
      showToast?.('Clarification questions refreshed.', 'success');
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setRegeneratingQ(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading requirement analysis..." />;

  if (!project || !project.analysis) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
        <p className="text-base font-semibold text-slate-900 dark:text-white">
          Analysis not found for this project.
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

  const { analysis } = project;
  const confirmed = analysis.confirmed_requirements || [];
  const unclear = analysis.unclear_requirements || [];
  const missing = analysis.missing_information || [];
  const conflicts = analysis.potential_conflicts || [];
  const vagueTerms = analysis.vague_terms || [];
  const evidence = analysis.evidence || [];
  const techRecs = analysis.technical_recommendations || [];
  const risks = analysis.risk_assessment || [];
  const questions = analysis.clarification_questions || [];
  const stats = analysis.statistics || {};

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#E8E8E8] bg-white p-6 shadow-card lg:flex-row lg:items-center">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-xl font-semibold text-[#171717]">
              {project.project_name}
            </h2>
            <span className="rounded-full border border-[#E8E8E8] bg-[#F7F7F5] px-3 py-0.5 text-xs font-medium text-[#525252]">
              {project.project_type}
            </span>
            {stats.clarity_score !== undefined && (
              <span className="rounded-full border border-[#E8E8E8] bg-[#F7F7F5] px-3 py-0.5 text-xs font-medium text-[#171717]">
                Clarity Score: {stats.clarity_score}%
              </span>
            )}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#525252]">{analysis.summary}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E8E8] bg-white px-4 py-2 text-xs font-semibold text-[#171717] hover:bg-[#F7F7F5]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Projects
          </button>
          <button
            type="button"
            onClick={handleReanalyse}
            disabled={reanalyzing}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E8E8] bg-white px-4 py-2 text-xs font-semibold text-[#171717] hover:bg-[#F7F7F5] disabled:opacity-50"
          >
            {reanalyzing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Reanalyse
          </button>
          <button
            type="button"
            onClick={handleGenerateBrief}
            disabled={generatingBrief}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2A2A2A] disabled:opacity-60"
          >
            {generatingBrief ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5" />
            )}
            Generate Project Brief
          </button>
        </div>
      </div>

      {/* Original Client Request Card */}
      <div className="rounded-2xl border border-[#E8E8E8] bg-white p-5 shadow-card">
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#777777]">
          Original Client Request
        </p>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#171717]">
          {project.original_request}
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E8E8E8] pb-3">
        {TABS.map((tab) => {
          const countMap = {
            confirmed: confirmed.length,
            unclear: unclear.length,
            missing: missing.length,
            conflicts: conflicts.length,
            vague: vagueTerms.length,
            evidence: evidence.length,
            recommendations: techRecs.length,
            risks: risks.length,
            ml: analysis.ml_predictions?.per_sentence?.length || 0,
            questions: questions.length,
          };
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-[#111111] text-white'
                  : 'border border-[#E8E8E8] bg-white text-[#525252] hover:bg-[#F7F7F5] hover:text-[#171717]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] ${
                  isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-[#F3F3F1] text-[#171717]'
                }`}
              >
                {countMap[tab.id] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="space-y-4">
        {activeTab === 'confirmed' && (
          <>
            {confirmed.length === 0 ? (
              <EmptyTab message="No explicitly confirmed requirements were detected. Review unclear items and clarification questions." />
            ) : (
              confirmed.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-teal-600" />
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        {item.title}
                      </h3>
                    </div>
                    <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                      {item.category}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    {item.explanation}
                  </p>
                  <div className="mt-3 rounded-xl border border-teal-100 bg-teal-50/60 p-3 text-xs dark:border-teal-900/50 dark:bg-teal-950/30">
                    <span className="font-semibold text-teal-800 dark:text-teal-300">
                      Original Evidence:{' '}
                    </span>
                    <span className="italic text-slate-700 dark:text-slate-200">
                      &ldquo;{item.evidence_phrase}&rdquo;
                    </span>
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {activeTab === 'unclear' && (
          <>
            {unclear.length === 0 ? (
              <EmptyTab message="No unclear or ambiguous statements detected." />
            ) : (
              unclear.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm dark:border-amber-900/50 dark:bg-slate-900"
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-amber-500" />
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      Vague Phrase: &ldquo;{item.vague_phrase}&rdquo;
                    </h3>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    <span className="font-semibold">Why clarification is needed: </span>
                    {item.why_unclear}
                  </p>
                  <div className="mt-3 rounded-xl bg-amber-50/70 p-3 text-xs text-slate-700 dark:bg-amber-950/30 dark:text-slate-200">
                    <span className="font-semibold text-amber-800 dark:text-amber-300">
                      Original Evidence:{' '}
                    </span>
                    &ldquo;{item.original_sentence}&rdquo;
                  </div>
                  <div className="mt-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      Suggested Clarification:{' '}
                    </span>
                    {item.suggested_clarification}
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {activeTab === 'missing' && (
          <>
            <div className="rounded-xl border border-slate-200 bg-slate-100/80 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
              Note: Missing items are domain-relevant areas not mentioned in the client&apos;s
              request. They are surfaced to confirm scope—never assumed mandatory.
            </div>
            {missing.length === 0 ? (
              <EmptyTab message="All standard checklist areas for this project type were addressed!" />
            ) : (
              missing.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-red-100 bg-white p-5 shadow-sm dark:border-red-900/40 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <HelpCircle className="h-5 w-5 text-red-500" />
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                        {item.field_name}
                      </h3>
                    </div>
                    <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
                      To Confirm
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    <span className="font-semibold">Why it may be important: </span>
                    {item.importance}
                  </p>
                  <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                    <span className="font-semibold">Suggested Question: </span>
                    {item.suggested_question}
                  </div>
                </div>
              ))
            )}
          </>
        )}

        {activeTab === 'vague' && (
          <>
            {vagueTerms.length === 0 ? (
              <EmptyTab message="No subjective or vague terms were flagged in the client request." />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {vagueTerms.map((vt, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <span className="inline-block rounded-lg bg-amber-100 px-2.5 py-1 text-xs font-bold text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                      &ldquo;{vt.evidence_phrase}&rdquo;
                    </span>
                    <p className="mt-2.5 text-sm text-slate-600 dark:text-slate-300">{vt.reason}</p>
                    <p className="mt-2 text-xs italic text-slate-500">
                      Sentence: &ldquo;{vt.original_sentence}&rdquo;
                    </p>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'evidence' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <SearchCheck className="h-5 w-5 text-teal-600" />
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Sentence-Level Evidence Viewer
                </h3>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-teal-500" /> Confirmed
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500" /> Unclear / Vague
                </span>
              </div>
            </div>
            <div className="space-y-3">
              {evidence.map((ev) => {
                const hasConfirmed = ev.tags?.includes('confirmed');
                const hasUnclear = ev.tags?.includes('unclear');
                const borderStyle = hasConfirmed
                  ? 'border-l-4 border-l-teal-500 bg-teal-50/40 dark:bg-teal-950/20'
                  : hasUnclear
                    ? 'border-l-4 border-l-amber-500 bg-amber-50/40 dark:bg-amber-950/20'
                    : 'border-l-4 border-l-slate-300 bg-slate-50 dark:bg-slate-800/40';
                return (
                  <div key={ev.sentence_index} className={`rounded-r-xl p-3.5 text-sm ${borderStyle}`}>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span>Sentence #{ev.sentence_index + 1}</span>
                      <span className="uppercase font-semibold">
                        {(ev.tags || []).join(' • ')}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-800 dark:text-slate-200">{ev.sentence}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'questions' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Client Clarification Questions
                </h3>
                <p className="text-xs text-slate-500">
                  Send these questions to align on scope before estimating.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleRegenerateQuestions}
                  disabled={regeneratingQ}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {regeneratingQ ? 'Refreshing...' : 'Regenerate'}
                </button>
                {questions.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(
                        questions.map((q, i) => `${i + 1}. ${q.question}`).join('\n'),
                        'all-q'
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    {copiedKey === 'all-q' ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                    Copy All Questions
                  </button>
                )}
              </div>
            </div>

            {questions.length === 0 ? (
              <EmptyTab message="No clarification questions needed." />
            ) : (
              <div className="space-y-3">
                {questions.map((q, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-4 rounded-xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <span>{q.source}</span>
                        <span>•</span>
                        <span className="text-teal-600 dark:text-teal-400">{q.related_to}</span>
                      </div>
                      <p className="mt-1 text-sm font-medium text-slate-900 dark:text-white">
                        {idx + 1}. {q.question}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(q.question, `q-${idx}`)}
                      className="shrink-0 rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                      title="Copy question"
                    >
                      {copiedKey === `q-${idx}` ? (
                        <Check className="h-4 w-4 text-teal-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'conflicts' && (
          <>
            {conflicts.length === 0 ? (
              <EmptyTab message="No competing or contradictory constraints were detected." />
            ) : (
              conflicts.map((c, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-violet-200 bg-white p-5 shadow-sm dark:border-violet-900/40 dark:bg-slate-900"
                >
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {c.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                    {c.explanation}
                  </p>
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <div className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800">
                      <span className="font-semibold">Constraint A: </span>&ldquo;{c.evidence_a}&rdquo;
                    </div>
                    <div className="rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800">
                      <span className="font-semibold">Constraint B: </span>&ldquo;{c.evidence_b}&rdquo;
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs font-medium text-[#5267FF]">
                    Suggested Resolution: {c.suggested_resolution}
                  </p>
                </div>
              ))
            )}
          </>
        )}

        {activeTab === 'recommendations' && (
          <>
            {techRecs.length === 0 ? (
              <EmptyTab message="No technical recommendations available." />
            ) : (
              techRecs.map((rec, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {rec.area}
                    </h3>
                    <span className="rounded-full bg-[#5267FF]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#5267FF]">
                      Deterministic Recommendation
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                    {rec.recommendation}
                  </p>
                  <p className="mt-2 text-xs text-slate-400">{rec.basis}</p>
                </div>
              ))
            )}
          </>
        )}

        {activeTab === 'ml' && (
          <div className="rounded-2xl border border-[#E8E8E8] bg-white p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-base font-semibold text-[#171717]">
                  Prototype ML Sentence Classification
                </h3>
                <p className="text-xs text-[#777777]">
                  Model: {analysis.ml_predictions?.model_name || 'LogisticRegression'} (Prototype TF-IDF Classifier)
                </p>
              </div>
            </div>
            {!(analysis.ml_predictions?.per_sentence?.length) ? (
              <EmptyTab message="No ML sentence predictions recorded for this analysis." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E8E8E8] text-xs uppercase text-[#777777]">
                      <th className="py-2.5 pr-4">#</th>
                      <th className="py-2.5 pr-4">Sentence</th>
                      <th className="py-2.5">Predicted Class</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0F0EE]">
                    {analysis.ml_predictions.per_sentence.map((row, idx) => (
                      <tr key={idx}>
                        <td className="py-3 pr-4 font-mono text-xs text-[#777777]">{idx + 1}</td>
                        <td className="py-3 pr-4 text-[#171717]">{row.sentence}</td>
                        <td className="py-3">
                          <span className="rounded-full border border-[#E8E8E8] bg-[#F5F5F3] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#171717]">
                            {row.predicted_label}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === 'risks' && (
          <>
            {risks.length === 0 ? (
              <EmptyTab message="No major delivery risks flagged." />
            ) : (
              risks.map((risk, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {risk.risk}
                    </h3>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        risk.level === 'High'
                          ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                          : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                      }`}
                    >
                      {risk.level} Risk
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{risk.detail}</p>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}

function EmptyTab({ message }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
      {message}
    </div>
  );
}
