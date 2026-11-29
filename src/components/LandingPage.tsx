import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  Check,
  Code2,
  Cpu,
  Database,
  Layers,
  Moon,
  Sun,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useApp } from '../context/AppContext';
import { AnimatedProgressRing } from './AnimatedProgressRing';
import { BrandOrbitalIcon } from './BrandMark';
import { OrbitalGlobeCanvas } from './OrbitalGlobeCanvas';
import { JavaIcon, PythonIcon, ReactIcon, SqlIcon } from './SkillOrbitIcons';

interface LandingPageProps {
  onOpenAuth: (mode: 'login' | 'register') => void;
  onQuickDemoLogin: () => Promise<void>;
  demoLoading: boolean;
}

const PREVIEW_TABS = [
  {
    id: 'pipeline',
    label: 'Kanban Pipeline',
    headline: '5 Active Applications · 1 Offer Received',
    readiness: 82,
    rows: [
      { title: 'Razorpay', meta: 'Backend Engineering Intern', stat: 'Offer', date: 'Nov 28' },
      { title: 'Vercel Labs', meta: 'Software Engineering Intern', stat: 'Interview', date: 'Dec 08' },
      { title: 'Postman', meta: 'API Platform Intern', stat: 'OA / Assessment', date: 'Dec 12' },
    ],
  },
  {
    id: 'skills',
    label: 'Skill Radar',
    headline: '7 Verified Skills · 72% Average Mastery',
    readiness: 72,
    rows: [
      { title: 'React & TypeScript', meta: 'Frontend · Advanced', stat: '88%', date: 'Verified' },
      { title: 'Python & Django REST', meta: 'Backend · Intermediate', stat: '74%', date: 'Active' },
      { title: 'MySQL & Query Tuning', meta: 'Database · Intermediate', stat: '70%', date: 'Active' },
    ],
  },
  {
    id: 'ai',
    label: 'AI Career Coach',
    headline: 'Target: Full-Stack AI Engineer · 76% Ready',
    readiness: 76,
    rows: [
      { title: 'Phase 1 · Weeks 1–2', meta: 'Docker & CI/CD build pipelines', stat: 'High Priority', date: '14 hrs' },
      { title: 'Phase 2 · Weeks 3–4', meta: 'Structured LLM outputs & evals', stat: 'Critical Gap', date: '18 hrs' },
      { title: 'Phase 3 · Weeks 5–6', meta: 'Redis caching & system design', stat: 'Interview Prep', date: '10 hrs' },
    ],
  },
] as const;

