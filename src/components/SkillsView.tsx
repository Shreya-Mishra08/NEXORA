import React, { useCallback, useEffect, useState } from 'react';
import { Check, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiFetch } from '../lib/api';
import { useApp } from '../context/AppContext';
import { ConfirmDialog } from './ConfirmDialog';
import type { Skill, SkillCategory, SkillLevel } from '../types/skillorbit';

const CATEGORIES: ('All' | SkillCategory)[] = [
  'All',
  'Frontend',
  'Backend',
  'AI / ML',
  'Database',
  'Cloud & DevOps',
  'Core CS',
];

const DOMAIN_CATEGORIES: SkillCategory[] = [
  'Frontend',
  'Backend',
  'AI / ML',
  'Database',
  'Cloud & DevOps',
  'Core CS',
];

const LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

interface SkillDraftState {
  name: string;
  category: SkillCategory;
  level: SkillLevel;
  progress: number;
  notes: string;
}

const EMPTY_SKILL_DRAFT: SkillDraftState = {
  name: '',
  category: 'Backend',
  level: 'Intermediate',
  progress: 50,
  notes: '',
};

export function SkillsView() {
  const { addToast, theme, getDraft, setDraft, clearDraft } = useApp();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<'All' | SkillCategory>('All');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const savedDraft = getDraft<SkillDraftState>('skill-create');
  const [draftForm, setDraftForm] = useState<SkillDraftState>(savedDraft ?? EMPTY_SKILL_DRAFT);
  const [saving, setSaving] = useState(false);

  // Inline Edit state
  const [editingSkillId, setEditingSkillId] = useState<number | null>(null);
  const [inlineName, setInlineName] = useState('');
  const [inlineCategory, setInlineCategory] = useState<SkillCategory>('Backend');
  const [inlineNotes, setInlineNotes] = useState('');
  const [savingInline, setSavingInline] = useState(false);

  // Delete confirmation state
  const [deleteTarget, setDeleteTarget] = useState<Skill | null>(null);
  const [deleting, setDeleting] = useState(false);

  const hasSavedDraft = Boolean(
    savedDraft && (savedDraft.name.trim() || savedDraft.notes.trim())
  );

  const updateDraftForm = (patch: Partial<SkillDraftState>) => {
    setDraftForm((prev) => {
      const next = { ...prev, ...patch };
      setDraft('skill-create', next);
      return next;
    });
  };

  const handleDiscardDraft = () => {
    clearDraft('skill-create');
    setDraftForm(EMPTY_SKILL_DRAFT);
    addToast('info', 'Skill draft discarded');
  };

  const loadSkills = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (categoryFilter !== 'All') params.set('category', categoryFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiFetch<{ items: Skill[] }>(`/api/skills?${params.toString()}`);
      setSkills(res.items);
    } catch (err) {
      addToast('error', 'Failed to load skills', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, search, addToast]);

  useEffect(() => {
    loadSkills();
  }, [loadSkills]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftForm.name.trim()) {
      addToast('error', 'Skill name is required');
      return;
    }
    setSaving(true);
    try {
      await apiFetch('/api/skills', {
        method: 'POST',
        body: JSON.stringify({
          name: draftForm.name.trim(),
          category: draftForm.category,
          level: draftForm.level,
          progress: draftForm.progress,
          notes: draftForm.notes.trim(),
        }),
      });
      addToast('success', 'Skill added', `${draftForm.name.trim()} (${draftForm.level})`);
      clearDraft('skill-create');
      setDraftForm(EMPTY_SKILL_DRAFT);
      setModalOpen(false);
      await loadSkills();
    } catch (err) {
      addToast('error', 'Could not add skill', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateSkill = async (
    skill: Skill,
    patch: Partial<Pick<Skill, 'name' | 'category' | 'notes' | 'level' | 'progress'>>
  ) => {
    try {
      const res = await apiFetch<{ item: Skill }>(`/api/skills/${skill.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setSkills((prev) => prev.map((s) => (s.id === skill.id ? res.item : s)));
      addToast('success', `Updated ${res.item.name}`);
    } catch (err) {
      addToast('error', 'Update failed', err instanceof Error ? err.message : undefined);
    }
  };

  const startInlineEdit = (skill: Skill) => {
    setEditingSkillId(skill.id);
    setInlineName(skill.name);
    setInlineCategory(skill.category);
    setInlineNotes(skill.notes || '');
  };

  const saveInlineEdit = async (skill: Skill) => {
    if (!inlineName.trim()) {
      addToast('error', 'Skill name cannot be empty');
      return;
    }
    setSavingInline(true);
    await handleUpdateSkill(skill, {
      name: inlineName.trim(),
      category: inlineCategory,
      notes: inlineNotes.trim(),
    });
    setSavingInline(false);
    setEditingSkillId(null);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/skills/${deleteTarget.id}`, { method: 'DELETE' });
      setSkills((prev) => prev.filter((s) => s.id !== deleteTarget.id));
      addToast('info', 'Skill removed', deleteTarget.name);
      setDeleteTarget(null);
    } catch (err) {
      addToast('error', 'Delete failed', err instanceof Error ? err.message : undefined);
    } finally {
      setDeleting(false);
    }
  };

  const radarData = DOMAIN_CATEGORIES.map((cat) => {
    const group = skills.filter((s) => s.category === cat);
    const avg =
      group.length > 0
        ? Math.round(group.reduce((sum, s) => sum + s.progress, 0) / group.length)
        : 0;
    return { category: cat, proficiency: avg };
  });

  const gridStroke = theme === 'dark' ? '#132A24' : '#E2E8F0';
  const tickFill = theme === 'dark' ? '#94A3B8' : '#475569';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Skill Tracker
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Track proficiency levels, update sliders, and monitor interactive domain balance
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter skills..."
              className="pl-8 pr-3 py-2 rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#0B1215] text-xs text-slate-900 dark:text-slate-100 w-44 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              const latest = getDraft<SkillDraftState>('skill-create');
              if (latest) setDraftForm(latest);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_16px_rgba(16,185,129,0.25)] whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{hasSavedDraft ? 'Resume Skill Draft' : 'Add Skill'}</span>
          </button>
        </div>
      </div>

      {/* Category Filter Buttons */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-[#0B1215] border border-slate-300/60 dark:border-emerald-500/20 w-fit">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              categoryFilter === cat
                ? 'bg-white dark:bg-emerald-500/15 text-slate-900 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Radar + Proficiency Charts */}
      {skills.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
              Domain Skill Radar
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="72%" data={radarData}>
                  <PolarGrid stroke={gridStroke} />
                  <PolarAngleAxis dataKey="category" tick={{ fill: tickFill, fontSize: 10 }} />
                  <PolarRadiusAxis
                    angle={30}
                    domain={[0, 100]}
                    tick={{ fill: tickFill, fontSize: 10 }}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#080E11' : '#FFFFFF',
                      borderColor: theme === 'dark' ? '#10B98140' : '#E2E8F0',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [`${val ?? 0}%`, 'Avg Mastery']}
                  />
                  <Radar
                    dataKey="proficiency"
                    stroke="#10B981"
                    strokeWidth={2}
                    fill="#10B981"
                    fillOpacity={0.28}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
              Individual Skill Mastery
            </h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={skills.slice(0, 8)}
                  layout="vertical"
                  margin={{ top: 4, right: 24, left: 16, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tick={{ fill: tickFill, fontSize: 11 }}
                    axisLine={{ stroke: gridStroke }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={145}
                    tick={{ fill: tickFill, fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#080E11' : '#FFFFFF',
                      borderColor: theme === 'dark' ? '#10B98140' : '#E2E8F0',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                    formatter={(val) => [`${val ?? 0}%`, 'Proficiency']}
                  />
                  <Bar dataKey="progress" fill="#06B6D4" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Skills Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-2xl bg-slate-200 dark:bg-[#0B1215]" />
          ))}
        </div>
      ) : skills.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#0B1215] p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No skills recorded in this view
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Add technical skills so the AI Career Coach can benchmark your readiness.
          </p>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-emerald-400 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add First Skill</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {skills.map((skill) => {
            const isInlineEditing = editingSkillId === skill.id;
            return (
              <div
                key={skill.id}
                className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-5 space-y-4 hover:border-emerald-400/45 transition-colors"
              >
                {isInlineEditing ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={inlineName}
                        onChange={(e) => setInlineName(e.target.value)}
                        aria-label="Edit skill name"
                        className="rounded-xl border border-emerald-500/35 bg-slate-50 dark:bg-[#070C0E] px-3 py-1.5 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />
                      <select
                        value={inlineCategory}
                        onChange={(e) => setInlineCategory(e.target.value as SkillCategory)}
                        aria-label="Edit skill category"
                        className="rounded-xl border border-emerald-500/35 bg-slate-50 dark:bg-[#070C0E] px-3 py-1.5 text-xs text-slate-800 dark:text-slate-100"
                      >
                        {DOMAIN_CATEGORIES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </div>
                    <textarea
                      rows={2}
                      value={inlineNotes}
                      onChange={(e) => setInlineNotes(e.target.value)}
                      placeholder="Projects or concepts practiced..."
                      aria-label="Edit skill notes"
                      className="w-full rounded-xl border border-emerald-500/30 bg-slate-50 dark:bg-[#070C0E] px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingSkillId(null)}
                        disabled={savingInline}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-emerald-500/20 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveInlineEdit(skill)}
                        disabled={savingInline}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-60"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>{savingInline ? 'Saving...' : 'Save'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white truncate">
                        {skill.name}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {skill.category} · Target weight {skill.target_role_weight}%
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <select
                        value={skill.level}
                        onChange={(e) =>
                          handleUpdateSkill(skill, { level: e.target.value as SkillLevel })
                        }
                        aria-label={`Level for ${skill.name}`}
                        className="rounded-lg border border-slate-200 dark:border-emerald-500/25 bg-slate-50 dark:bg-[#070C0E] px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-emerald-200 cursor-pointer"
                      >
                        {LEVELS.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            {lvl}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => startInlineEdit(skill)}
                        aria-label={`Edit ${skill.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-500 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(skill)}
                        aria-label={`Delete ${skill.name}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">Proficiency</span>
                    <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-300 tabular-nums">
                      {skill.progress}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={skill.progress}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setSkills((prev) =>
                        prev.map((s) => (s.id === skill.id ? { ...s, progress: val } : s))
                      );
                    }}
                    onMouseUp={(e) =>
                      handleUpdateSkill(skill, {
                        progress: Number((e.target as HTMLInputElement).value),
                      })
                    }
                    onTouchEnd={(e) =>
                      handleUpdateSkill(skill, {
                        progress: Number((e.target as HTMLInputElement).value),
                      })
                    }
                    aria-label={`Proficiency percentage for ${skill.name}`}
                    className="w-full accent-emerald-500 cursor-pointer"
                  />
                </div>

                {!isInlineEditing && skill.notes && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {skill.notes}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add Skill Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-emerald-500/25 bg-white dark:bg-[#0B1215] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-emerald-500/15">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Add Skill</h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-6 space-y-4">
              {hasSavedDraft && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2 text-xs">
                  <span className="text-emerald-700 dark:text-emerald-300">
                    Unsaved draft preserved.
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

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Skill Name *
                </label>
                <input
                  type="text"
                  required
                  value={draftForm.name}
                  onChange={(e) => updateDraftForm({ name: e.target.value })}
                  placeholder="e.g. Kubernetes, PostgreSQL, GraphQL"
                  className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={draftForm.category}
                    onChange={(e) =>
                      updateDraftForm({ category: e.target.value as SkillCategory })
                    }
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Level
                  </label>
                  <select
                    value={draftForm.level}
                    onChange={(e) => updateDraftForm({ level: e.target.value as SkillLevel })}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                  >
                    {LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <label className="font-medium text-slate-700 dark:text-slate-300">
                    Initial Proficiency
                  </label>
                  <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-300 tabular-nums">
                    {draftForm.progress}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={draftForm.progress}
                  onChange={(e) => updateDraftForm({ progress: Number(e.target.value) })}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Notes
                </label>
                <textarea
                  rows={2}
                  value={draftForm.notes}
                  onChange={(e) => updateDraftForm({ notes: e.target.value })}
                  placeholder="Projects or concepts practiced..."
                  className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-emerald-500/25 text-xs font-medium cursor-pointer"
                >
                  Save &amp; Close Draft
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Add Skill'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete skill?"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.name} (${deleteTarget.progress}% mastery) from your skill tracker?`
            : ''
        }
        confirmLabel="Delete Skill"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
