import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Eraser, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { briefReadyApi, extractErrorMessage } from '../services/api';
import { EXAMPLE_REQUESTS, PROJECT_TYPES } from '../utils/constants';
import { PrimaryButton, SecondaryButton, SurfaceCard } from '../components/ui';

export default function NewAnalysisPage({ showToast }) {
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = location.state?.prefill || null;

  const [projectName, setProjectName] = useState(prefill?.project_name || '');
  const [projectType, setProjectType] = useState(prefill?.project_type || PROJECT_TYPES[0]);
  const [projectDescription, setProjectDescription] = useState(prefill?.project_description || '');
  const [clientRequest, setClientRequest] = useState(prefill?.client_request || '');
  const [exampleIdx, setExampleIdx] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (prefill) {
      setProjectName(prefill.project_name || '');
      setProjectType(prefill.project_type || PROJECT_TYPES[0]);
      setProjectDescription(prefill.project_description || '');
      setClientRequest(prefill.client_request || '');
    }
  }, [prefill]);

  const handleLoadExample = () => {
    const sample = EXAMPLE_REQUESTS[exampleIdx % EXAMPLE_REQUESTS.length];
    setProjectName(sample.project_name);
    setProjectType(sample.project_type);
    setProjectDescription(sample.project_description);
    setClientRequest(sample.client_request);
    setExampleIdx((prev) => prev + 1);
    setError('');
    showToast?.(`Loaded example: ${sample.project_name}`, 'success');
  };

  const handleClear = () => {
    setProjectName('');
    setProjectType(PROJECT_TYPES[0]);
    setProjectDescription('');
    setClientRequest('');
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedName = projectName.trim();
    const trimmedRequest = clientRequest.trim();

    if (!trimmedName) {
      setError('Please enter a project name.');
      return;
    }
    if (!trimmedRequest || trimmedRequest.length < 10) {
      setError('Please paste a client request of at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const project = await briefReadyApi.analyze({
        project_name: trimmedName,
        project_type: projectType,
        project_description: projectDescription.trim(),
        client_request: trimmedRequest,
        project_id: prefill?.project_id,
      });
      showToast?.('Requirement analysis completed.', 'success');
      navigate(`/projects/${project.id}/analysis`);
    } catch (err) {
      const msg = extractErrorMessage(err);
      setError(msg);
      showToast?.(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <SurfaceCard className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#F0F0EE] pb-6">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#777777]">
              [REQUIREMENT EXTRACTION]
            </p>
            <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-[#171717]">
              Analyze Client Request
            </h2>
            <p className="mt-1 text-xs text-[#777777]">
              Paste an unstructured client message to extract confirmed requirements, ambiguities,
              conflicts, and missing domain details.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <SecondaryButton onClick={handleLoadExample}>
              <Wand2 className="h-3.5 w-3.5" />
              Example Request
            </SecondaryButton>
            <SecondaryButton onClick={handleClear}>
              <Eraser className="h-3.5 w-3.5" />
              Clear
            </SecondaryButton>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#171717]">
                Project Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g., UrbanWear Storefront"
                className="mt-1.5 w-full rounded-xl border border-[#E8E8E8] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#171717] placeholder-[#999999] focus:border-[#111111] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#171717]">
                Project Type <span className="text-rose-500">*</span>
              </label>
              <select
                value={projectType}
                onChange={(e) => setProjectType(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#E8E8E8] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#171717] focus:border-[#111111] focus:bg-white focus:outline-none"
              >
                {PROJECT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#171717]">
              Optional Project Description
            </label>
            <input
              type="text"
              value={projectDescription}
              onChange={(e) => setProjectDescription(e.target.value)}
              placeholder="Short internal context (optional)"
              className="mt-1.5 w-full rounded-xl border border-[#E8E8E8] bg-[#FAFAFA] px-3.5 py-2.5 text-sm text-[#171717] placeholder-[#999999] focus:border-[#111111] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="block text-xs font-semibold text-[#171717]">
                Client Request / Conversation <span className="text-rose-500">*</span>
              </label>
              <span className="font-mono text-[11px] text-[#777777]">
                {clientRequest.length} / 20,000 chars
              </span>
            </div>
            <textarea
              rows={8}
              value={clientRequest}
              onChange={(e) => setClientRequest(e.target.value)}
              placeholder="Paste the raw email, Slack/WhatsApp message, or discovery call notes here..."
              className="mt-1.5 w-full rounded-2xl border border-[#E8E8E8] bg-[#FAFAFA] p-4 text-sm leading-relaxed text-[#171717] placeholder-[#999999] focus:border-[#111111] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <PrimaryButton type="submit" disabled={submitting} className="px-7 py-3">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Analysing...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  Run Requirement Analysis
                </>
              )}
            </PrimaryButton>
          </div>
        </form>
      </SurfaceCard>
    </div>
  );
}
