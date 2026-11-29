import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Check,
  ChevronLeft,
  Code2,
  Compass,
  Loader2,
  Plus,
  Sparkles,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useApp } from '../context/AppContext';
import type {
  InternshipStatus,
  SkillCategory,
  SkillLevel,
  StudentProfile,
} from '../types/skillorbit';
import { BrandOrbitalIcon } from './BrandMark';

interface StarterSkillDraft {
  name: string;
  category: SkillCategory;
  level: SkillLevel;
  progress: number;
  selected: boolean;
}

const CAREER_GOAL_PRESETS = [
  'Full-Stack Software Engineer',
  'Backend & Cloud Engineer',
  'AI / Machine Learning Engineer',
  'Data & Analytics Engineer',
  'Frontend Product Engineer',
  'DevOps / SRE Intern',
];

const DEFAULT_SKILLS_BY_GOAL: Record<string, Omit<StarterSkillDraft, 'selected'>[]> = {
  'Full-Stack Software Engineer': [
    { name: 'TypeScript', category: 'Frontend', level: 'Intermediate', progress: 65 },
    { name: 'React & Next.js', category: 'Frontend', level: 'Intermediate', progress: 60 },
    { name: 'Node.js / REST APIs', category: 'Backend', level: 'Intermediate', progress: 55 },
    { name: 'PostgreSQL / SQL', category: 'Database', level: 'Beginner', progress: 45 },
    { name: 'Data Structures & Algorithms', category: 'Core CS', level: 'Intermediate', progress: 60 },
    { name: 'Docker', category: 'Cloud & DevOps', level: 'Beginner', progress: 35 },
  ],
  'Backend & Cloud Engineer': [
    { name: 'Python / Django REST', category: 'Backend', level: 'Intermediate', progress: 65 },
    { name: 'PostgreSQL / Query Tuning', category: 'Database', level: 'Intermediate', progress: 55 },
    { name: 'Docker & Containers', category: 'Cloud & DevOps', level: 'Beginner', progress: 40 },
    { name: 'Redis Caching', category: 'Database', level: 'Beginner', progress: 30 },
    { name: 'System Design', category: 'Core CS', level: 'Beginner', progress: 40 },
  ],
  'AI / Machine Learning Engineer': [
    { name: 'Python', category: 'Backend', level: 'Intermediate', progress: 70 },
    { name: 'PyTorch / Deep Learning', category: 'AI / ML', level: 'Beginner', progress: 40 },
    { name: 'LLM Integration & RAG', category: 'AI / ML', level: 'Beginner', progress: 35 },
    { name: 'SQL & Data Pipelines', category: 'Database', level: 'Intermediate', progress: 50 },
    { name: 'Linear Algebra & Probability', category: 'Core CS', level: 'Intermediate', progress: 60 },
  ],
};

function getStarterSkills(goal: string): StarterSkillDraft[] {
  const matched =
    DEFAULT_SKILLS_BY_GOAL[goal] ?? DEFAULT_SKILLS_BY_GOAL['Full-Stack Software Engineer'];
  return matched.map((item, idx) => ({
    ...item,
    selected: idx < 4,
  }));
}

