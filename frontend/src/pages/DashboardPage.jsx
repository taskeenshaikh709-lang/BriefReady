import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  FileCheck2,
  FilePlus2,
  FolderKanban,
  HelpCircle,
  MessageSquare,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { briefReadyApi, extractErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import { EditorialEmptyState, PrimaryButton, SecondaryButton, StatusPill, SurfaceCard } from '../components/ui';

export default function DashboardPage({ showToast }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [projects, setProjects] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    Promise.all([
      briefReadyApi.getDashboardStats(),
      briefReadyApi.getProjects().catch(() => []),
      briefReadyApi.getConversations().catch(() => []),
    ])
      .then(([dashData, projList, convList]) => {
        if (mounted) {
          setStats(dashData);
          setProjects(projList || []);
          setConversations(convList || []);
          setError('');
        }
      })
      .catch((err) => {
        if (mounted) {
          const msg = extractErrorMessage(err);
          setError(msg);
          showToast?.(msg, 'error');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading live dashboard statistics..." />;

  if (error && !stats) {
    return (
      <SurfaceCard className="border-rose-200 bg-rose-50/70 p-6 text-rose-800">
        <h2 className="text-base font-semibold">Unable to load dashboard</h2>
        <p className="mt-1 text-sm">{error}</p>
      </SurfaceCard>
    );
  }

  const completedBriefsCount = projects.filter((p) => p.has_brief).length;
  const recentProjects = stats?.recent_projects || [];
  const recentActivity = stats?.recent_activity || [];

  const chartData = [
    { name: 'Confirmed', count: stats?.confirmed_requirements ?? 0, fill: '#5267FF' },
    { name: 'Unclear', count: stats?.unclear_requirements ?? 0, fill: '#171717' },
    { name: 'Missing', count: stats?.missing_information ?? 0, fill: '#9CA3AF' },
  ];

  return (
    <div className="w-full space-y-6">
      {/* Top Overview Strip */}
      <div className="flex flex-col justify-between gap-5 rounded-3xl border border-[#E8E8E8] bg-white p-6 sm:flex-row sm:items-center sm:p-8">
        <div>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#5267FF]">
            WORKSPACE • @{user?.username || 'member'}
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-semibold tracking-tight text-[#171717] sm:text-3xl">
            Welcome back, {user?.full_name}
          </h2>
          <p className="mt-1 text-[15px] text-[#454545]">
            Track requirement clarity, active projects, and recent AI conversations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SecondaryButton onClick={() => navigate('/workspace')} className="px-5 py-3 text-sm">
            <Bot className="h-4 w-4" />
            AI Workspace
          </SecondaryButton>
          <PrimaryButton onClick={() => navigate('/new-analysis')} className="px-5 py-3 text-sm">
            <FilePlus2 className="h-4 w-4" />
            New Analysis
          </PrimaryButton>
        </div>
      </div>

      {/* Varied Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <div className="rounded-2xl bg-[#171717] p-5 text-white">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#D4D4D4]">Total Projects</span>
            <FolderKanban className="h-4 w-4 text-[#D7E4FF]" />
          </div>
          <p className="mt-4 font-display text-3xl font-bold">{stats?.total_projects ?? 0}</p>
        </div>

        <div className="rounded-2xl bg-[#D7E4FF] p-5 text-[#171717]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#454545]">Total Analyses</span>
            <Activity className="h-4 w-4 text-[#171717]" />
          </div>
          <p className="mt-4 font-display text-3xl font-bold">{stats?.total_analyses ?? 0}</p>
        </div>

        <div className="rounded-2xl bg-[#DDE9DF] p-5 text-[#171717]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#454545]">Completed Briefs</span>
            <FileCheck2 className="h-4 w-4 text-[#171717]" />
          </div>
          <p className="mt-4 font-display text-3xl font-bold">{completedBriefsCount}</p>
        </div>

        <div className="rounded-2xl border border-[#E8E8E8] bg-white p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#454545]">Confirmed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-4 font-display text-3xl font-bold text-[#171717]">
            {stats?.confirmed_requirements ?? 0}
          </p>
        </div>

        <div className="rounded-2xl bg-[#E8DDAF]/70 p-5 text-[#171717]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#454545]">Unclear</span>
            <AlertTriangle className="h-4 w-4 text-amber-700" />
          </div>
          <p className="mt-4 font-display text-3xl font-bold">
            {stats?.unclear_requirements ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E8E8E8] bg-[#F0F0EE] p-5 text-[#171717]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#454545]">Missing Info</span>
            <HelpCircle className="h-4 w-4 text-[#454545]" />
          </div>
          <p className="mt-4 font-display text-3xl font-bold">
            {stats?.missing_information ?? 0}
          </p>
        </div>
      </div>

      {/* Main Content Grid: Chart + Recent Projects */}
      <div className="grid gap-6 lg:grid-cols-12">
        <SurfaceCard className="p-6 lg:col-span-5">
          <h3 className="font-display text-lg font-semibold text-[#171717]">
            Requirement Classification Breakdown
          </h3>
          <p className="mt-1 text-sm text-[#777777]">
            Real-time counts aggregated from your analyzed projects
          </p>

          <div className="mt-6 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFEFED" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#454545', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: '#777777', fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip
                  cursor={{ fill: '#F5F5F3' }}
                  contentStyle={{
                    borderRadius: '12px',
                    border: '1px solid #E8E8E8',
                    fontSize: '13px',
                  }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]} barSize={46}>
                  {chartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#171717]">
                Recent Projects
              </h3>
              <p className="mt-0.5 text-sm text-[#777777]">
                Your latest analyzed client requirements
              </p>
            </div>
            <Link
              to="/projects"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#5267FF] hover:underline"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {recentProjects.length === 0 ? (
            <EditorialEmptyState
              icon={FolderKanban}
              title="No projects analyzed yet"
              description="Submit a client request in New Analysis or start a conversation in the AI Workspace."
              action={
                <PrimaryButton onClick={() => navigate('/new-analysis')}>
                  Create First Analysis
                </PrimaryButton>
              }
            />
          ) : (
            <div className="divide-y divide-[#F0F0EE]">
              {recentProjects.map((proj) => (
                <div
                  key={proj.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-4 first:pt-1 last:pb-1"
                >
                  <div>
                    <Link
                      to={`/projects/${proj.id}/analysis`}
                      className="text-[15px] font-semibold text-[#171717] hover:text-[#5267FF]"
                    >
                      {proj.project_name}
                    </Link>
                    <p className="mt-0.5 text-xs text-[#777777]">
                      {proj.project_type} • {proj.counts?.confirmed ?? 0} confirmed,{' '}
                      {proj.counts?.unclear ?? 0} unclear, {proj.counts?.missing ?? 0} missing
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusPill tone={proj.has_brief ? 'confirmed' : 'neutral'}>
                      {proj.has_brief ? 'Brief Ready' : proj.analysis_status}
                    </StatusPill>
                    <SecondaryButton
                      className="px-4 py-1.5 text-xs"
                      onClick={() => navigate(`/projects/${proj.id}/analysis`)}
                    >
                      Open
                    </SecondaryButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>

      {/* Bottom Grid: Recent Activity + Recent Conversations */}
      <div className="grid gap-6 lg:grid-cols-12">
        <SurfaceCard className="p-6 lg:col-span-6">
          <h3 className="font-display text-lg font-semibold text-[#171717]">Project Activity</h3>
          <p className="mt-0.5 text-sm text-[#777777]">Latest requirement analysis runs</p>
          {recentActivity.length === 0 ? (
            <p className="mt-4 text-sm text-[#777777]">No analysis activity recorded yet.</p>
          ) : (
            <div className="mt-4 space-y-2.5">
              {recentActivity.map((act) => (
                <button
                  key={act.analysis_id}
                  type="button"
                  onClick={() => navigate(`/projects/${act.project_id}/analysis`)}
                  className="flex w-full items-center justify-between rounded-2xl border border-[#E8E8E8] bg-[#FAFAFA] px-4 py-3 text-left transition-colors hover:bg-white"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#171717]">{act.project_name}</p>
                    <p className="text-xs text-[#777777]">{act.project_type}</p>
                  </div>
                  <span className="font-mono text-xs text-[#454545]">
                    {act.confirmed_count}C / {act.unclear_count}U / {act.missing_count}M
                  </span>
                </button>
              ))}
            </div>
          )}
        </SurfaceCard>

        <SurfaceCard className="p-6 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#171717]">
                Recent AI Conversations
              </h3>
              <p className="mt-0.5 text-sm text-[#777777]">
                Multi-turn sessions in your AI Workspace
              </p>
            </div>
            <Link
              to="/workspace"
              className="inline-flex items-center gap-1 text-sm font-semibold text-[#5267FF] hover:underline"
            >
              Open Workspace <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {conversations.length === 0 ? (
            <p className="text-sm text-[#777777]">
              No conversations yet. Open the AI Workspace to paste a client message.
            </p>
          ) : (
            <div className="space-y-2.5">
              {conversations.slice(0, 4).map((conv) => (
                <button
                  key={conv.id}
                  type="button"
                  onClick={() => navigate('/workspace')}
                  className="flex w-full items-center justify-between rounded-2xl border border-[#E8E8E8] bg-[#FAFAFA] px-4 py-3 text-left transition-colors hover:bg-white"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <MessageSquare className="h-4 w-4 shrink-0 text-[#5267FF]" />
                    <span className="truncate text-sm font-semibold text-[#171717]">
                      {conv.title}
                    </span>
                  </div>
                  <span className="text-xs text-[#777777]">
                    {conv.message_count ?? 0} msg(s)
                  </span>
                </button>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
