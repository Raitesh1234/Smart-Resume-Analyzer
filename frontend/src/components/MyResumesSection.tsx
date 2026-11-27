import { useEffect, useState, type FormEvent } from "react";
import {
  FileText,
  Upload,
  Download,
  Calendar,
  HardDrive,
  Sparkles,
  Eye,
  Pencil,
  Trash2,
  X,
  CheckCircle2,
} from "lucide-react";
import {
  ApiError,
  deleteResume,
  fetchResumeById,
  updateResume,
  type ResumeItem,
  type ResumeResponse,
} from "@/lib/api";

interface MyResumesSectionProps {
  resumes: ResumeItem[];
  selectedId: string | null;
  onSelectResume: (id: string) => void;
  onUploadClick: () => void;
  onAnalyzeClick: (id: string) => void;
  onDownloadReport: (resume: ResumeItem) => void;
  onResumeUpdated: (updated: ResumeItem) => void;
  onResumeDeleted: (deletedId: string) => void;
  searchQuery: string;
}

function formatBytes(bytes?: number | null): string {
  if (!bytes || bytes === 0) return "—";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function formatDate(iso?: string | null): string {
  if (!iso) return "Recent";
  try {
    const d = new Date(iso);
    return d.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return "Recent";
  }
}

export function MyResumesSection({
  resumes,
  selectedId,
  onSelectResume,
  onUploadClick,
  onAnalyzeClick,
  onDownloadReport,
  onResumeUpdated,
  onResumeDeleted,
  searchQuery,
}: MyResumesSectionProps) {
  const [viewingResume, setViewingResume] = useState<ResumeItem | null>(null);
  const [viewDetails, setViewDetails] = useState<ResumeResponse | null>(null);
  const [loadingView, setLoadingView] = useState(false);
  const [viewError, setViewError] = useState<string | null>(null);

  const [editingResume, setEditingResume] = useState<ResumeItem | null>(null);
  const [editFilename, setEditFilename] = useState("");
  const [editFile, setEditFile] = useState<File | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [deletingResume, setDeletingResume] = useState<ResumeItem | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const filtered = resumes.filter((r) =>
    r.filename.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    if (!viewingResume) {
      setViewDetails(null);
      setViewError(null);
      return;
    }

    let cancelled = false;
    setLoadingView(true);
    setViewError(null);
    setViewDetails(null);

    void fetchResumeById(viewingResume.id)
      .then((data) => {
        if (!cancelled) {
          setViewDetails(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setViewError(
            err instanceof ApiError
              ? err.detail
              : "Could not load resume details."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingView(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [viewingResume]);

  function openEditModal(item: ResumeItem) {
    setEditingResume(item);
    setEditFilename(item.filename);
    setEditFile(null);
    setEditError(null);
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingResume) return;

    const trimmedName = editFilename.trim();
    if (!trimmedName && !editFile) {
      setEditError("Enter a filename or choose a replacement PDF/DOCX file.");
      return;
    }

    setSavingEdit(true);
    setEditError(null);
    try {
      const updatedRes = await updateResume(editingResume.id, {
        filename: trimmedName || undefined,
        file: editFile ?? undefined,
      });

      const merged: ResumeItem = {
        ...editingResume,
        ...updatedRes,
        filename: updatedRes.filename || trimmedName || editingResume.filename,
        score:
          typeof updatedRes.score === "number"
            ? updatedRes.score
            : editingResume.score,
        score_breakdown:
          updatedRes.score_breakdown ?? editingResume.score_breakdown,
        matched_skills: updatedRes.matched_skills ?? editingResume.matched_skills,
        suggestions: updatedRes.suggestions ?? editingResume.suggestions,
      };

      onResumeUpdated(merged);
      setBannerMessage(`Updated "${merged.filename}".`);
      setEditingResume(null);
      setEditFile(null);
    } catch (err) {
      setEditError(
        err instanceof ApiError ? err.detail : "Failed to update resume."
      );
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingResume) return;
    const target = deletingResume;
    setDeletingId(target.id);
    setDeleteError(null);

    try {
      await deleteResume(target.id);
      onResumeDeleted(target.id);
      if (viewingResume?.id === target.id) {
        setViewingResume(null);
      }
      if (editingResume?.id === target.id) {
        setEditingResume(null);
      }
      setDeletingResume(null);
      setBannerMessage(`Deleted "${target.filename}".`);
    } catch (err) {
      setDeleteError(
        err instanceof ApiError ? err.detail : "Failed to delete resume."
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">
            My Resumes Repository
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            View extracted resume details, update files or names, delete old uploads, and run ATS analysis.
          </p>
        </div>
        <button
          type="button"
          onClick={onUploadClick}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 cursor-pointer"
        >
          <Upload className="h-4 w-4" />
          <span>Upload New Resume</span>
        </button>
      </div>

      {bannerMessage && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 text-xs sm:text-sm font-medium text-indigo-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
            <span>{bannerMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            aria-label="Dismiss message"
            className="text-indigo-600 hover:text-indigo-800 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Resumes List Table / Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <FileText className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-800">
              {searchQuery ? "No matching resumes found" : "No resumes uploaded yet"}
            </p>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              {searchQuery
                ? `No resumes match "${searchQuery}". Try a different keyword.`
                : "Upload your first PDF or DOCX resume to extract text, evaluate structure, and calculate ATS keyword compatibility."}
            </p>
          </div>
          <button
            type="button"
            onClick={onUploadClick}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>Upload Resume</span>
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-5">Resume Document</th>
                <th className="py-3 px-4">File Info</th>
                <th className="py-3 px-4">Uploaded</th>
                <th className="py-3 px-4">Score</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.map((item) => {
                const isSelected = item.id === selectedId;
                const score = item.score ?? null;
                const ext =
                  item.file_type ||
                  (item.filename.toLowerCase().endsWith(".docx") ? "docx" : "pdf");

                return (
                  <tr
                    key={item.id}
                    className={`transition-colors ${
                      isSelected ? "bg-indigo-50/60" : "hover:bg-slate-50/70"
                    }`}
                  >
                    {/* Document Name */}
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-bold text-[11px] uppercase ${
                            ext === "pdf"
                              ? "bg-rose-50 text-rose-600 border border-rose-100"
                              : "bg-blue-50 text-blue-600 border border-blue-100"
                          }`}
                        >
                          {ext}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 truncate max-w-xs sm:max-w-md">
                            {item.filename}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            ID: {item.id.slice(0, 8)}...
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* File Size */}
                    <td className="py-4 px-4 text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <HardDrive className="h-3.5 w-3.5 text-slate-400" />
                        <span>{formatBytes(item.file_size_bytes)}</span>
                      </div>
                    </td>

                    {/* Upload Date */}
                    <td className="py-4 px-4 text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" />
                        <span>{formatDate(item.created_at)}</span>
                      </div>
                    </td>

                    {/* Score */}
                    <td className="py-4 px-4">
                      {score !== null ? (
                        <span className="inline-flex items-center rounded-full bg-emerald-50 border border-emerald-200/60 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                          {Math.round(score)} / 100
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
                          Pending Score
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-4 px-5 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => onSelectResume(item.id)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                            isSelected
                              ? "bg-indigo-600 text-white"
                              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
                          }`}
                        >
                          {isSelected ? "Active" : "Select"}
                        </button>

                        <button
                          type="button"
                          onClick={() => setViewingResume(item)}
                          title="View Resume Details"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5 text-slate-600" />
                          <span className="hidden xl:inline">View</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditModal(item)}
                          title="Update Resume Name or File"
                          className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50/80 px-2 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 transition cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span className="hidden xl:inline">Update</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setDeletingResume(item);
                          }}
                          disabled={deletingId === item.id}
                          title="Delete Resume"
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50/80 px-2 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-100 disabled:opacity-50 transition cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span className="hidden xl:inline">Delete</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onAnalyzeClick(item.id)}
                          title="Run ATS Match Analysis"
                          className="rounded-lg border border-indigo-200 bg-indigo-50 p-1.5 text-indigo-700 hover:bg-indigo-100 transition cursor-pointer"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDownloadReport(item)}
                          title="Download Capstone JSON Report"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* View Resume Modal */}
      {viewingResume && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Resume Details"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-2xs"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {viewDetails?.filename || viewingResume.filename}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  ID: {viewingResume.id} · Size:{" "}
                  {formatBytes(
                    viewDetails?.file_size_bytes ?? viewingResume.file_size_bytes
                  )}{" "}
                  · Uploaded:{" "}
                  {formatDate(viewDetails?.created_at ?? viewingResume.created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingResume(null)}
                aria-label="Close view modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {loadingView && (
              <p className="text-xs text-slate-500">Loading resume details...</p>
            )}

            {viewError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {viewError}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Resume Score
                </p>
                <p className="mt-1 text-base font-bold text-slate-900">
                  {typeof (viewDetails?.score ?? viewingResume.score) === "number"
                    ? `${Math.round(
                        (viewDetails?.score ?? viewingResume.score) as number
                      )} / 100`
                    : "Pending"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  File Type
                </p>
                <p className="mt-1 text-base font-bold uppercase text-slate-900">
                  {viewDetails?.file_type || viewingResume.file_type || "PDF"}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 col-span-2 sm:col-span-1">
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  Word Count
                </p>
                <p className="mt-1 text-base font-bold text-slate-900">
                  {viewDetails?.word_count ?? viewingResume.word_count ?? "—"}
                </p>
              </div>
            </div>

            {(viewDetails?.matched_skills?.length ||
              viewingResume.matched_skills?.length) && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Detected Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    viewDetails?.matched_skills ??
                    viewingResume.matched_skills ??
                    []
                  ).map((skill) => (
                    <span
                      key={skill}
                      className="rounded-full bg-indigo-50 border border-indigo-200/70 px-2.5 py-0.5 text-xs font-medium text-indigo-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Extracted Resume Text
              </p>
              <pre className="max-h-60 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                {viewDetails?.raw_text ||
                  viewingResume.raw_text ||
                  "No extracted text available for this resume."}
              </pre>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => {
                  const target = viewingResume;
                  setViewingResume(null);
                  openEditModal(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Update Resume</span>
              </button>
              <button
                type="button"
                onClick={() => setViewingResume(null)}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Update Resume Modal */}
      {editingResume && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Update Resume"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-2xs"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Update Resume
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Rename the saved resume or upload a replacement PDF/DOCX file.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingResume(null)}
                aria-label="Close update modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {editError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {editError}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="edit-resume-filename"
                className="block text-xs font-semibold text-slate-700"
              >
                File Name
              </label>
              <input
                id="edit-resume-filename"
                type="text"
                value={editFilename}
                onChange={(e) => setEditFilename(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-resume-file"
                className="block text-xs font-semibold text-slate-700"
              >
                Replace File (Optional — PDF or DOCX)
              </label>
              <input
                id="edit-resume-file"
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                onChange={(e) => setEditFile(e.target.files?.[0] ?? null)}
                className="w-full rounded-xl border border-slate-300 p-2 text-xs text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
              />
              {editFile && (
                <p className="text-[11px] text-slate-500 truncate">
                  Replacement file: {editFile.name}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingResume(null)}
                disabled={savingEdit}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
              >
                {savingEdit ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Resume Confirmation Modal */}
      {deletingResume && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete Resume Confirmation"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-2xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">
                Delete Resume?
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Are you sure you want to permanently delete{" "}
                <span className="font-semibold text-slate-900">
                  {deletingResume.filename}
                </span>
                ? This action cannot be undone.
              </p>
            </div>

            {deleteError && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                {deleteError}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingResume(null)}
                disabled={deletingId === deletingResume.id}
                className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmDelete()}
                disabled={deletingId === deletingResume.id}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {deletingId === deletingResume.id ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
