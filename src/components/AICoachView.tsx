import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Cpu,
  History,
  Loader2,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { AIRecommendation, RecommendedSkillItem, Skill } from '../types/skillorbit';
import { AnimatedProgressRing } from './AnimatedProgressRing';

export function AICoachView() {
  const { profile, addToast } = useApp();
  const [history, setHistory] = useState<AIRecommendation[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [customGoal, setCustomGoal] = useState(profile?.career_goal || '');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [trackedNames, setTrackedNames] = useState<Set<string>>(new Set());

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const [recRes, skillsRes] = await Promise.all([
        apiFetch<{ items: AIRecommendation[] }>('/api/ai/recommendations'),
        apiFetch<{ items: Skill[] }>('/api/skills'),
      ]);
      setHistory(recRes.items);
      if (recRes.items.length > 0) {
        setSelectedId((prev) => prev ?? recRes.items[0].id);
      }
      setTrackedNames(new Set(skillsRes.items.map((s) => s.name.toLowerCase())));
    } catch (err) {
      addToast('error', 'Failed to load AI history', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleGenerate = async () => {
    setGenerating(true);
    try {
      const res = await apiFetch<{ item: AIRecommendation }>('/api/ai/recommend', {
        method: 'POST',
        body: JSON.stringify({
          career_goal: customGoal.trim() || profile?.career_goal,
        }),
      });
      setHistory((prev) => [res.item, ...prev]);
      setSelectedId(res.item.id);
      if (res.item.source === 'gemini') {
        addToast('success', 'Gemini Career Roadmap Generated');
      } else {
        addToast(
          'info',
          'Rule-Based Roadmap Generated',
          'Gemini API unavailable; used deterministic career engine fallback.'
        );
      }
    } catch (err) {
      addToast('error', 'Analysis failed', err instanceof Error ? err.message : undefined);
    } finally {
      setGenerating(false);
    }
  };

  const handleAddRecommendedSkill = async (rec: RecommendedSkillItem) => {
    if (trackedNames.has(rec.name.toLowerCase())) {
      addToast('info', 'Already tracked', `${rec.name} is already in your Skill Tracker.`);
      return;
    }
    try {
      await apiFetch('/api/skills', {
        method: 'POST',
        body: JSON.stringify({
          name: rec.name,
          category: rec.category,
          level: 'Beginner',
          progress: 15,
          notes: rec.reasoning,
        }),
      });
      setTrackedNames((prev) => new Set(prev).add(rec.name.toLowerCase()));
      addToast('success', 'Added to Skill Tracker', `${rec.name} (${rec.category})`);
    } catch (err) {
      addToast('error', 'Could not add skill', err instanceof Error ? err.message : undefined);
    }
  };

  const activeRec = history.find((h) => h.id === selectedId) ?? history[0] ?? null;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5 max-w-xl">
          <div className="flex items-center gap-2 text-xs font-medium text-emerald-600 dark:text-emerald-400">
            <Cpu className="w-4 h-4" />
            <span>AI Career Coach</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Skill Gap Diagnostics &amp; Learning Roadmap
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            Sends only your target role, academic branch, tracked skills, and course progress to
            the backend AI engine. Every report is saved to your history.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
          <input
            type="text"
            value={customGoal}
            onChange={(e) => setCustomGoal(e.target.value)}
            placeholder="Target career goal..."
            aria-label="Target career goal"
            className="rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3.5 py-2.5 text-xs text-slate-900 dark:text-slate-100 w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
          <button
            type="button"
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_20px_rgba(16,185,129,0.28)] transition-all whitespace-nowrap cursor-pointer disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            <span>{generating ? 'Analyzing Skills...' : 'Generate AI Analysis'}</span>
          </button>
        </div>
      </section>

      {loading ? (
        <div className="h-96 rounded-2xl bg-slate-200 dark:bg-[#0B1215] animate-pulse" />
      ) : !activeRec ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#0B1215] p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No career roadmaps generated yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Click Generate AI Analysis above to benchmark your tracked skills against your target
            career goal.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            {activeRec.source === 'rule_based_fallback' && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 flex items-start gap-3">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                <div className="text-xs space-y-0.5">
                  <p className="font-semibold text-amber-700 dark:text-amber-300">
                    Rule-Based Career Engine Fallback
                  </p>
                  <p className="text-amber-700/90 dark:text-amber-200/80">
                    {activeRec.fallback_reason ||
                      'Generated via deterministic role-competency rules because the Gemini API was unavailable.'}
                  </p>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>Target Role: {activeRec.career_goal}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Engine: {activeRec.source === 'gemini' ? 'Gemini AI' : 'Rule-Based Fallback'}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                    Career Readiness Assessment
                  </h2>
                </div>

                <AnimatedProgressRing
                  value={activeRec.readiness_score}
                  size={84}
                  strokeWidth={7}
                />
              </div>

              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeRec.summary}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Identified Skill Gaps
              </h3>
              {activeRec.skill_gaps.length === 0 ? (
                <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>All core competencies for this role meet target thresholds.</span>
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-emerald-500/15">
                  {activeRec.skill_gaps.map((gap) => (
                    <div key={gap.skill} className="py-3.5 space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">
                          {gap.skill}
                        </p>
                        <span className="font-mono text-xs text-amber-600 dark:text-amber-400">
                          {gap.impact} Impact · {gap.current_level} → {gap.target_level}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {gap.reason}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Prioritized Skills to Learn
              </h3>
              <div className="space-y-3">
                {activeRec.recommended_skills.map((rec) => {
                  const isTracked = trackedNames.has(rec.name.toLowerCase());
                  return (
                    <div
                      key={rec.name}
                      className="rounded-xl border border-slate-200 dark:border-emerald-500/15 bg-slate-50/70 dark:bg-[#070C0E] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {rec.name}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400">
                            {rec.category} · {rec.priority} Priority ·{' '}
                            <span className="font-mono tabular-nums">{rec.estimated_hours}h</span>
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">{rec.reasoning}</p>
                        {rec.resources.length > 0 && (
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Suggested resources: {rec.resources.join(', ')}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddRecommendedSkill(rec)}
                        disabled={isTracked}
                        className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium shrink-0 whitespace-nowrap transition-colors ${
                          isTracked
                            ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300 cursor-default'
                            : 'border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#0B1215] text-slate-800 dark:text-emerald-200 hover:border-emerald-400/60 cursor-pointer'
                        }`}
                      >
                        {isTracked ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Tracked</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Track Skill</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Actionable Learning Roadmap
              </h3>
              <div className="space-y-4">
                {activeRec.roadmap_steps.map((step) => (
                  <div
                    key={step.phase + step.title}
                    className="rounded-xl border border-slate-200 dark:border-emerald-500/15 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {step.phase}: {step.title}
                      </p>
                      <span className="font-mono text-xs text-emerald-600 dark:text-emerald-300">
                        {step.duration}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Focus: {step.focus_skills.join(' · ')}
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300 list-disc pl-5">
                      {step.action_steps.map((act) => (
                        <li key={act}>{act}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-5 space-y-4 sticky top-24">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-emerald-500 dark:text-emerald-400" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Saved History ({history.length})
                </h3>
              </div>
              <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                {history.map((item) => {
                  const active = item.id === activeRec.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedId(item.id)}
                      className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                        active
                          ? 'border-emerald-500/50 bg-emerald-500/10'
                          : 'border-slate-200 dark:border-emerald-500/15 hover:border-emerald-400/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {item.career_goal}
                        </p>
                        <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-300 tabular-nums shrink-0">
                          {item.readiness_score}%
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
                        {item.source === 'gemini' ? 'Gemini AI' : 'Rule Engine'} ·{' '}
                        {item.created_at.slice(0, 10)}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
