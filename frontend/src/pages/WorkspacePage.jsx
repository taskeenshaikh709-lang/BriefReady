import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  FileText,
  FolderKanban,
  Loader2,
  MessageSquarePlus,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { briefReadyApi, extractErrorMessage } from '../services/api';
import { EXAMPLE_REQUESTS, PROJECT_TYPES } from '../utils/constants';
import ConfirmDialog from '../components/ConfirmDialog';

function StructuredAgentMessage({ text }) {
  const sections = [];
  let current = { heading: '', lines: [] };

  (text || '').split('\n').forEach((raw) => {
    const trimmed = raw.trim();
    if (trimmed.startsWith('#### ')) {
      if (current.heading || current.lines.length) sections.push(current);
      current = { heading: trimmed.slice(5), lines: [] };
    } else if (trimmed.startsWith('### ')) {
      if (current.heading || current.lines.length) sections.push(current);
      current = { heading: trimmed.slice(4), lines: [], isTitle: true };
    } else if (trimmed && trimmed !== '---') {
      current.lines.push(raw);
    }
  });
  if (current.heading || current.lines.length) sections.push(current);

  return (
    <div className="space-y-3 text-[15px] leading-relaxed text-[#171717]">
      {sections.map((sec, idx) => (
        <ExpandableSection key={idx} section={sec} />
      ))}
    </div>
  );
}

