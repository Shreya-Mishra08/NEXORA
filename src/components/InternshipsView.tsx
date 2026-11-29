import React, { useCallback, useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Kanban,
  Pencil,
  Plus,
  Search,
  Table as TableIcon,
  Trash2,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useApp } from '../context/AppContext';
import { ConfirmDialog } from './ConfirmDialog';
import type {
  Internship,
  InternshipStatus,
  PaginatedResponse,
  WorkMode,
} from '../types/skillorbit';

const STAGES: InternshipStatus[] = [
  'Saved',
  'Applied',
  'OA / Assessment',
  'Interview',
  'Offer',
  'Rejected',
];

const WORK_MODES: WorkMode[] = ['Remote', 'Hybrid', 'On-site'];

interface InternshipFormState {
  company: string;
  role: string;
  location: string;
  work_mode: WorkMode;
  stipend: string;
  applied_date: string;
  start_date: string;
  end_date: string;
  deadline: string;
  status: InternshipStatus;
  notes: string;
  job_url: string;
}

const EMPTY_FORM: InternshipFormState = {
  company: '',
  role: '',
  location: 'Remote',
  work_mode: 'Hybrid',
  stipend: '',
  applied_date: '',
  start_date: '',
  end_date: '',
  deadline: '',
  status: 'Applied',
  notes: '',
  job_url: '',
};

function statusTextColor(status: InternshipStatus): string {
  switch (status) {
    case 'Offer':
      return 'text-emerald-600 dark:text-emerald-400';
    case 'Interview':
      return 'text-cyan-600 dark:text-cyan-400';
    case 'OA / Assessment':
      return 'text-amber-600 dark:text-amber-400';
    case 'Rejected':
      return 'text-rose-600 dark:text-rose-400';
    case 'Applied':
      return 'text-blue-600 dark:text-blue-400';
    default:
      return 'text-slate-600 dark:text-slate-400';
  }
}

