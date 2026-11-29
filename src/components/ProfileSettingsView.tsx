import React, { useState } from 'react';
import { Download, ExternalLink, FileCode2, Loader2, Moon, Save, Sun } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { StudentProfile } from '../types/skillorbit';

export function ProfileSettingsView() {
  const { profile, setProfileState, theme, setThemeMode, addToast } = useApp();

  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [college, setCollege] = useState(profile?.college || '');
  const [branch, setBranch] = useState(profile?.branch || '');
  const [semester, setSemester] = useState(String(profile?.semester || 6));
  const [graduationYear, setGraduationYear] = useState(String(profile?.graduation_year || 2027));
  const [careerGoal, setCareerGoal] = useState(profile?.career_goal || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [githubUrl, setGithubUrl] = useState(profile?.github_url || '');
  const [linkedinUrl, setLinkedinUrl] = useState(profile?.linkedin_url || '');
  const [emailReminders, setEmailReminders] = useState(Boolean(profile?.email_reminders));
  const [weeklyDigest, setWeeklyDigest] = useState(Boolean(profile?.weekly_digest));
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (fullName.trim().length < 2) {
      addToast('error', 'Full name must be at least 2 characters');
      return;
    }

    setSaving(true);
    try {
      const res = await apiFetch<{ profile: StudentProfile }>('/api/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          full_name: fullName.trim(),
          college: college.trim(),
          branch: branch.trim(),
          semester: Number(semester) || 6,
          graduation_year: Number(graduationYear) || 2027,
          career_goal: careerGoal.trim(),
          bio: bio.trim(),
          github_url: githubUrl.trim(),
          linkedin_url: linkedinUrl.trim(),
          theme_preference: theme,
          email_reminders: emailReminders,
          weekly_digest: weeklyDigest,
        }),
      });
      setProfileState(res.profile);
      addToast('success', 'Profile saved', 'Your career settings have been updated.');
    } catch (err) {
      addToast('error', 'Could not save profile', err instanceof Error ? err.message : undefined);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Profile &amp; Settings
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Manage academic profile, career goal, theme preferences, and API documentation
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Profile Form */}
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-8 rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 space-y-5"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Student Academic &amp; Career Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Email Address
              </label>
              <input
                type="email"
                disabled
                value={profile?.email || ''}
                className="w-full rounded-xl border border-slate-200 dark:border-emerald-500/15 bg-slate-100 dark:bg-[#080E11]/60 px-3.5 py-2.5 text-sm text-slate-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                College / University
              </label>
              <input
                type="text"
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Engineering Branch / Major
              </label>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Current Semester
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Graduation Year
              </label>
              <input
                type="number"
                min={2024}
                max={2035}
                value={graduationYear}
                onChange={(e) => setGraduationYear(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Target Career Goal
              </label>
              <input
                type="text"
                value={careerGoal}
                onChange={(e) => setCareerGoal(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Short Bio / Focus Areas
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                GitHub URL
              </label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                LinkedIn URL
              </label>
              <input
                type="url"
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                placeholder="https://linkedin.com/in/..."
                className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-emerald-500/15 space-y-3">
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="text-slate-700 dark:text-slate-300">
                Application deadline reminder preferences
              </span>
              <input
                type="checkbox"
                checked={emailReminders}
                onChange={(e) => setEmailReminders(e.target.checked)}
                className="accent-emerald-500 w-4 h-4"
              />
            </label>
            <label className="flex items-center justify-between text-xs cursor-pointer">
              <span className="text-slate-700 dark:text-slate-300">
                Weekly skill &amp; learning progress digest
              </span>
              <input
                type="checkbox"
                checked={weeklyDigest}
                onChange={(e) => setWeeklyDigest(e.target.checked)}
                className="accent-emerald-500 w-4 h-4"
              />
            </label>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_16px_rgba(16,185,129,0.25)] cursor-pointer disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
            </button>
          </div>
        </form>

        {/* Preferences & Project Deliverables Card */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Appearance Theme
            </h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setThemeMode('dark')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                  theme === 'dark'
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-200 dark:border-emerald-500/20 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Moon className="w-4 h-4" />
                <span>Obsidian Dark</span>
              </button>
              <button
                type="button"
                onClick={() => setThemeMode('light')}
                className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-semibold cursor-pointer ${
                  theme === 'light'
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-700'
                    : 'border-slate-200 dark:border-emerald-500/20 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Sun className="w-4 h-4" />
                <span>Light Slate</span>
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 space-y-4">
            <div className="flex items-center gap-2">
              <FileCode2 className="w-4 h-4 text-emerald-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                API &amp; Project Deliverables
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Test live endpoints with OpenAPI / Swagger JSON or Postman, and inspect the included
              Django + DRF + MySQL + Next.js reference deliverables in{' '}
              <code className="font-mono text-[11px] text-emerald-600 dark:text-emerald-300">
                /project-deliverables
              </code>
              .
            </p>

            <div className="space-y-2.5">
              <a
                href="/api/openapi.json"
                target="_blank"
                rel="noreferrer"
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-emerald-500/20 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-emerald-500/50 transition-colors"
              >
                <span>OpenAPI 3.0 Swagger Spec</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </a>
              <a
                href="/api/postman.json"
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-emerald-500/20 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-cyan-500/50 transition-colors"
              >
                <span>Download Postman Collection</span>
                <Download className="w-3.5 h-3.5 text-slate-400" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