function ExpandableSection({ section }) {
  const [open, setOpen] = useState(true);

  if (section.isTitle || !section.heading) {
    return (
      <div>
        {section.heading && (
          <h3 className="font-display text-base font-semibold text-[#171717]">
            {section.heading}
          </h3>
        )}
        <div className="mt-1 space-y-1">
          {section.lines.map((line, i) => (
            <RichLine key={i} line={line} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-[#E8E8E8] bg-white">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between px-3.5 py-2.5 text-left"
      >
        <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#5267FF]">
          {section.heading}
        </span>
        {open ? (
          <ChevronDown className="h-4 w-4 text-[#777777]" />
        ) : (
          <ChevronRight className="h-4 w-4 text-[#777777]" />
        )}
      </button>
      {open && (
        <div className="space-y-1.5 border-t border-[#F0F0EE] px-3.5 py-3 text-[14px]">
          {section.lines.map((line, i) => (
            <RichLine key={i} line={line} />
          ))}
        </div>
      )}
    </div>
  );
}

function RichLine({ line }) {
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return (
    <p className="text-[#171717]">
      {parts.map((part, pIdx) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <strong key={pIdx} className="font-semibold text-[#111111]">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={pIdx}>{part}</span>
        )
      )}
    </p>
  );
}

export default function WorkspacePage({ showToast }) {
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [linkedProject, setLinkedProject] = useState(null);
  const [projectType, setProjectType] = useState('Custom Software');
  const [projectName, setProjectName] = useState('');
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [loadingList, setLoadingList] = useState(true);
  const [copiedId, setCopiedId] = useState(null);
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [contextOpen, setContextOpen] = useState(true);
  const bottomRef = useRef(null);

  const loadConversations = async () => {
    setLoadingList(true);
    try {
      const list = await briefReadyApi.getConversations();
      setConversations(list);
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConv?.messages?.length, sending]);

  const openConversation = async (id) => {
    try {
      const conv = await briefReadyApi.getConversation(id);
      setActiveConv(conv);
      setLinkedProject(conv.project || null);
      if (conv.project?.project_type) {
        setProjectType(conv.project.project_type);
      }
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    }
  };

  const startNewConversation = () => {
    setActiveConv(null);
    setLinkedProject(null);
    setProjectName('');
    setInput('');
  };

  const handleSend = async (customText) => {
    const text = (customText ?? input).trim();
    if (!text || sending) return;

    setSending(true);
    if (customText === undefined) setInput('');

    try {
      const res = await briefReadyApi.chat({
        message: text,
        conversation_id: activeConv?.id,
        project_id: linkedProject?.id,
        project_type: projectType,
        project_name: projectName.trim() || undefined,
      });
      setActiveConv(res.conversation);
      if (res.project) setLinkedProject(res.project);
      await loadConversations();
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
      if (customText === undefined) setInput(text);
    } finally {
      setSending(false);
    }
  };

  const handleRegenerate = async () => {
    if (!activeConv?.id || regenerating) return;
    setRegenerating(true);
    try {
      const updated = await briefReadyApi.regenerateConversation(activeConv.id);
      setActiveConv(updated);
      showToast?.('Response regenerated.', 'success');
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setRegenerating(false);
    }
  };

  const handleCopy = async (id, content) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
      showToast?.('Copied to clipboard.', 'success');
    } catch {
      showToast?.('Could not copy text.', 'error');
    }
  };

  const handleEditOriginal = () => {
    const firstUser = activeConv?.messages?.find((m) => m.role === 'user');
    if (firstUser) {
      setInput(firstUser.content);
      showToast?.('Loaded original request into the editor.', 'info');
    }
  };

  const handleRenameSubmit = async (id) => {
    if (!renameValue.trim()) return;
    try {
      await briefReadyApi.renameConversation(id, renameValue.trim());
      setRenamingId(null);
      await loadConversations();
      if (activeConv?.id === id) {
        setActiveConv((prev) => ({ ...prev, title: renameValue.trim() }));
      }
      showToast?.('Conversation renamed.', 'success');
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await briefReadyApi.deleteConversation(deleteTarget.id);
      if (activeConv?.id === deleteTarget.id) {
        startNewConversation();
      }
      setDeleteTarget(null);
      await loadConversations();
      showToast?.('Conversation deleted.', 'success');
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    }
  };

  const handleExportPdf = async () => {
    if (!linkedProject) return;
    try {
      await briefReadyApi.exportBriefPdf(
        linkedProject.id,
        `BriefReady_${linkedProject.project_name.replace(/\s+/g, '_')}.pdf`
      );
      showToast?.('PDF exported successfully.', 'success');
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    }
  };

  const lastAssistant = [...(activeConv?.messages || [])]
    .reverse()
    .find((m) => m.role === 'assistant');
  const followUps = lastAssistant?.metadata?.follow_up_suggestions || [];

  return (
    <div className="flex h-[calc(100vh-4rem)] w-full overflow-hidden bg-white">
      {/* Left Conversation History Drawer */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E8E8E8] bg-[#FAFAFA] p-3.5 md:flex">
        <button
          type="button"
          onClick={startNewConversation}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-[#171717] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#5267FF]"
        >
          <MessageSquarePlus className="h-4 w-4" />
          New Conversation
        </button>

        <p className="mt-5 px-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#777777]">
          Recent Conversations
        </p>

        <div className="mt-2 flex-1 space-y-1 overflow-y-auto pr-1">
          {loadingList ? (
            <p className="py-6 text-center text-xs text-[#777777]">Loading...</p>
          ) : conversations.length === 0 ? (
            <p className="px-2 py-4 text-xs text-[#777777]">
              No saved conversations yet.
            </p>
          ) : (
            conversations.map((conv) => (
              <div
                key={conv.id}
                className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-[13px] transition-colors ${
                  activeConv?.id === conv.id
                    ? 'bg-[#D7E4FF]/70 font-semibold text-[#171717]'
                    : 'text-[#454545] hover:bg-[#EFEFED] hover:text-[#171717]'
                }`}
              >
                {renamingId === conv.id ? (
                  <input
                    type="text"
                    value={renameValue}
                    onChange={(e) => setRenameValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit(conv.id)}
                    onBlur={() => handleRenameSubmit(conv.id)}
                    autoFocus
                    className="w-full rounded border border-[#171717] bg-white px-2 py-0.5 text-xs focus:outline-none"
                  />
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => openConversation(conv.id)}
                      className="flex-1 truncate text-left"
                    >
                      {conv.title}
                    </button>
                    <div className="ml-1 hidden items-center gap-1 group-hover:flex">
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(conv.id);
                          setRenameValue(conv.title);
                        }}
                        aria-label="Rename conversation"
                        className="rounded p-1 hover:bg-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(conv)}
                        aria-label="Delete conversation"
                        className="rounded p-1 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))
          )}
        </div>
      </aside>

      {/* Central Workspace (Majority of Screen Width) */}
      <section className="flex min-w-0 flex-1 flex-col bg-white">
        {/* AI Assistant Header */}
        <div className="flex items-center justify-between border-b border-[#E8E8E8] px-6 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#171717] text-white">
              <Bot className="h-4 w-4" />
            </div>
            <div>
              <h2 className="font-display text-[16px] font-semibold text-[#171717]">
                BriefReady AI
              </h2>
              <p className="text-xs text-[#777777]">
                Requirement Engineering Assistant • Evidence-Grounded
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeConv && (
              <>
                <button
                  type="button"
                  onClick={handleEditOriginal}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E8E8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#171717] hover:bg-[#F5F5F3]"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Request
                </button>
                <button
                  type="button"
                  onClick={handleRegenerate}
                  disabled={regenerating}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E8E8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#171717] hover:bg-[#F5F5F3] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${regenerating ? 'animate-spin' : ''}`} />
                  Regenerate
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setContextOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E8E8E8] bg-[#F5F5F3] px-3.5 py-1.5 text-xs font-semibold text-[#171717] hover:bg-[#EAEAE6]"
              title={contextOpen ? 'Collapse Context Panel' : 'Open Context Panel'}
            >
              {contextOpen ? (
                <PanelRightClose className="h-4 w-4" />
              ) : (
                <PanelRightOpen className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">Context</span>
            </button>
          </div>
        </div>

        {/* Conversation History */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-6 sm:px-10">
          {!activeConv?.messages?.length ? (
            <div className="mx-auto flex h-full max-w-2xl flex-col items-center justify-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D7E4FF] text-[#171717]">
                <Sparkles className="h-6 w-6" />
              </div>
              <h3 className="mt-5 font-display text-2xl font-semibold text-[#171717]">
                Paste a client request to start analysing
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-[#454545]">
                BriefReady AI extracts confirmed requirements, flags vague language, detects
                conflicts, and prepares client clarification questions without inventing scope.
              </p>

              <div className="mt-7 grid w-full gap-3 sm:grid-cols-2">
                {EXAMPLE_REQUESTS.slice(0, 2).map((ex) => (
                  <button
                    key={ex.project_name}
                    type="button"
                    onClick={() => {
                      setProjectName(ex.project_name);
                      setProjectType(ex.project_type);
                      setInput(`Analyse this client request: ${ex.client_request}`);
                    }}
                    className="rounded-2xl border border-[#E8E8E8] bg-[#F5F5F3] p-4 text-left transition-all hover:border-[#171717] hover:bg-white"
                  >
                    <p className="font-display text-sm font-semibold text-[#171717]">
                      {ex.project_name}
                    </p>
                    <p className="mt-1 text-xs text-[#777777]">{ex.project_type}</p>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="mx-auto max-w-4xl space-y-5">
              {activeConv.messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex gap-3.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#171717] text-white">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}
                  <div
                    className={`max-w-[85%] rounded-2xl px-5 py-4 ${
                      msg.role === 'user'
                        ? 'bg-[#171717] text-white'
                        : 'border border-[#E8E8E8] bg-[#F5F5F3]'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <p className="whitespace-pre-wrap text-[15px] leading-relaxed">
                        {msg.content}
                      </p>
                    ) : (
                      <>
                        <StructuredAgentMessage text={msg.content} />
                        <div className="mt-4 flex items-center justify-between border-t border-[#E0E0DE] pt-2.5 text-xs text-[#777777]">
                          <span>
                            {msg.metadata?.analysis_source === 'hybrid_llm'
                              ? 'Hybrid Local ML + Optional LLM'
                              : 'Local ML/NLP Engine'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(msg.id, msg.content)}
                            className="inline-flex items-center gap-1 font-medium text-[#454545] hover:text-[#171717]"
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            {copiedId === msg.id ? 'Copied' : 'Copy'}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                  {msg.role === 'user' && (
                    <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#D7E4FF] text-[#171717]">
                      <UserIcon className="h-4 w-4" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {sending && (
            <div className="mx-auto flex max-w-4xl items-center gap-2.5 text-sm text-[#454545]">
              <Loader2 className="h-4 w-4 animate-spin text-[#5267FF]" />
              BriefReady AI is analysing requirements...
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Follow-up Chips */}
        {followUps.length > 0 && (
          <div className="flex flex-wrap gap-2 border-t border-[#F0F0EE] bg-[#FAFAFA] px-6 py-2.5">
            {followUps.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleSend(q)}
                className="rounded-full border border-[#E8E8E8] bg-white px-3.5 py-1.5 text-xs font-medium text-[#454545] transition-colors hover:border-[#171717] hover:text-[#171717]"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <div className="border-t border-[#E8E8E8] bg-white px-6 py-4">
          <div className="mx-auto max-w-4xl">
            {!activeConv && (
              <div className="mb-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Project name (optional)"
                  className="rounded-xl border border-[#E8E8E8] bg-[#F5F5F3] px-3.5 py-2 text-sm text-[#171717] focus:border-[#171717] focus:bg-white focus:outline-none"
                />
                <select
                  value={projectType}
                  onChange={(e) => setProjectType(e.target.value)}
                  className="rounded-xl border border-[#E8E8E8] bg-[#F5F5F3] px-3.5 py-2 text-sm text-[#171717] focus:border-[#171717] focus:bg-white focus:outline-none"
                >
                  {PROJECT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex items-end gap-3">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Paste a client request or ask a follow-up question..."
                className="flex-1 resize-none rounded-2xl border border-[#E8E8E8] bg-[#F5F5F3] px-4 py-3 text-[15px] text-[#171717] placeholder-[#777777] focus:border-[#171717] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                disabled={sending || !input.trim()}
                onClick={() => handleSend()}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#171717] text-white transition-colors hover:bg-[#5267FF] disabled:opacity-40"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Collapsible Right Context Panel */}
      {contextOpen && (
        <aside className="hidden w-80 shrink-0 flex-col justify-between border-l border-[#E8E8E8] bg-[#FAFAFA] p-5 xl:flex">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#777777]">
              Project Context
            </p>
            {linkedProject ? (
              <div className="mt-4 space-y-5">
                <div>
                  <p className="font-display text-base font-semibold text-[#171717]">
                    {linkedProject.project_name}
                  </p>
                  <span className="mt-1.5 inline-block rounded-full bg-[#D7E4FF] px-3 py-0.5 text-xs font-semibold text-[#171717]">
                    {linkedProject.project_type}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl border border-[#E8E8E8] bg-[#DDE9DF]/60 p-3">
                    <p className="font-display text-xl font-bold text-[#171717]">
                      {linkedProject.counts?.confirmed ?? 0}
                    </p>
                    <p className="text-xs text-[#454545]">Confirmed</p>
                  </div>
                  <div className="rounded-2xl border border-[#E8E8E8] bg-[#E8DDAF]/60 p-3">
                    <p className="font-display text-xl font-bold text-[#171717]">
                      {linkedProject.counts?.unclear ?? 0}
                    </p>
                    <p className="text-xs text-[#454545]">Unclear</p>
                  </div>
                  <div className="rounded-2xl border border-[#E8E8E8] bg-white p-3">
                    <p className="font-display text-xl font-bold text-[#171717]">
                      {linkedProject.counts?.missing ?? 0}
                    </p>
                    <p className="text-xs text-[#454545]">Missing</p>
                  </div>
                  <div className="rounded-2xl bg-[#171717] p-3 text-white">
                    <p className="font-display text-xl font-bold">
                      {linkedProject.counts?.conflicts ?? 0}
                    </p>
                    <p className="text-xs text-[#D4D4D4]">Conflicts</p>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <Link
                    to={`/projects/${linkedProject.id}/analysis`}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-[#E8E8E8] bg-white px-4 py-2.5 text-xs font-semibold text-[#171717] hover:border-[#171717]"
                  >
                    <FolderKanban className="h-3.5 w-3.5" />
                    Full Analysis Report
                  </Link>
                  <Link
                    to={`/projects/${linkedProject.id}/brief`}
                    className="flex w-full items-center justify-center gap-2 rounded-full border border-[#E8E8E8] bg-white px-4 py-2.5 text-xs font-semibold text-[#171717] hover:border-[#171717]"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Open Project Brief
                  </Link>
                  <button
                    type="button"
                    onClick={handleExportPdf}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-[#171717] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#5267FF]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export Brief PDF
                  </button>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-[#777777]">
                Start a conversation by pasting a client request. BriefReady will automatically link
                a project and summarize confirmed, unclear, missing, and conflicting requirements.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-[#E8E8E8] bg-white p-4 text-xs leading-relaxed text-[#454545]">
            <p className="font-semibold text-[#171717]">Evidence-First Guarantee</p>
            <p className="mt-1">
              Every requirement is anchored to exact quotes from the client message. Unspecified
              items are flagged for confirmation, never assumed.
            </p>
          </div>
        </aside>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Conversation?"
        message={`Delete "${deleteTarget?.title || ''}" from your conversation history?`}
        confirmLabel="Delete"
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