export function LandingPage({ onOpenAuth, onQuickDemoLogin, demoLoading }: LandingPageProps) {
  const { theme, toggleTheme } = useApp();
  const prefersReducedMotion = useReducedMotion();
  const [activePreview, setActivePreview] = useState<'pipeline' | 'skills' | 'ai'>('pipeline');
  const [tabHidden, setTabHidden] = useState(false);

  useEffect(() => {
    const onVisibility = () => setTabHidden(document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  const previewData = PREVIEW_TABS.find((t) => t.id === activePreview) ?? PREVIEW_TABS[0];
  const floatEnabled = !prefersReducedMotion && !tabHidden;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#05080A] dark:text-slate-100 transition-colors duration-200">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 dark:border-emerald-500/15 bg-white/85 dark:bg-[#05080A]/85 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#overview"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <BrandOrbitalIcon className="w-6 h-6 shrink-0" />
            <span>SkillOrbit AI</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a
              href="#overview"
              className="hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </a>
            <a
              href="#preview"
              className="hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
            >
              Preview
            </a>
            <a
              href="#capabilities"
              className="hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#workflow"
              className="hover:text-emerald-600 dark:hover:text-emerald-300 transition-colors whitespace-nowrap shrink-0"
            >
              Workflow
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_20px_rgba(16,185,129,0.28)] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Workspace
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Full-Screen Cinematic Hero Section */}
        <section
          id="overview"
          className="relative min-h-[calc(100vh-4rem)] flex items-center overflow-hidden bg-slate-950 dark:bg-[#05080A] text-white"
        >
          {/* Atmospheric Obsidian + Emerald Radial Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_46%,rgba(16,185,129,0.18),transparent_48%),radial-gradient(circle_at_24%_25%,rgba(6,182,212,0.12),transparent_44%)]"
          />

          <div className="max-w-7xl mx-auto w-full px-6 py-12 lg:py-16 relative z-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
              {/* Left Editorial Copy */}
              <div className="lg:col-span-6 space-y-7">
                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-4"
                >
                  <p className="text-xs font-medium tracking-wide text-emerald-300">
                    Career Telemetry &amp; AI Skill Intelligence
                  </p>

                  <h1 className="text-[clamp(2.35rem,4.4vw,3.85rem)] font-bold leading-[1.06] tracking-tight text-white [text-wrap:balance]">
                    Track Skills. Build Careers.{' '}
                    <span className="bg-gradient-to-r from-emerald-300 via-emerald-400 to-cyan-300 bg-clip-text text-transparent">
                      Unlock Opportunities.
                    </span>
                  </h1>

                  <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                    Manage every internship stage, benchmark technical proficiency with interactive
                    radar analytics, store verified certificates, and receive structured AI career
                    roadmaps built around your real goals.
                  </p>
                </motion.div>

                <motion.div
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-4"
                >
                  <div className="flex flex-wrap items-center gap-3.5">
                    <button
                      type="button"
                      onClick={() => onOpenAuth('register')}
                      className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_28px_rgba(16,185,129,0.42)] hover:shadow-[0_0_36px_rgba(34,211,238,0.52)] transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Get Started</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={onQuickDemoLogin}
                      disabled={demoLoading}
                      className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold border border-emerald-500/35 bg-[#0B1215] text-emerald-100 hover:border-emerald-400/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                    >
                      <span>{demoLoading ? 'Launching Demo...' : 'Launch Demo Student'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={toggleTheme}
                      aria-label="Toggle light and dark theme"
                      className="p-3.5 rounded-xl border border-emerald-500/25 bg-[#0B1215] text-slate-300 hover:text-emerald-300 transition-colors cursor-pointer"
                    >
                      {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                    </button>
                  </div>

                  <p className="text-xs text-slate-400 font-mono">
                    Demo access: aarav.sharma@skillorbit.edu · Persistent SQLite storage &amp; AI roadmap engine
                  </p>
                </motion.div>
              </div>

              {/* Right 3D Orbital Rings + Particle Globe + Floating Skill Icons */}
              <div className="lg:col-span-6 relative h-[400px] sm:h-[470px] lg:h-[520px] flex items-center justify-center">
                <OrbitalGlobeCanvas className="w-full h-full" />

                {/* Floating Java Icon (top-left periphery) */}
                <motion.div
                  animate={floatEnabled ? { y: [-6, 6, -6] } : undefined}
                  transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute top-6 left-2 sm:left-6 rounded-xl border border-emerald-500/30 bg-[#0A1114]/95 px-3.5 py-2.5 flex items-center gap-2.5 shadow-[0_0_24px_rgba(16,185,129,0.18)]"
                >
                  <JavaIcon className="w-5 h-5 text-emerald-400" />
                  <span className="font-mono text-xs font-medium text-slate-100">Java</span>
                </motion.div>

                {/* Floating Python Icon (top-right periphery) */}
                <motion.div
                  animate={floatEnabled ? { y: [6, -6, 6] } : undefined}
                  transition={{ duration: 6.8, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute top-10 right-2 sm:right-6 rounded-xl border border-cyan-500/30 bg-[#0A1114]/95 px-3.5 py-2.5 flex items-center gap-2.5 shadow-[0_0_24px_rgba(6,182,212,0.18)]"
                >
                  <PythonIcon className="w-5 h-5 text-cyan-400" />
                  <span className="font-mono text-xs font-medium text-slate-100">Python</span>
                </motion.div>

                {/* Floating React Icon (bottom-left periphery) */}
                <motion.div
                  animate={floatEnabled ? { y: [5, -7, 5] } : undefined}
                  transition={{ duration: 7.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute bottom-10 left-2 sm:left-8 rounded-xl border border-cyan-500/30 bg-[#0A1114]/95 px-3.5 py-2.5 flex items-center gap-2.5 shadow-[0_0_24px_rgba(6,182,212,0.18)]"
                >
                  <ReactIcon className="w-5 h-5 text-cyan-300" />
                  <span className="font-mono text-xs font-medium text-slate-100">React</span>
                </motion.div>

                {/* Floating SQL Icon (bottom-right periphery) */}
                <motion.div
                  animate={floatEnabled ? { y: [-7, 5, -7] } : undefined}
                  transition={{ duration: 6.4, repeat: Infinity, ease: 'easeInOut' }}
                  className="pointer-events-none absolute bottom-6 right-2 sm:right-8 rounded-xl border border-emerald-500/30 bg-[#0A1114]/95 px-3.5 py-2.5 flex items-center gap-2.5 shadow-[0_0_24px_rgba(16,185,129,0.18)]"
                >
                  <SqlIcon className="w-5 h-5 text-emerald-300" />
                  <span className="font-mono text-xs font-medium text-slate-100">SQL</span>
                </motion.div>
              </div>
            </div>
          </div>
        </section>

        {/* Animated Interactive Dashboard Preview */}
        <section
          id="preview"
          className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-200/80 dark:border-emerald-500/15"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="max-w-xl space-y-2">
              <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                Interactive Platform Preview
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
                One unified command center for applications, skill mastery, and AI coaching.
              </h2>
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#0B1215] border border-slate-300/60 dark:border-emerald-500/20 w-fit">
              {PREVIEW_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActivePreview(tab.id)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    activePreview === tab.id
                      ? 'bg-white dark:bg-emerald-500/15 text-slate-900 dark:text-emerald-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215]/90 p-6 sm:p-8 shadow-[0_0_50px_rgba(16,185,129,0.07)] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-4 space-y-5">
              <AnimatedProgressRing
                value={previewData.readiness}
                size={96}
                strokeWidth={8}
                label="Telemetry Readiness"
                sublabel={previewData.headline}
              />
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Every metric inside your student workspace updates live from database-backed
                internships, skill assessments, and verified certificates.
              </p>
              <button
                type="button"
                onClick={onQuickDemoLogin}
                className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                <span>Inspect Live Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <motion.div
              key={activePreview}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
              className="lg:col-span-8 divide-y divide-slate-200 dark:divide-emerald-500/15 border border-slate-200 dark:border-emerald-500/20 rounded-xl overflow-hidden"
            >
              {previewData.rows.map((row) => (
                <div
                  key={row.title + row.meta}
                  className="flex items-center justify-between gap-4 px-5 py-4 bg-slate-50/70 dark:bg-[#080D10]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {row.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {row.meta}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-300 tabular-nums">
                      {row.stat}
                    </p>
                    <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {row.date}
                    </p>
                  </div>
                </div>
              ))}
            </motion.div>
          </div>
        </section>

        {/* Capabilities Bento Grid */}
        <section
          id="capabilities"
          className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-200/80 dark:border-emerald-500/15"
        >
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400 mb-2">
              Core Platform Modules
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
              Engineered for serious placement preparation and skill visibility.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-7 flex flex-col justify-between gap-6 hover:border-emerald-400/45 transition-colors">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Briefcase className="w-3.5 h-3.5 text-emerald-500" />
                  <span>01. Internship Kanban &amp; Table Tracker</span>
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                  Track every application stage from Saved to Offer
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  Switch between a six-column Kanban board and a searchable, paginated table. Record
                  stipends, OA deadlines, interview notes, and direct job links without clutter.
                </p>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-200 dark:border-emerald-500/15 text-xs">
                <div>
                  <p className="font-mono text-lg font-semibold text-slate-900 dark:text-emerald-300 tabular-nums">
                    6 Stages
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">Saved through Offer</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-semibold text-slate-900 dark:text-emerald-300 tabular-nums">
                    Live Query
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">Search &amp; stage filters</p>
                </div>
                <div>
                  <p className="font-mono text-lg font-semibold text-slate-900 dark:text-emerald-300 tabular-nums">
                    Deadlines
                  </p>
                  <p className="text-slate-500 dark:text-slate-400">Auto-sorted reminders</p>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-7 flex flex-col justify-between gap-6 hover:border-cyan-400/45 transition-colors">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Code2 className="w-3.5 h-3.5 text-cyan-400" />
                  <span>02. Interactive Skill Radar</span>
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                  Visualize domain balance in real time
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Adjust proficiency sliders across Frontend, Backend, AI/ML, Databases, Cloud, and
                  Core CS and watch your radar chart respond immediately.
                </p>
              </div>
              <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-emerald-500/15">
                {[
                  { name: 'React & TypeScript', pct: 88 },
                  { name: 'Python & Django REST', pct: 74 },
                  { name: 'Docker & CI/CD', pct: 42 },
                ].map((bar) => (
                  <div key={bar.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-300">{bar.name}</span>
                      <span className="font-mono text-emerald-600 dark:text-emerald-300 tabular-nums">
                        {bar.pct}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-emerald-950/70 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-400"
                        style={{ width: `${bar.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-7 flex flex-col justify-between gap-5 hover:border-emerald-400/45 transition-colors">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Award className="w-3.5 h-3.5 text-emerald-400" />
                  <span>03. Certificates &amp; Courses</span>
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                  Verify credentials &amp; study hours
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  Upload PDF or image certificates directly to your private vault and track active
                  course progress percentages.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 pt-3 border-t border-slate-200 dark:border-emerald-500/15">
                <Database className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>Authenticated uploads up to 5 MB</span>
              </div>
            </div>

            <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-7 flex flex-col justify-between gap-5 hover:border-cyan-400/45 transition-colors">
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                  <span>04. Backend-Integrated AI Career Coach</span>
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-white">
                  Structured gap analysis &amp; personalized learning roadmaps
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                  The server sends only your target role, branch, skills, and course progress to
                  Gemini to compute readiness scores, missing competencies, and phased weekly
                  action steps—with a deterministic rule-based fallback if the AI service is offline.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-200 dark:border-emerald-500/15 text-xs text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Server-side AI keys only</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>One-click skill creation</span>
                </div>
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Saved roadmap history</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Workflow Section */}
        <section
          id="workflow"
          className="max-w-7xl mx-auto px-6 py-16 border-t border-slate-200/80 dark:border-emerald-500/15"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                step: '01. Log Profile & Core Skills',
                desc: 'Create an authenticated student workspace, set your target engineering role, and map your current technical proficiency.',
              },
              {
                step: '02. Manage Internships & Proof',
                desc: 'Track applications across the Kanban board, monitor upcoming deadlines, and upload verified course certificates.',
              },
              {
                step: '03. Execute AI Roadmaps',
                desc: 'Generate structured skill-gap reports and add prioritized skills straight into your tracker to measure readiness.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 space-y-2.5"
              >
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">{item.step}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-emerald-500/15 py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <BrandOrbitalIcon className="w-4 h-4" />
            <span>SkillOrbit AI · Internship &amp; Skill Tracker</span>
          </div>
          <div className="flex items-center gap-5">
            <a
              href="/api/openapi.json"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-emerald-400"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>OpenAPI Spec</span>
            </a>
            <a href="/api/postman.json" className="hover:text-emerald-400">
              Postman Collection
            </a>
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="hover:text-emerald-400 cursor-pointer"
            >
              Sign In
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