export function InternshipsView() {
  const { addToast, getDraft, setDraft, clearDraft } = useApp();
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [items, setItems] = useState<Internship[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Internship | null>(null);
  const [form, setForm] = useState<InternshipFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Internship | null>(null);
  const [deleting, setDeleting] = useState(false);

  const savedCreateDraft = getDraft<InternshipFormState>('internship-create');
  const hasSavedDraft = Boolean(
    savedCreateDraft &&
      (savedCreateDraft.company.trim() ||
        savedCreateDraft.role.trim() ||
        savedCreateDraft.notes.trim() ||
        savedCreateDraft.job_url.trim())
  );

  const fetchInternships = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(viewMode === 'kanban' ? 1 : page),
        pageSize: String(viewMode === 'kanban' ? 100 : 8),
      });
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter !== 'All') params.set('status', statusFilter);

      const res = await apiFetch<PaginatedResponse<Internship>>(`/api/internships?${params.toString()}`);
      setItems(res.items);
      setTotalPages(res.totalPages);
      setTotal(res.total);
    } catch (err) {
      addToast('error', 'Failed to load internships', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, viewMode, addToast]);

  useEffect(() => {
    fetchInternships();
  }, [fetchInternships]);

  const openCreateModal = (defaultStatus: InternshipStatus = 'Saved') => {
    setEditingItem(null);
    const draft = getDraft<InternshipFormState>('internship-create');
    if (draft && (draft.company || draft.role || draft.notes || draft.job_url)) {
      setForm(draft);
    } else {
      setForm({ ...EMPTY_FORM, status: defaultStatus });
    }
    setModalOpen(true);
  };

  const updateFormField = (patch: Partial<InternshipFormState>) => {
    setForm((prev) => {
      const next = { ...prev, ...patch };
      if (!editingItem) {
        setDraft('internship-create', next);
      }
      return next;
    });
  };

  const handleDiscardDraft = () => {
    clearDraft('internship-create');
    setForm({ ...EMPTY_FORM, status: 'Applied' });
    addToast('info', 'Draft discarded');
  };

  const openEditModal = (item: Internship) => {
    setEditingItem(item);
    setForm({
      company: item.company,
      role: item.role,
      location: item.location,
      work_mode: item.work_mode,
      stipend: item.stipend,
      applied_date: item.applied_date,
      start_date: item.start_date,
      end_date: item.end_date,
      deadline: item.deadline,
      status: item.status,
      notes: item.notes,
      job_url: item.job_url,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company.trim() || !form.role.trim()) {
      addToast('error', 'Validation error', 'Company and role are required.');
      return;
    }

    setSaving(true);
    try {
      if (editingItem) {
        await apiFetch(`/api/internships/${editingItem.id}`, {
          method: 'PATCH',
          body: JSON.stringify(form),
        });
        addToast('success', 'Internship updated', `${form.company} — ${form.role}`);
      } else {
        await apiFetch('/api/internships', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        clearDraft('internship-create');
        addToast('success', 'Internship added', `${form.company} — ${form.role}`);
      }
      setModalOpen(false);
      await fetchInternships();
    } catch (err) {
      addToast('error', 'Save failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (item: Internship, nextStatus: InternshipStatus) => {
    if (item.status === nextStatus) return;
    try {
      await apiFetch(`/api/internships/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setItems((prev) =>
        prev.map((row) => (row.id === item.id ? { ...row, status: nextStatus } : row))
      );
      addToast('success', `Moved to ${nextStatus}`, `${item.company} — ${item.role}`);
    } catch (err) {
      addToast('error', 'Could not update stage', err instanceof Error ? err.message : undefined);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/internships/${deleteTarget.id}`, { method: 'DELETE' });
      addToast('info', 'Internship deleted', `${deleteTarget.company} — ${deleteTarget.role}`);
      setDeleteTarget(null);
      await fetchInternships();
    } catch (err) {
      addToast('error', 'Delete failed', err instanceof Error ? err.message : undefined);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Internship Tracker
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
            {total} applications tracked across 6 pipeline stages
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search company or role..."
              className="pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#0B1215] text-xs text-slate-900 dark:text-slate-100 w-52 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by internship stage"
            className="px-3 py-2 rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#0B1215] text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            <option value="All">All Stages</option>
            {STAGES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <div className="flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-[#0B1215] border border-slate-300/60 dark:border-emerald-500/20">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'kanban'
                  ? 'bg-white dark:bg-emerald-500/15 text-slate-900 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              <span>Kanban</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-emerald-500/15 text-slate-900 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Table</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => openCreateModal('Applied')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_16px_rgba(16,185,129,0.25)] transition-all whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{hasSavedDraft ? 'Resume Internship Draft' : 'Add Internship'}</span>
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 animate-pulse">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-slate-200 dark:bg-emerald-950/30" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#0B1215] p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No internship records match your filter
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Add your target companies, application dates, stipends, and OA deadlines to manage your
            internship pipeline in one place.
          </p>
          <button
            type="button"
            onClick={() => openCreateModal('Saved')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log First Internship</span>
          </button>
        </div>
      ) : viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {STAGES.filter((s) => statusFilter === 'All' || statusFilter === s).map((stage) => {
            const stageItems = items.filter((i) => i.status === stage);
            return (
              <div
                key={stage}
                className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-4 flex flex-col gap-3"
              >
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-emerald-500/15">
                  <div className="flex items-center gap-2">
                    <h2 className={`text-xs font-semibold ${statusTextColor(stage)}`}>{stage}</h2>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      ({stageItems.length})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => openCreateModal(stage)}
                    aria-label={`Add internship to ${stage}`}
                    className="p-1 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {stageItems.length === 0 ? (
                  <p className="text-xs text-slate-400 dark:text-slate-500 py-6 text-center">
                    No applications in {stage}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {stageItems.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-200 dark:border-emerald-500/15 bg-slate-50/70 dark:bg-[#080E11] p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                              {item.company}
                            </p>
                            <p className="text-xs text-slate-600 dark:text-slate-300 truncate">
                              {item.role}
                            </p>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              aria-label={`Edit ${item.company}`}
                              className="p-1 rounded-md text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              aria-label={`Delete ${item.company}`}
                              className="p-1 rounded-md text-slate-400 hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>{item.location}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.work_mode}</span>
                          {item.stipend && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">{item.stipend}</span>
                            </>
                          )}
                        </div>

                        {item.notes && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                            {item.notes}
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/80 dark:border-emerald-500/15">
                          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {item.deadline ? `Due ${item.deadline}` : 'No deadline'}
                          </span>
                          <select
                            value={item.status}
                            onChange={(e) =>
                              handleStatusChange(item, e.target.value as InternshipStatus)
                            }
                            aria-label={`Change stage for ${item.company}`}
                            className="text-[11px] rounded-lg border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] px-2 py-1 text-slate-700 dark:text-slate-200 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500"
                          >
                            {STAGES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-emerald-500/15 text-[11px] font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-[#080E11]">
                  <th className="py-3 px-4">Company &amp; Role</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Stage</th>
                  <th className="py-3 px-4">Stipend</th>
                  <th className="py-3 px-4">Deadline</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-emerald-500/10 text-xs">
                {items.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-emerald-500/5 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{item.company}</p>
                      <p className="text-slate-500 dark:text-slate-400">{item.role}</p>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {item.location} · {item.work_mode}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={item.status}
                        onChange={(e) =>
                          handleStatusChange(item, e.target.value as InternshipStatus)
                        }
                        className={`rounded-lg border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#080E11] px-2 py-1 text-xs font-medium cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 ${statusTextColor(
                          item.status
                        )}`}
                      >
                        {STAGES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {item.stipend || '—'}
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {item.deadline || '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {item.job_url && (
                          <a
                            href={item.job_url}
                            target="_blank"
                            rel="noreferrer"
                            aria-label={`Open job posting for ${item.company}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-cyan-500"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          aria-label={`Edit ${item.company}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Delete ${item.company}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-emerald-500/15 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono tabular-nums">
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-emerald-500/20 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="p-1.5 rounded-lg border border-slate-200 dark:border-emerald-500/20 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 dark:border-emerald-500/25 bg-white dark:bg-[#0B1215] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-emerald-500/15">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                {editingItem ? 'Edit Internship' : 'Add New Internship'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {!editingItem && hasSavedDraft && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2 text-xs">
                  <span className="text-emerald-700 dark:text-emerald-300">
                    Unsaved draft preserved automatically.
                  </span>
                  <button
                    type="button"
                    onClick={handleDiscardDraft}
                    className="font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-500 cursor-pointer"
                  >
                    Discard draft
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Company *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.company}
                    onChange={(e) => updateFormField({ company: e.target.value })}
                    placeholder="e.g. Stripe"
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Role *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.role}
                    onChange={(e) => updateFormField({ role: e.target.value })}
                    placeholder="e.g. Backend Engineering Intern"
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => updateFormField({ location: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Work Mode
                  </label>
                  <select
                    value={form.work_mode}
                    onChange={(e) => updateFormField({ work_mode: e.target.value as WorkMode })}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {WORK_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Stage
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      updateFormField({ status: e.target.value as InternshipStatus })
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {STAGES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Stipend / Compensation
                  </label>
                  <input
                    type="text"
                    value={form.stipend}
                    onChange={(e) => updateFormField({ stipend: e.target.value })}
                    placeholder="e.g. ₹45,000 / mo"
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Applied Date
                  </label>
                  <input
                    type="date"
                    value={form.applied_date}
                    onChange={(e) => updateFormField({ applied_date: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Next Deadline
                  </label>
                  <input
                    type="date"
                    value={form.deadline}
                    onChange={(e) => updateFormField({ deadline: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Internship Start Date
                  </label>
                  <input
                    type="date"
                    value={form.start_date}
                    onChange={(e) => updateFormField({ start_date: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Job Posting URL
                  </label>
                  <input
                    type="url"
                    value={form.job_url}
                    onChange={(e) => updateFormField({ job_url: e.target.value })}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Interview / Application Notes
                </label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => updateFormField({ notes: e.target.value })}
                  placeholder="Key topics covered, recruiter contacts, OA notes..."
                  className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-emerald-500/25 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {editingItem ? 'Cancel' : 'Save & Close Draft'}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Create Internship'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete internship record?"
        description={
          deleteTarget
            ? `This will permanently remove ${deleteTarget.company} — ${deleteTarget.role} from your pipeline.`
            : ''
        }
        confirmLabel="Delete Internship"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
