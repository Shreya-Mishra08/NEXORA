import React, { useMemo, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileCode2,
  KeyRound,
  Loader2,
  Moon,
  RotateCcw,
  Save,
  ShieldAlert,
  Sun,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { StudentProfile } from '../types/skillorbit';
import { ConfirmDialog } from './ConfirmDialog';

export function ProfileSettingsView() {
  const { profile, setProfileState, deleteAccount, theme, setThemeMode, addToast } = useApp();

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

  // Change Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Account Deletion State
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const isDirty = useMemo(() => {
    if (!profile) return false;
    return (
      fullName !== (profile.full_name || '') ||
      college !== (profile.college || '') ||
      branch !== (profile.branch || '') ||
      semester !== String(profile.semester || 6) ||
      graduationYear !== String(profile.graduation_year || 2027) ||
      careerGoal !== (profile.career_goal || '') ||
      bio !== (profile.bio || '') ||
      githubUrl !== (profile.github_url || '') ||
      linkedinUrl !== (profile.linkedin_url || '') ||
      emailReminders !== Boolean(profile.email_reminders) ||
      weeklyDigest !== Boolean(profile.weekly_digest)
    );
  }, [
    profile,
    fullName,
    college,
    branch,
    semester,
    graduationYear,
    careerGoal,
    bio,
    githubUrl,
    linkedinUrl,
    emailReminders,
    weeklyDigest,
  ]);

  const handleResetForm = () => {
    if (!profile) return;
    setFullName(profile.full_name || '');
    setCollege(profile.college || '');
    setBranch(profile.branch || '');
    setSemester(String(profile.semester || 6));
    setGraduationYear(String(profile.graduation_year || 2027));
    setCareerGoal(profile.career_goal || '');
    setBio(profile.bio || '');
    setGithubUrl(profile.github_url || '');
    setLinkedinUrl(profile.linkedin_url || '');
    setEmailReminders(Boolean(profile.email_reminders));
    setWeeklyDigest(Boolean(profile.weekly_digest));
    addToast('info', 'Form reset to saved profile');
  };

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

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      addToast('error', 'New password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      addToast('error', 'Passwords do not match');
      return;
    }
    setUpdatingPassword(true);
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword,
        }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      addToast('success', 'Password changed', 'Your account credentials have been updated.');
    } catch (err) {
      addToast('error', 'Password update failed', err instanceof Error ? err.message : undefined);
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleOpenDeleteConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deletePassword) {
      addToast('error', 'Enter your password to confirm account deletion');
      return;
    }
    setDeleteModalOpen(true);
  };

  const handleConfirmDeleteAccount = async () => {
    setDeletingAccount(true);
    try {
      await deleteAccount(deletePassword);
      setDeleteModalOpen(false);
      addToast('info', 'Account deleted', 'All your workspace records have been removed.');
    } catch (err) {
      setDeleteModalOpen(false);
      addToast('error', 'Account deletion failed', err instanceof Error ? err.message : undefined);
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Profile &amp; Settings
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage academic profile, career goal, security, theme preferences, and API documentation
          </p>
        </div>
        {isDirty && (
          <span className="text-xs font-medium text-amber-600 dark:text-amber-300">
            Unsaved profile changes
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Profile Form + Security & Account Management */}
        <div className="lg:col-span-8 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 space-y-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Student Academic &amp; Career Details
              </h2>
              {isDirty && (
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>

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

          {/* Security: Change Password */}
          <form
            onSubmit={handleChangePassword}
            className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-6 space-y-4"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-emerald-500" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Password &amp; Security
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 chars"
                  className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={updatingPassword}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-xs font-semibold text-emerald-700 dark:text-emerald-300 cursor-pointer disabled:opacity-60"
              >
                {updatingPassword && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{updatingPassword ? 'Updating...' : 'Update Password'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Theme, Deliverables, Account Deletion */}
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
                NEXORA API &amp; Deliverables
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Test live NEXORA endpoints with OpenAPI / Swagger JSON or Postman, and inspect the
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
                <span>NEXORA OpenAPI 3.0 Spec</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
              </a>
              <a
                href="/api/postman.json"
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-emerald-500/20 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-cyan-500/50 transition-colors"
              >
                <span>Download NEXORA Postman Collection</span>
                <Download className="w-3.5 h-3.5 text-slate-400" />
              </a>
            </div>
          </div>

          {/* Account Management Danger Zone */}
          <form
            onSubmit={handleOpenDeleteConfirm}
            className="rounded-2xl border border-rose-500/25 bg-white dark:bg-[#0B1215] p-6 space-y-3"
          >
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <ShieldAlert className="w-4 h-4" />
              <h2 className="text-base font-semibold">Delete Account</h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              Permanently deletes your NEXORA profile, internship records, skills, certificates, and
              AI roadmaps.
            </p>
            <input
              type="password"
              value={deletePassword}
              onChange={(e) => setDeletePassword(e.target.value)}
              placeholder="Confirm current password"
              aria-label="Current password for account deletion"
              className="w-full rounded-xl border border-rose-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <button
              type="submit"
              className="w-full py-2 px-4 rounded-xl border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-xs font-semibold text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
            >
              Delete My Account
            </button>
          </form>
        </div>
      </div>

      <ConfirmDialog
        open={deleteModalOpen}
        title="Permanently delete your account?"
        description="This action cannot be undone. Your student profile, internships, skills, certificates, uploaded files, and AI roadmap history will be erased."
        confirmLabel="Yes, Delete Account"
        loading={deletingAccount}
        onCancel={() => setDeleteModalOpen(false)}
        onConfirm={handleConfirmDeleteAccount}
      />
    </div>
  );
}
