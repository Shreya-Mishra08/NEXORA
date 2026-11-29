import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  ExternalLink,
  FileText,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { apiFetch, fetchAuthenticatedFileBlob } from '../lib/api';
import { useApp } from '../context/AppContext';
import type {
  Certificate,
  LearningProgress,
  SkillCategory,
} from '../types/skillorbit';

const CATEGORIES: SkillCategory[] = [
  'Frontend',
  'Backend',
  'AI / ML',
  'Database',
  'Cloud & DevOps',
  'Core CS',
];

export function CertificatesLearningView() {
  const { addToast } = useApp();
  const [subTab, setSubTab] = useState<'certificates' | 'courses'>('certificates');
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [courses, setCourses] = useState<LearningProgress[]>([]);
  const [loading, setLoading] = useState(true);

  // Certificate Modal
  const [certModal, setCertModal] = useState(false);
  const [certTitle, setCertTitle] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certId, setCertId] = useState('');
  const [certUrl, setCertUrl] = useState('');
  const [certDate, setCertDate] = useState('');
  const [certSkills, setCertSkills] = useState('');
  const [certFile, setCertFile] = useState<File | null>(null);
  const [savingCert, setSavingCert] = useState(false);

  // Course Modal
  const [courseModal, setCourseModal] = useState(false);
  const [courseTitle, setCourseTitle] = useState('');
  const [platform, setPlatform] = useState('');
  const [courseCat, setCourseCat] = useState<SkillCategory>('Backend');
  const [progressPercent, setProgressPercent] = useState(0);
  const [hoursCompleted, setHoursCompleted] = useState(0);
  const [totalHours, setTotalHours] = useState(15);
  const [targetDate, setTargetDate] = useState('');
  const [savingCourse, setSavingCourse] = useState(false);

  // File Preview Modal
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string>('');
  const [previewMime, setPreviewMime] = useState<string>('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [certRes, courseRes] = await Promise.all([
        apiFetch<{ items: Certificate[] }>('/api/certificates'),
        apiFetch<{ items: LearningProgress[] }>('/api/learning'),
      ]);
      setCertificates(certRes.items);
      setCourses(courseRes.items);
    } catch (err) {
      addToast('error', 'Failed to load records', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleCreateCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certTitle.trim() || !certIssuer.trim()) {
      addToast('error', 'Title and issuer are required');
      return;
    }

    setSavingCert(true);
    try {
      const formData = new FormData();
      formData.append('title', certTitle.trim());
      formData.append('issuer', certIssuer.trim());
      formData.append('credential_id', certId.trim());
      formData.append('credential_url', certUrl.trim());
      formData.append('completion_date', certDate);
      formData.append('skills_covered', certSkills.trim());
      if (certFile) {
        formData.append('certificate_file', certFile);
      }

      await apiFetch('/api/certificates', {
        method: 'POST',
        body: formData,
      });

      addToast('success', 'Certificate added', certTitle.trim());
      setCertModal(false);
      setCertTitle('');
      setCertIssuer('');
      setCertId('');
      setCertUrl('');
      setCertDate('');
      setCertSkills('');
      setCertFile(null);
      await loadAll();
    } catch (err) {
      addToast('error', 'Upload failed', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingCert(false);
    }
  };

  const handleOpenFile = async (cert: Certificate) => {
    try {
      const blob = await fetchAuthenticatedFileBlob(`/api/certificates/${cert.id}/file`);
      const objectUrl = URL.createObjectURL(blob);
      setPreviewUrl(objectUrl);
      setPreviewName(cert.file_name || cert.title);
      setPreviewMime(blob.type);
    } catch (err) {
      addToast('error', 'Cannot preview file', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteCert = async (cert: Certificate) => {
    try {
      await apiFetch(`/api/certificates/${cert.id}`, { method: 'DELETE' });
      setCertificates((prev) => prev.filter((c) => c.id !== cert.id));
      addToast('info', 'Certificate deleted', cert.title);
    } catch (err) {
      addToast('error', 'Delete failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTitle.trim() || !platform.trim()) {
      addToast('error', 'Course title and platform are required');
      return;
    }

    setSavingCourse(true);
    try {
      await apiFetch('/api/learning', {
        method: 'POST',
        body: JSON.stringify({
          course_title: courseTitle.trim(),
          platform: platform.trim(),
          category: courseCat,
          progress_percent: progressPercent,
          hours_completed: hoursCompleted,
          total_hours: totalHours,
          target_date: targetDate,
        }),
      });
      addToast('success', 'Course added', courseTitle.trim());
      setCourseModal(false);
      setCourseTitle('');
      setPlatform('');
      setProgressPercent(0);
      setHoursCompleted(0);
      await loadAll();
    } catch (err) {
      addToast('error', 'Could not add course', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingCourse(false);
    }
  };

  const handleUpdateCourseProgress = async (course: LearningProgress, nextPct: number) => {
    const nextHours = Number(((nextPct / 100) * course.total_hours).toFixed(1));
    try {
      const res = await apiFetch<{ item: LearningProgress }>(`/api/learning/${course.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          progress_percent: nextPct,
          hours_completed: nextHours,
        }),
      });
      setCourses((prev) => prev.map((c) => (c.id === course.id ? res.item : c)));
      addToast('success', 'Course progress saved', `${course.course_title}: ${nextPct}%`);
    } catch (err) {
      addToast('error', 'Update failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleDeleteCourse = async (course: LearningProgress) => {
    try {
      await apiFetch(`/api/learning/${course.id}`, { method: 'DELETE' });
      setCourses((prev) => prev.filter((c) => c.id !== course.id));
      addToast('info', 'Course removed', course.course_title);
    } catch (err) {
      addToast('error', 'Delete failed', err instanceof Error ? err.message : undefined);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Certificates &amp; Learning Progress
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Upload verified credentials and track active coursework hours
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="flex items-center p-1 rounded-xl bg-slate-200/70 dark:bg-[#0B1215] border border-slate-300/60 dark:border-emerald-500/20">
            <button
              type="button"
              onClick={() => setSubTab('certificates')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                subTab === 'certificates'
                  ? 'bg-white dark:bg-emerald-500/15 text-slate-900 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              <span>Certificates ({certificates.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('courses')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                subTab === 'courses'
                  ? 'bg-white dark:bg-emerald-500/15 text-slate-900 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Courses ({courses.length})</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => (subTab === 'certificates' ? setCertModal(true) : setCourseModal(true))}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 shadow-[0_0_16px_rgba(16,185,129,0.25)] whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{subTab === 'certificates' ? 'Add Certificate' : 'Add Course'}</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          {[0, 1].map((i) => (
            <div key={i} className="h-44 rounded-2xl bg-slate-200 dark:bg-emerald-950/30" />
          ))}
        </div>
      ) : subTab === 'certificates' ? (
        certificates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#0B1215] p-12 text-center space-y-3">
            <p className="text-base font-semibold text-slate-900 dark:text-white">
              No certificates uploaded yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Store your course certificates, completion dates, credential IDs, and PDF/image files.
            </p>
            <button
              type="button"
              onClick={() => setCertModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Upload First Certificate</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                      {cert.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {cert.issuer}
                      {cert.completion_date ? ` · Issued ${cert.completion_date}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCert(cert)}
                    aria-label={`Delete ${cert.title}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {cert.skills_covered && (
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Skills: {cert.skills_covered}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-emerald-500/15 text-xs">
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    {cert.credential_id ? `ID: ${cert.credential_id}` : 'No credential ID'}
                  </span>
                  <div className="flex items-center gap-2.5">
                    {cert.file_path && (
                      <button
                        type="button"
                        onClick={() => handleOpenFile(cert)}
                        className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium hover:underline cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>View File</span>
                      </button>
                    )}
                    {cert.credential_url && (
                      <a
                        href={cert.credential_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                      >
                        <span>Verify</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : courses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#0B1215] p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No learning courses tracked yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Log courses you are currently taking so the AI Career Coach reflects your active momentum.
          </p>
          <button
            type="button"
            onClick={() => setCourseModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add First Course</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((course) => (
            <div
              key={course.id}
              className="rounded-2xl border border-slate-200 dark:border-emerald-500/20 bg-white dark:bg-[#0B1215] p-5 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {course.course_title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {course.platform} · {course.category} · {course.status}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCourse(course)}
                  aria-label={`Delete ${course.course_title}`}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {course.hours_completed} / {course.total_hours} hrs
                  </span>
                  <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-300 tabular-nums">
                    {course.progress_percent}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={course.progress_percent}
                  onChange={(e) => {
                    const pct = Number(e.target.value);
                    setCourses((prev) =>
                      prev.map((c) => (c.id === course.id ? { ...c, progress_percent: pct } : c))
                    );
                  }}
                  onMouseUp={(e) =>
                    handleUpdateCourseProgress(
                      course,
                      Number((e.target as HTMLInputElement).value)
                    )
                  }
                  onTouchEnd={(e) =>
                    handleUpdateCourseProgress(
                      course,
                      Number((e.target as HTMLInputElement).value)
                    )
                  }
                  aria-label={`Progress for ${course.course_title}`}
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              {course.target_date && (
                <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  Target completion: {course.target_date}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Certificate Modal */}
      {certModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-emerald-500/25 bg-white dark:bg-[#0B1215] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-emerald-500/15">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                Add Certificate
              </h2>
              <button
                type="button"
                onClick={() => setCertModal(false)}
                className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCertificate} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Certificate Title *
                </label>
                <input
                  type="text"
                  required
                  value={certTitle}
                  onChange={(e) => setCertTitle(e.target.value)}
                  placeholder="e.g. AWS Certified Cloud Practitioner"
                  className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Issuer *
                  </label>
                  <input
                    type="text"
                    required
                    value={certIssuer}
                    onChange={(e) => setCertIssuer(e.target.value)}
                    placeholder="e.g. Amazon Web Services"
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Completion Date
                  </label>
                  <input
                    type="date"
                    value={certDate}
                    onChange={(e) => setCertDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Credential ID
                  </label>
                  <input
                    type="text"
                    value={certId}
                    onChange={(e) => setCertId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Verification URL
                  </label>
                  <input
                    type="url"
                    value={certUrl}
                    onChange={(e) => setCertUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Skills Covered
                </label>
                <input
                  type="text"
                  value={certSkills}
                  onChange={(e) => setCertSkills(e.target.value)}
                  placeholder="e.g. IAM, S3, Cloud Networking"
                  className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Certificate File (PDF, PNG, JPG, WEBP up to 5MB)
                </label>
                <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-emerald-500/25 p-4 text-xs text-slate-600 dark:text-slate-400 hover:border-emerald-500 cursor-pointer">
                  <Upload className="w-4 h-4" />
                  <span>{certFile ? certFile.name : 'Choose certificate file'}</span>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg,.webp"
                    onChange={(e) => setCertFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCertModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-emerald-500/25 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCert}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 cursor-pointer disabled:opacity-60"
                >
                  {savingCert ? 'Uploading...' : 'Save Certificate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Course Modal */}
      {courseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-emerald-500/25 bg-white dark:bg-[#0B1215] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-emerald-500/15">
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">Add Course</h2>
              <button
                type="button"
                onClick={() => setCourseModal(false)}
                className="p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCourse} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Course Title *
                </label>
                <input
                  type="text"
                  required
                  value={courseTitle}
                  onChange={(e) => setCourseTitle(e.target.value)}
                  placeholder="e.g. System Design for Scale"
                  className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Platform *
                  </label>
                  <input
                    type="text"
                    required
                    value={platform}
                    onChange={(e) => setPlatform(e.target.value)}
                    placeholder="e.g. Coursera, Udemy"
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={courseCat}
                    onChange={(e) => setCourseCat(e.target.value as SkillCategory)}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Progress %
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={progressPercent}
                    onChange={(e) => setProgressPercent(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Hours Done
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={hoursCompleted}
                    onChange={(e) => setHoursCompleted(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Total Hours
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={totalHours}
                    onChange={(e) => setTotalHours(Number(e.target.value))}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Target Completion Date
                </label>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCourseModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-emerald-500/25 text-xs font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCourse}
                  className="px-5 py-2 rounded-xl text-xs font-bold text-slate-950 bg-gradient-to-r from-emerald-400 to-cyan-400 hover:from-emerald-300 hover:to-cyan-300 cursor-pointer disabled:opacity-60"
                >
                  {savingCourse ? 'Saving...' : 'Save Course'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Authenticated File Preview Modal */}
      {previewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-xs">
          <div className="w-full max-w-3xl rounded-2xl border border-emerald-500/25 bg-white dark:bg-[#0B1215] overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-emerald-500/15">
              <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                {previewName}
              </p>
              <div className="flex items-center gap-3">
                <a
                  href={previewUrl}
                  download={previewName}
                  className="text-xs font-medium text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(previewUrl);
                    setPreviewUrl(null);
                  }}
                  className="p-1 text-slate-400 hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-4 bg-slate-100 dark:bg-[#05080A] flex items-center justify-center max-h-[75vh] overflow-auto">
              {previewMime.includes('pdf') ? (
                <iframe src={previewUrl} title={previewName} className="w-full h-[65vh] rounded-lg" />
              ) : (
                <img
                  src={previewUrl}
                  alt={previewName}
                  className="max-h-[65vh] rounded-lg object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
