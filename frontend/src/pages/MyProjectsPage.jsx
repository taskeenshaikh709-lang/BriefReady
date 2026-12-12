import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit2, Eye, FilePlus2, FileText, FolderOpen, Search, Trash2, X } from 'lucide-react';
import { briefReadyApi, extractErrorMessage } from '../services/api';
import { PROJECT_TYPES } from '../utils/constants';
import ConfirmDialog from '../components/ConfirmDialog';
import LoadingSpinner from '../components/LoadingSpinner';
import {
  EditorialEmptyState,
  PrimaryButton,
  SecondaryButton,
  StatusPill,
  SurfaceCard,
} from '../components/ui';

export default function MyProjectsPage({ showToast }) {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [sortBy, setSortBy] = useState('updated_desc');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editName, setEditName] = useState('');
  const [editType, setEditType] = useState(PROJECT_TYPES[0]);
  const [editDesc, setEditDesc] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const data = await briefReadyApi.getProjects({
        search: search.trim() || undefined,
        project_type: filterType !== 'all' ? filterType : undefined,
        sort: sortBy,
      });
      setProjects(data);
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProjects();
    }, 200);
    return () => clearTimeout(timer);
  }, [search, filterType, sortBy]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await briefReadyApi.deleteProject(deleteTarget.id);
      setProjects((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast?.('Project deleted.', 'success');
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const openEditModal = (project) => {
    setEditTarget(project);
    setEditName(project.project_name);
    setEditType(project.project_type);
    setEditDesc(project.project_description || '');
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editTarget || !editName.trim()) return;
    setSavingEdit(true);
    try {
      await briefReadyApi.updateProject(editTarget.id, {
        project_name: editName.trim(),
        project_type: editType,
        project_description: editDesc.trim(),
      });
      setEditTarget(null);
      await fetchProjects();
      showToast?.('Project updated.', 'success');
    } catch (err) {
      showToast?.(extractErrorMessage(err), 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="w-full space-y-6">
      <SurfaceCard className="flex flex-wrap items-center justify-between gap-4 p-5">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-[#777777]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="w-full rounded-full border border-[#E8E8E8] bg-[#FAFAFA] py-2 pl-9 pr-4 text-xs text-[#171717] placeholder-[#999999] focus:border-[#111111] focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="rounded-full border border-[#E8E8E8] bg-[#FAFAFA] px-4 py-2 text-xs text-[#171717] focus:border-[#111111] focus:outline-none"
          >
            <option value="all">All Project Types</option>
            {PROJECT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-full border border-[#E8E8E8] bg-[#FAFAFA] px-4 py-2 text-xs text-[#171717] focus:border-[#111111] focus:outline-none"
          >
            <option value="updated_desc">Recently Updated</option>
            <option value="created_desc">Newest First</option>
            <option value="name_asc">Name (A–Z)</option>
          </select>
        </div>

        <PrimaryButton onClick={() => navigate('/new-analysis')}>
          <FilePlus2 className="h-3.5 w-3.5" />
          New Analysis
        </PrimaryButton>
      </SurfaceCard>

      {loading ? (
        <LoadingSpinner label="Loading your projects..." />
      ) : projects.length === 0 ? (
        <EditorialEmptyState
          icon={FolderOpen}
          title="No projects found"
          description="Create a new requirement analysis or adjust your search filters."
          action={
            <PrimaryButton onClick={() => navigate('/new-analysis')}>
              Start New Analysis
            </PrimaryButton>
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((proj) => (
            <SurfaceCard key={proj.id} hover className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <StatusPill tone={proj.has_brief ? 'confirmed' : 'neutral'}>
                    {proj.has_brief ? 'Brief Ready' : proj.analysis_status}
                  </StatusPill>
                  <span className="font-mono text-[10px] text-[#777777]">
                    {proj.updated_at ? new Date(proj.updated_at).toLocaleDateString() : ''}
                  </span>
                </div>

                <h3 className="mt-3 font-display text-base font-semibold text-[#171717]">
                  {proj.project_name}
                </h3>
                <p className="mt-0.5 text-xs text-[#777777]">{proj.project_type}</p>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[#F0F0EE] bg-[#FAFAFA] p-2.5 text-center">
                  <div>
                    <p className="font-display text-sm font-semibold text-[#171717]">
                      {proj.counts?.confirmed ?? 0}
                    </p>
                    <p className="text-[10px] text-[#777777]">Confirmed</p>
                  </div>
                  <div>
                    <p className="font-display text-sm font-semibold text-[#171717]">
                      {proj.counts?.unclear ?? 0}
                    </p>
                    <p className="text-[10px] text-[#777777]">Unclear</p>
                  </div>
                  <div>
                    <p className="font-display text-sm font-semibold text-[#171717]">
                      {proj.counts?.missing ?? 0}
                    </p>
                    <p className="text-[10px] text-[#777777]">Missing</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between gap-2 border-t border-[#F0F0EE] pt-3.5">
                <div className="flex items-center gap-1.5">
                  <SecondaryButton
                    className="px-3 py-1.5 text-[11px]"
                    onClick={() => navigate(`/projects/${proj.id}/analysis`)}
                  >
                    <Eye className="h-3 w-3" />
                    Analysis
                  </SecondaryButton>
                  <SecondaryButton
                    className="px-3 py-1.5 text-[11px]"
                    onClick={() => navigate(`/projects/${proj.id}/brief`)}
                  >
                    <FileText className="h-3 w-3" />
                    Brief
                  </SecondaryButton>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEditModal(proj)}
                    className="rounded-full p-1.5 text-[#777777] hover:bg-[#F5F5F3] hover:text-[#171717]"
                    title="Edit project"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(proj)}
                    className="rounded-full p-1.5 text-rose-500 hover:bg-rose-50"
                    title="Delete project"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}

      {/* Edit Modal */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl border border-[#E8E8E8] bg-white p-6 shadow-editorial">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#171717]">Edit Project</h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-full p-1 text-[#777777] hover:bg-[#F5F5F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#171717]">Project Name</label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E8E8E8] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171717]">Project Type</label>
                <select
                  value={editType}
                  onChange={(e) => setEditType(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E8E8E8] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                >
                  {PROJECT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#171717]">Description</label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#E8E8E8] px-3 py-2 text-sm focus:border-[#111111] focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <SecondaryButton onClick={() => setEditTarget(null)}>Cancel</SecondaryButton>
                <PrimaryButton type="submit" disabled={savingEdit}>
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </PrimaryButton>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project?"
        message={`Permanently delete "${deleteTarget?.project_name || ''}" and its analyses?`}
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