export function OnboardingView() {
  const { profile, setProfileState, addToast } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [careerGoal, setCareerGoal] = useState(
    profile?.career_goal || 'Full-Stack Software Engineer'
  );
  const [branch, setBranch] = useState(profile?.branch || 'Computer Science & Engineering');
  const [graduationYear, setGraduationYear] = useState(
    String(profile?.graduation_year || 2027)
  );

  const [skills, setSkills] = useState<StarterSkillDraft[]>(() =>
    getStarterSkills(profile?.career_goal || 'Full-Stack Software Engineer')
  );
  const [customSkillName, setCustomSkillName] = useState('');
  const [customSkillCat, setCustomSkillCat] = useState<SkillCategory>('Backend');

  const [includeInternship, setIncludeInternship] = useState(false);
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [location, setLocation] = useState('Remote');
  const [status, setStatus] = useState<InternshipStatus>('Saved');
  const [deadline, setDeadline] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [skipping, setSkipping] = useState(false);

  const selectedSkillsCount = useMemo(
    () => skills.filter((s) => s.selected).length,
    [skills]
  );

  const handleGoalSelect = (goal: string) => {
    setCareerGoal(goal);
    setSkills(getStarterSkills(goal));
  };

  const handleAddCustomSkill = () => {
    const trimmed = customSkillName.trim();
    if (!trimmed) return;
    if (skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setCustomSkillName('');
      return;
    }
    setSkills((prev) => [
      ...prev,
      {
        name: trimmed,
        category: customSkillCat,
        level: 'Beginner',
        progress: 35,
        selected: true,
      },
    ]);
    setCustomSkillName('');
  };

  const handleSkip = async () => {
    setSkipping(true);
    try {
      const res = await apiFetch<{ profile: StudentProfile }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({ onboarding_completed: true }),
      });
      setProfileState(res.profile);
      addToast('info', 'Setup skipped', 'You can customize your goals anytime in Settings.');
    } catch (err) {
      addToast('error', 'Could not skip setup', err instanceof Error ? err.message : undefined);
    } finally {
      setSkipping(false);
    }
  };

  const handleComplete = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setSubmitting(true);
    try {
      const chosenSkills = skills
        .filter((s) => s.selected)
        .map((s) => ({
          name: s.name,
          category: s.category,
          level: s.level,
          progress: s.progress,
        }));

      const payload: Record<string, unknown> = {
        career_goal: careerGoal.trim() || 'Full-Stack Software Engineer',
        branch: branch.trim(),
        graduation_year: Number(graduationYear) || 2027,
        skills: chosenSkills,
      };

      if (includeInternship && company.trim() && role.trim()) {
        payload.first_internship = {
          company: company.trim(),
          role: role.trim(),
          location: location.trim() || 'Remote',
          status,
          deadline,
        };
      }

      const res = await apiFetch<{ profile: StudentProfile }>('/api/onboarding/complete', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setProfileState(res.profile);
      addToast('success', 'Workspace configured', 'Your personalized NEXORA dashboard is ready.');
    } catch (err) {
      addToast('error', 'Setup failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#05080A] text-slate-900 dark:text-slate-100 flex flex-col justify-center px-4 py-10 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(16,185,129,0.12),transparent_55%)]"
      />

      <div className="max-w-2xl w-full mx-auto space-y-6 relative z-10">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BrandOrbitalIcon className="w-6 h-6" />
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              NEXORA
            </span>
            <span className="text-xs text-slate-400">· Guided Setup</span>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            disabled={skipping || submitting}
            className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            {skipping ? 'Skipping...' : 'Skip setup →'}
          </button>
        </div>

        {/* Progress Indicator */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 1, label: 'Career Goal', icon: Compass },
            { id: 2, label: 'Starter Skills', icon: Code2 },
            { id: 3, label: 'First Application', icon: Briefcase },
          ].map((item) => {
            const active = step === item.id;
            const done = step > item.id;
            return (
              <div
                key={item.id}
                className={`rounded-xl border px-3 py-2.5 flex items-center gap-2 text-xs font-medium transition-colors ${
                  active
                    ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : done
                      ? 'border-emerald-500/30 bg-white dark:bg-[#0B1215] text-slate-700 dark:text-slate-200'
                      : 'border-slate-200 dark:border-emerald-500/15 bg-white/70 dark:bg-[#0B1215]/70 text-slate-400'
                }`}
              >
                {done ? <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> : <item.icon className="w-3.5 h-3.5 shrink-0" />}
                <span className="truncate">{item.label}</span>
              </div>
            );
          })}
        </div>

        {/* Step Card */}
        <div className="rounded-2xl border border-slate-200 dark:border-emerald-500/25 bg-white dark:bg-[#0B1215]/95 p-6 sm:p-8 shadow-[0_0_40px_rgba(16,185,129,0.08)] space-y-6">
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  Welcome, {profile?.full_name.split(' ')[0] || 'Student'}. What role are you targeting?
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Your target role calibrates the AI Career Coach and benchmarks your skill radar.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CAREER_GOAL_PRESETS.map((preset) => {
                  const selected = careerGoal === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => handleGoalSelect(preset)}
                      className={`text-left px-3.5 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                        selected
                          ? 'border-emerald-500 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                          : 'border-slate-200 dark:border-emerald-500/20 bg-slate-50 dark:bg-[#070C0E] text-slate-700 dark:text-slate-300 hover:border-emerald-400/50'
                      }`}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Or enter a custom career goal
                </label>
                <input
                  type="text"
                  value={careerGoal}
                  onChange={(e) => setCareerGoal(e.target.value)}
                  placeholder="e.g. Distributed Systems Engineer"
                  className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Branch / Major
                  </label>
                  <input
                    type="text"
                    value={branch}
                    onChange={(e) => setBranch(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Graduation Year
                  </label>
                  <input
                    type="number"
                    min={2024}
                    max={2035}
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  Select your current skills
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Pick the skills you already practice ({selectedSkillsCount} selected) and tune their proficiency.
                </p>
              </div>

              <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {skills.map((skill, idx) => (
                  <div
                    key={skill.name}
                    className={`rounded-xl border p-3.5 transition-colors ${
                      skill.selected
                        ? 'border-emerald-500/40 bg-emerald-500/8'
                        : 'border-slate-200 dark:border-emerald-500/15 bg-slate-50/70 dark:bg-[#070C0E]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label className="flex items-center gap-2.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={skill.selected}
                          onChange={(e) =>
                            setSkills((prev) =>
                              prev.map((item, i) =>
                                i === idx ? { ...item, selected: e.target.checked } : item
                              )
                            )
                          }
                          className="accent-emerald-500 w-4 h-4"
                        />
                        <div>
                          <p className="text-xs font-semibold text-slate-900 dark:text-white">
                            {skill.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {skill.category}
                          </p>
                        </div>
                      </label>

                      {skill.selected && (
                        <div className="flex items-center gap-2">
                          <select
                            value={skill.level}
                            onChange={(e) =>
                              setSkills((prev) =>
                                prev.map((item, i) =>
                                  i === idx
                                    ? { ...item, level: e.target.value as SkillLevel }
                                    : item
                                )
                              )
                            }
                            aria-label={`Level for ${skill.name}`}
                            className="rounded-lg border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] px-2 py-1 text-[11px]"
                          >
                            <option value="Beginner">Beginner</option>
                            <option value="Intermediate">Intermediate</option>
                            <option value="Advanced">Advanced</option>
                          </select>
                          <span className="font-mono text-xs text-emerald-500 w-9 text-right tabular-nums">
                            {skill.progress}%
                          </span>
                        </div>
                      )}
                    </div>

                    {skill.selected && (
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={skill.progress}
                        onChange={(e) =>
                          setSkills((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, progress: Number(e.target.value) } : item
                            )
                          )
                        }
                        aria-label={`Progress for ${skill.name}`}
                        className="w-full accent-emerald-500 mt-2 cursor-pointer"
                      />
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-200 dark:border-emerald-500/15">
                <input
                  type="text"
                  value={customSkillName}
                  onChange={(e) => setCustomSkillName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomSkill();
                    }
                  }}
                  placeholder="Add another skill (e.g. GraphQL, Kubernetes)"
                  className="flex-1 rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
                <select
                  value={customSkillCat}
                  onChange={(e) => setCustomSkillCat(e.target.value as SkillCategory)}
                  className="rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3 py-2 text-xs"
                >
                  <option value="Frontend">Frontend</option>
                  <option value="Backend">Backend</option>
                  <option value="AI / ML">AI / ML</option>
                  <option value="Database">Database</option>
                  <option value="Cloud & DevOps">Cloud &amp; DevOps</option>
                  <option value="Core CS">Core CS</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddCustomSkill}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 text-xs font-semibold text-emerald-700 dark:text-emerald-300 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  Add your first internship (optional)
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  Log a dream company or active application now, or leave blank and launch straight
                  into your dashboard.
                </p>
              </div>

              <label className="flex items-center gap-2.5 p-3.5 rounded-xl border border-slate-200 dark:border-emerald-500/20 bg-slate-50 dark:bg-[#070C0E] cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeInternship}
                  onChange={(e) => setIncludeInternship(e.target.checked)}
                  className="accent-emerald-500 w-4 h-4"
                />
                <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Log an initial internship target or active application
                </span>
              </label>

              {includeInternship && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Company
                      </label>
                      <input
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="e.g. Atlassian"
                        className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Role
                      </label>
                      <input
                        type="text"
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        placeholder="e.g. Software Engineering Intern"
                        className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Location
                      </label>
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Stage
                      </label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as InternshipStatus)}
                        className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3 py-2 text-sm"
                      >
                        <option value="Saved">Saved</option>
                        <option value="Applied">Applied</option>
                        <option value="OA / Assessment">OA / Assessment</option>
                        <option value="Interview">Interview</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                        Deadline
                      </label>
                      <input
                        type="date"
                        value={deadline}
                        onChange={(e) => setDeadline(e.target.value)}
                        className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#070C0E] px-3 py-2 text-sm"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer Controls */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-emerald-500/15">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 dark:border-emerald-500/25 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>
            ) : (
              <span className="text-[11px] text-slate-400">Step 1 of 3</span>
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_20px_rgba(16,185,129,0.25)] cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleComplete()}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_20px_rgba(16,185,129,0.25)] cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                <span>{submitting ? 'Setting up...' : 'Launch Workspace'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
