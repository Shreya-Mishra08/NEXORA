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
import { ConfirmDialog } from './ConfirmDialog';
import type {
  Certificate,
  LearningProgress,
  LearningStatus,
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

const LEARNING_STATUSES: LearningStatus[] = ['Not Started', 'In Progress', 'Completed'];

interface CertDraftState {
  title: string;
  issuer: string;
  credentialId: string;
  credentialUrl: string;
  completionDate: string;
  skillsCovered: string;
}

const EMPTY_CERT_DRAFT: CertDraftState = {
  title: '',
  issuer: '',
  credentialId: '',
  credentialUrl: '',
  completionDate: '',
  skillsCovered: '',
};

interface CourseDraftState {
  courseTitle: string;
  platform: string;
  category: SkillCategory;
  progressPercent: number;
  hoursCompleted: number;
  totalHours: number;
  targetDate: string;
}

const EMPTY_COURSE_DRAFT: CourseDraftState = {
  courseTitle: '',
  platform: '',
  category: 'Backend',
  progressPercent: 0,
  hoursCompleted: 0,
  totalHours: 15,
  targetDate: '',
};

export function CertificatesLearningView() {
  const { addToast, getDraft, setDraft, clearDraft } = useApp();
  const [subTab, setSubTab] = useState<'certificates' | 'courses'>('certificates');
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [courses, setCourses] = useState<LearningProgress[]>([]);
  const [loading, setLoading] = useState(true);

  // Certificate Modal
  const [certModal, setCertModal] = useState(false);
  const savedCertDraft = getDraft<CertDraftState>('certificate-create');
  const [certDraft, setCertDraft] = useState<CertDraftState>(savedCertDraft ?? EMPTY_CERT_DRAFT);
  const [certFile, setCertFile] = useState<File | null>(null);
  const [savingCert, setSavingCert] = useState(false);

  // Course Modal
  const [courseModal, setCourseModal] = useState(false);
  const savedCourseDraft = getDraft<CourseDraftState>('course-create');
  const [courseDraft, setCourseDraft] = useState<CourseDraftState>(
    savedCourseDraft ?? EMPTY_COURSE_DRAFT
  );
  const [savingCourse, setSavingCourse] = useState(false);

  // File Preview Modal
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewName, setPreviewName] = useState<string>('');
  const [previewMime, setPreviewMime] = useState<string>('');

  // Destructive Confirmation
  const [deleteTarget, setDeleteTarget] = useState<
    | { kind: 'certificate'; item: Certificate }
    | { kind: 'course'; item: LearningProgress }
    | null
  >(null);
  const [deleting, setDeleting] = useState(false);

  const hasCertDraft = Boolean(
    savedCertDraft &&
      (savedCertDraft.title.trim() ||
        savedCertDraft.issuer.trim() ||
        savedCertDraft.skillsCovered.trim())
  );
  const hasCourseDraft = Boolean(
    savedCourseDraft && (savedCourseDraft.courseTitle.trim() || savedCourseDraft.platform.trim())
  );

  const updateCertDraft = (patch: Partial<CertDraftState>) => {
    setCertDraft((prev) => {
      const next = { ...prev, ...patch };
      setDraft('certificate-create', next);
      return next;
    });
  };

  const updateCourseDraft = (patch: Partial<CourseDraftState>) => {
    setCourseDraft((prev) => {
      const next = { ...prev, ...patch };
      setDraft('course-create', next);
      return next;
    });
  };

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
    if (!certDraft.title.trim() || !certDraft.issuer.trim()) {
      addToast('error', 'Title and issuer are required');
      return;
    }

    setSavingCert(true);
    try {
      const formData = new FormData();
      formData.append('title', certDraft.title.trim());
      formData.append('issuer', certDraft.issuer.trim());
      formData.append('credential_id', certDraft.credentialId.trim());
      formData.append('credential_url', certDraft.credentialUrl.trim());
      formData.append('completion_date', certDraft.completionDate);
      formData.append('skills_covered', certDraft.skillsCovered.trim());
      if (certFile) {
        formData.append('certificate_file', certFile);
      }

      await apiFetch('/api/certificates', {
        method: 'POST',
        body: formData,
      });

      addToast('success', 'Certificate added', certDraft.title.trim());
      clearDraft('certificate-create');
      setCertDraft(EMPTY_CERT_DRAFT);
      setCertFile(null);
      setCertModal(false);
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

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseDraft.courseTitle.trim() || !courseDraft.platform.trim()) {
      addToast('error', 'Course title and platform are required');
      return;
    }

    setSavingCourse(true);
    try {
      await apiFetch('/api/learning', {
        method: 'POST',
        body: JSON.stringify({
          course_title: courseDraft.courseTitle.trim(),
          platform: courseDraft.platform.trim(),
          category: courseDraft.category,
          progress_percent: courseDraft.progressPercent,
          hours_completed: courseDraft.hoursCompleted,
          total_hours: courseDraft.totalHours,
          target_date: courseDraft.targetDate,
        }),
      });
      addToast('success', 'Course added', courseDraft.courseTitle.trim());
      clearDraft('course-create');
      setCourseDraft(EMPTY_COURSE_DRAFT);
      setCourseModal(false);
      await loadAll();
    } catch (err) {
      addToast('error', 'Could not add course', err instanceof Error ? err.message : undefined);
    } finally {
      setSavingCourse(false);
    }
  };

  const handleUpdateCourse = async (
    course: LearningProgress,
    patch: Partial<Pick<LearningProgress, 'progress_percent' | 'hours_completed' | 'status'>>
  ) => {
    try {
      const res = await apiFetch<{ item: LearningProgress }>(`/api/learning/${course.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setCourses((prev) => prev.map((c) => (c.id === course.id ? res.item : c)));
      addToast('success', 'Course updated', `${course.course_title}`);
    } catch (err) {
      addToast('error', 'Update failed', err instanceof Error ? err.message : undefined);
    }
  };

  const handleUpdateCourseProgress = async (course: LearningProgress, nextPct: number) => {
    const nextHours = Number(((nextPct / 100) * course.total_hours).toFixed(1));
    await handleUpdateCourse(course, {
      progress_percent: nextPct,
      hours_completed: nextHours,
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      if (deleteTarget.kind === 'certificate') {
        await apiFetch(`/api/certificates/${deleteTarget.item.id}`, { method: 'DELETE' });
        setCertificates((prev) => prev.filter((c) => c.id !== deleteTarget.item.id));
        addToast('info', 'Certificate deleted', deleteTarget.item.title);
      } else {
        await apiFetch(`/api/learning/${deleteTarget.item.id}`, { method: 'DELETE' });
        setCourses((prev) => prev.filter((c) => c.id !== deleteTarget.item.id));
        addToast('info', 'Course removed', deleteTarget.item.course_title);
      }
      setDeleteTarget(null);
    } catch (err) {
      addToast('error', 'Delete failed', err instanceof Error ? err.message : undefined);
    } finally {
      setDeleting(false);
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
            <span>
              {subTab === 'certificates'
                ? hasCertDraft
                  ? 'Resume Certificate Draft'
                  : 'Add Certificate'
                : hasCourseDraft
                  ? 'Resume Course Draft'
                  : 'Add Course'}
            </span>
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
                    onClick={() => setDeleteTarget({ kind: 'certificate', item: cert })}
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
                    {course.platform} · {course.category}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    value={course.status}
                    onChange={(e) =>
                      handleUpdateCourse(course, { status: e.target.value as LearningStatus })
                    }
                    aria-label={`Status for ${course.course_title}`}
                    className="rounded-lg border border-slate-200 dark:border-emerald-500/25 bg-slate-50 dark:bg-[#070C0E] px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-emerald-200 cursor-pointer"
                  >
                    {LEARNING_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget({ kind: 'course', item: course })}
                    aria-label={`Delete ${course.course_title}`}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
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
              {hasCertDraft && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2 text-xs">
                  <span className="text-emerald-700 dark:text-emerald-300">
                    Unsaved certificate draft preserved.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      clearDraft('certificate-create');
                      setCertDraft(EMPTY_CERT_DRAFT);
                      setCertFile(null);
                    }}
                    className="font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-500 cursor-pointer"
                  >
                    Discard draft
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Certificate Title *
                </label>
                <input
                  type="text"
                  required
                  value={certDraft.title}
                  onChange={(e) => updateCertDraft({ title: e.target.value })}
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
                    value={certDraft.issuer}
                    onChange={(e) => updateCertDraft({ issuer: e.target.value })}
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
                    value={certDraft.completionDate}
                    onChange={(e) => updateCertDraft({ completionDate: e.target.value })}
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
                    value={certDraft.credentialId}
                    onChange={(e) => updateCertDraft({ credentialId: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Verification URL
                  </label>
                  <input
                    type="url"
                    value={certDraft.credentialUrl}
                    onChange={(e) => updateCertDraft({ credentialUrl: e.target.value })}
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
                  value={certDraft.skillsCovered}
                  onChange={(e) => updateCertDraft({ skillsCovered: e.target.value })}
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
                  Save &amp; Close Draft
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
              {hasCourseDraft && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2 text-xs">
                  <span className="text-emerald-700 dark:text-emerald-300">
                    Unsaved course draft preserved.
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      clearDraft('course-create');
                      setCourseDraft(EMPTY_COURSE_DRAFT);
                    }}
                    className="font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-500 cursor-pointer"
                  >
                    Discard draft
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Course Title *
                </label>
                <input
                  type="text"
                  required
                  value={courseDraft.courseTitle}
                  onChange={(e) => updateCourseDraft({ courseTitle: e.target.value })}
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
                    value={courseDraft.platform}
                    onChange={(e) => updateCourseDraft({ platform: e.target.value })}
                    placeholder="e.g. Coursera, Udemy"
                    className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Category
                  </label>
                  <select
                    value={courseDraft.category}
                    onChange={(e) =>
                      updateCourseDraft({ category: e.target.value as SkillCategory })
                    }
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
                    value={courseDraft.progressPercent}
                    onChange={(e) =>
                      updateCourseDraft({ progressPercent: Number(e.target.value) })
                    }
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
                    value={courseDraft.hoursCompleted}
                    onChange={(e) =>
                      updateCourseDraft({ hoursCompleted: Number(e.target.value) })
                    }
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
                    value={courseDraft.totalHours}
                    onChange={(e) => updateCourseDraft({ totalHours: Number(e.target.value) })}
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
                  value={courseDraft.targetDate}
                  onChange={(e) => updateCourseDraft({ targetDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 dark:border-emerald-500/25 bg-white dark:bg-[#080E11] px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCourseModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-emerald-500/25 text-xs font-medium cursor-pointer"
                >
                  Save &amp; Close Draft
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.kind === 'certificate' ? 'Delete certificate?' : 'Remove learning course?'
        }
        description={
          deleteTarget
            ? deleteTarget.kind === 'certificate'
              ? `This will permanently delete "${deleteTarget.item.title}" and any uploaded file.`
              : `This will remove "${deleteTarget.item.course_title}" from your learning tracker.`
            : ''
        }
        confirmLabel={deleteTarget?.kind === 'certificate' ? 'Delete Certificate' : 'Remove Course'}
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
