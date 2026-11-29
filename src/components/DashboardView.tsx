import { useEffect, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  Briefcase,
  CalendarClock,
  Cpu,
  Plus,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { apiFetch } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { DashboardSummary } from '../types/skillorbit';
import { AnimatedProgressRing } from './AnimatedProgressRing';
import type { WorkspaceTab } from './WorkspaceLayout';

interface DashboardViewProps {
  onNavigate: (tab: WorkspaceTab) => void;
}

const ALL_SKILL_CATEGORIES = [
  'Frontend',
  'Backend',
  'AI / ML',
  'Database',
  'Cloud & DevOps',
  'Core CS',
];

export function DashboardView({ onNavigate }: DashboardViewProps) {
  const { addToast, theme } = useApp();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    apiFetch<DashboardSummary>('/api/dashboard/summary')
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err) => {
        addToast('error', 'Could not load dashboard', err instanceof Error ? err.message : undefined);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [addToast]);

  if (loading || !summary) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-24 rounded-2xl bg-slate-200 dark:bg-[#0B1215]" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-28 rounded-2xl bg-slate-200 dark:bg-[#0B1215]" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 h-80 rounded-2xl bg-slate-200 dark:bg-[#0B1215]" />
          <div className="lg:col-span-5 h-80 rounded-2xl bg-slate-200 dark:bg-[#0B1215]" />
        </div>
      </div>
    );
  }

  const {
    profile,
    metrics,
    internships_by_status,
    skills_by_category,
    upcoming_deadlines,
    recent_activities,
    latest_recommendation,
  } = summary;

  // Normalize all 6 domains so the Radar Chart stays balanced even for new users
  const radarData = ALL_SKILL_CATEGORIES.map((category) => {
    const found = skills_by_category.find((s) => s.category === category);
    return {
      category,
      proficiency: found ? found.avg_progress : 0,
      count: found ? found.count : 0,
    };
  });

  const gridStroke = theme === 'dark' ? '#132A24' : '#E2E8F0';
  const tickFill = theme === 'dark' ? '#94A3B8' : '#475569';

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <section className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
            Student Career Overview
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Welcome back, {profile.full_name}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Goal: {profile.career_goal}</span>
            <span aria-hidden="true">·</span>
            <span>{profile.branch || 'Engineering'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">Class of {profile.graduation_year}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('internships')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-emerald-500/25 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-emerald-400/60 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Internship</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('skills')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-cyan-500/25 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-cyan-400/60 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Skill</span>
          </button>
        </div>
      </section>

      {/* 4 KPI Cards with Animated Progress Rings */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('internships')}
          className="text-left rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-5 hover:border-emerald-400/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Active Applications</span>
            <Briefcase className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="font-mono text-3xl font-bold text-slate-900 dark:text-white mt-3 tabular-nums">
            {metrics.active_applications}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            {metrics.total_internships} tracked · {metrics.offer_count} offer
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('skills')}
          className="text-left rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-5 hover:border-emerald-400/50 transition-colors cursor-pointer flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400">Skill Mastery</p>
            <p className="text-sm font-semibold text-slate-900 dark:text-white mt-2">
              {metrics.total_skills} Skills
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Average index</p>
          </div>
          <AnimatedProgressRing value={metrics.avg_skill_proficiency} size={68} strokeWidth={6} />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('certificates')}
          className="text-left rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-5 hover:border-cyan-400/50 transition-colors cursor-pointer flex items-center justify-between gap-3"
        >
          <div className="min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400">Learning Pace</p>
            <p className="text-sm font-semibold text-slate-900 dark:text-white mt-2 font-mono tabular-nums">
              {metrics.total_learning_hours} hrs
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {metrics.courses_count} courses
            </p>
          </div>
          <AnimatedProgressRing value={metrics.avg_learning_progress} size={68} strokeWidth={6} />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('certificates')}
          className="text-left rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-5 hover:border-cyan-400/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Verified Credentials</span>
            <Award className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="font-mono text-3xl font-bold text-slate-900 dark:text-white mt-3 tabular-nums">
            {metrics.certificates_count}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
            {metrics.interview_or_offer_count} interview/offer stage
          </p>
        </button>
      </section>

      {/* Interactive Skill Radar + AI Coach Preview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Interactive Skill Radar
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Competency footprint across six core engineering domains
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('skills')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Manage Skills</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {metrics.total_skills === 0 ? (
            <div className="h-72 flex flex-col items-center justify-center text-center border border-dashed border-slate-300 dark:border-emerald-500/25 rounded-xl p-6">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No skills tracked yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-3">
                Add skills to render your interactive domain radar chart.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('skills')}
                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-emerald-500 text-slate-950 cursor-pointer"
              >
                Add First Skill
              </button>
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarData}>
                  <PolarGrid stroke={gridStroke} />
                  <PolarAngleAxis dataKey="category" tick={{ fill: tickFill, fontSize: 11 }} />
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
                    name="Skill Proficiency"
                    dataKey="proficiency"
                    stroke="#10B981"
                    strokeWidth={2}
                    fill="#10B981"
                    fillOpacity={0.28}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* AI Career Coach Preview with Animated Ring */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 flex flex-col justify-between gap-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-500 dark:text-cyan-400" />
                <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                  AI Career Coach
                </h2>
              </div>
              {latest_recommendation && (
                <span className="font-mono text-xs font-medium text-emerald-600 dark:text-emerald-300">
                  {latest_recommendation.source === 'gemini' ? 'Gemini AI' : 'Rule Engine'}
                </span>
              )}
            </div>

            {latest_recommendation ? (
              <div className="space-y-4">
                <AnimatedProgressRing
                  value={latest_recommendation.readiness_score}
                  size={80}
                  strokeWidth={7}
                  label="Role Readiness"
                  sublabel={latest_recommendation.career_goal}
                />

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {latest_recommendation.summary}
                </p>

                <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-emerald-500/15">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Top Recommended Focus
                  </p>
                  {latest_recommendation.recommended_skills.slice(0, 3).map((rec) => (
                    <div
                      key={rec.name}
                      className="flex items-center justify-between gap-3 text-xs py-1"
                    >
                      <span className="text-slate-700 dark:text-slate-300 truncate">{rec.name}</span>
                      <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-300 shrink-0 tabular-nums">
                        {rec.priority} · {rec.estimated_hours}h
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="py-8 text-center space-y-2">
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                  No AI career analysis yet
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Run your first AI evaluation to benchmark readiness and generate a roadmap.
                </p>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onNavigate('ai-coach')}
            className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_20px_rgba(16,185,129,0.24)] transition-all cursor-pointer"
          >
            {latest_recommendation ? 'Open Full AI Roadmap' : 'Generate AI Roadmap'}
          </button>
        </div>
      </section>

      {/* Bottom Grid: Deadlines + Pipeline Stages + Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-amber-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Upcoming Deadlines
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('internships')}
              className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              View Pipeline
            </button>
          </div>

          {upcoming_deadlines.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              No upcoming application deadlines logged.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-emerald-500/15">
              {upcoming_deadlines.map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.company}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {item.role} · {item.status}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-amber-600 dark:text-amber-400 shrink-0 tabular-nums">
                    {item.deadline}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-3 rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Pipeline Stages
          </h2>
          <div className="space-y-3">
            {internships_by_status.map((row) => (
              <div key={row.status} className="flex items-center justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-300">{row.status}</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-emerald-300 tabular-nums">
                  {row.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 space-y-4">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Recent Activity
          </h2>
          {recent_activities.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-6 text-center">
              Activity will appear as you track internships and skills.
            </p>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-emerald-500/15">
              {recent_activities.slice(0, 5).map((act) => (
                <div key={act.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {act.action}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {act.entity_title}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 shrink-0 tabular-nums">
                    {act.created_at.slice(0, 10)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
