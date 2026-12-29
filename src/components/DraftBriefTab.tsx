"use client";

import { useState } from "react";
import {
  Check,
  CheckSquare,
  Copy,
  Download,
  Edit3,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  Square,
  Trash2,
} from "lucide-react";
import {
  copyToClipboard,
  formatBriefForExport,
  formatChecklistForExport,
} from "@/lib/clipboard";
import type { DeliverableTask, EditableBrief, ProjectSession } from "@/lib/types";

interface DraftBriefTabProps {
  session: ProjectSession;
  onUpdateBrief: (brief: EditableBrief) => void;
  onSaveSession: () => void;
  onRestoreInitialBrief: () => void;
  onUpdateDeliverables: (deliverables: DeliverableTask[]) => void;
}

const BRIEF_FIELDS: Array<{
  key: keyof EditableBrief;
  label: string;
  rows: number;
}> = [
  { key: "projectOverview", label: "Project Overview", rows: 3 },
  { key: "confirmedScope", label: "Confirmed Scope", rows: 3 },
  { key: "deliverables", label: "Deliverables", rows: 3 },
  { key: "timeline", label: "Timeline", rows: 2 },
  { key: "budgetAndConstraints", label: "Budget and Constraints", rows: 3 },
  { key: "contentAndResponsibilities", label: "Content and Responsibilities", rows: 3 },
  { key: "definitionOfDone", label: "Definition of Done", rows: 2 },
];

export function DraftBriefTab({
  session,
  onUpdateBrief,
  onSaveSession,
  onRestoreInitialBrief,
  onUpdateDeliverables,
}: DraftBriefTabProps) {
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedChecklist, setCopiedChecklist] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [newTaskText, setNewTaskText] = useState("");
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editingTaskText, setEditingTaskText] = useState("");

  const handleFieldChange = (key: keyof EditableBrief, value: string) => {
    onUpdateBrief({
      ...session.brief,
      [key]: value,
    });
  };

  const handleCopyBrief = async () => {
    const text = formatBriefForExport(session, session.brief);
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2000);
    }
  };

  const handleDownloadMarkdown = () => {
    const text = formatBriefForExport(session, session.brief);
    const blob = new Blob([text], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = session.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    a.href = url;
    a.download = `${slug || "morden-warfare-brief"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSave = () => {
    onSaveSession();
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleToggleTask = (taskId: string) => {
    onUpdateDeliverables(
      session.deliverables.map((t) =>
        t.id === taskId ? { ...t, completed: !t.completed } : t
      )
    );
  };

  const handleAddManualTask = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newTaskText.trim();
    if (!text) return;

    const newTask: DeliverableTask = {
      id: `manual-${Date.now()}`,
      text,
      completed: false,
      quote: null,
      isManual: true,
    };
    onUpdateDeliverables([...session.deliverables, newTask]);
    setNewTaskText("");
  };

  const handleSaveTaskEdit = (taskId: string) => {
    const trimmed = editingTaskText.trim();
    if (!trimmed) return;
    onUpdateDeliverables(
      session.deliverables.map((t) =>
        t.id === taskId ? { ...t, text: trimmed } : t
      )
    );
    setEditingTaskId(null);
    setEditingTaskText("");
  };

  const handleDeleteTask = (taskId: string) => {
    onUpdateDeliverables(session.deliverables.filter((t) => t.id !== taskId));
  };

  const handleCopyChecklist = async () => {
    const ok = await copyToClipboard(formatChecklistForExport(session.deliverables));
    if (ok) {
      setCopiedChecklist(true);
      setTimeout(() => setCopiedChecklist(false), 2000);
    }
  };

  const completedTasks = session.deliverables.filter((t) => t.completed).length;
  const totalTasks = session.deliverables.length;
  const completionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-charcoal-700 bg-charcoal-950/60 p-3">
        <div className="text-xs text-slate-400">
          Unconfirmed fields default to{" "}
          <span className="font-mono text-slate-200">&quot;To be confirmed&quot;</span>.
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover"
          >
            {savedNotice ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
            <span>{savedNotice ? "Saved" : session.saved ? "Update Saved Brief" : "Save Brief"}</span>
          </button>
          <button
            type="button"
            onClick={onRestoreInitialBrief}
            className="inline-flex items-center gap-1.5 rounded-md border border-charcoal-600 bg-charcoal-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-charcoal-700"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Restore Auto-Brief</span>
          </button>
          <button
            type="button"
            onClick={handleCopyBrief}
            className="inline-flex items-center gap-1.5 rounded-md border border-charcoal-600 bg-charcoal-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-charcoal-700"
          >
            {copiedBrief ? <Check className="h-3.5 w-3.5 text-accent" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copiedBrief ? "Copied Brief" : "Copy Full Brief"}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-charcoal-600 bg-charcoal-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-charcoal-700"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export .md</span>
          </button>
        </div>
      </div>

      {/* Editable Brief Fields */}
      <div className="space-y-4">
        {BRIEF_FIELDS.map((field) => {
          const val = session.brief[field.key];
          const isTbc = val.trim() === "To be confirmed";
          return (
            <div key={field.key} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor={`brief-${field.key}`}
                  className="text-xs font-semibold uppercase tracking-wider text-slate-300"
                >
                  {field.label}
                </label>
                {isTbc && (
                  <span className="rounded border border-dashed border-slate-500/50 bg-charcoal-950 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-300">
                    To be confirmed
                  </span>
                )}
              </div>
              <textarea
                id={`brief-${field.key}`}
                rows={field.rows}
                value={val}
                onChange={(e) => handleFieldChange(field.key, e.target.value)}
                className="w-full rounded-lg border border-charcoal-700 bg-charcoal-950 px-3 py-2 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-accent focus:outline-none"
              />
            </div>
          );
        })}
      </div>

      {/* Deliverables Checklist */}
      <div className="rounded-xl border border-charcoal-700 bg-charcoal-950/60 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-charcoal-700 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Verified Deliverables Checklist
            </h3>
            <p className="text-xs text-slate-400">
              Only verified CONFIRMED deliverables or manually confirmed tasks appear here.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-slate-300">
              {completedTasks}/{totalTasks} ({completionPct}%)
            </span>
            <button
              type="button"
              onClick={handleCopyChecklist}
              className="inline-flex items-center gap-1.5 rounded-md border border-charcoal-600 bg-charcoal-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-charcoal-700"
            >
              {copiedChecklist ? (
                <Check className="h-3.5 w-3.5 text-accent" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedChecklist ? "Copied" : "Copy Checklist"}</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-charcoal-800">
          <div
            className="h-full rounded-full bg-accent transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>

        {session.deliverables.length === 0 ? (
          <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-charcoal-700 bg-charcoal-900 p-3 text-xs text-slate-400">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
            <span>
              No deliverables were explicitly confirmed in the client message. Uncertain items
              are NOT auto-converted. Resolve client questions or add a manually confirmed
              deliverable below.
            </span>
          </div>
        ) : (
          <ul className="mt-4 space-y-2">
            {session.deliverables.map((task) => (
              <li
                key={task.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-charcoal-700 bg-charcoal-900 p-3"
              >
                <div className="flex flex-1 items-start gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleToggleTask(task.id)}
                    className="mt-0.5 text-slate-300 hover:text-accent"
                    aria-label={
                      task.completed
                        ? `Mark "${task.text}" incomplete`
                        : `Mark "${task.text}" complete`
                    }
                  >
                    {task.completed ? (
                      <CheckSquare className="h-4 w-4 text-accent" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>

                  {editingTaskId === task.id ? (
                    <div className="flex flex-1 gap-2">
                      <input
                        type="text"
                        value={editingTaskText}
                        onChange={(e) => setEditingTaskText(e.target.value)}
                        className="flex-1 rounded border border-charcoal-600 bg-charcoal-950 px-2 py-1 text-xs text-slate-100 focus:border-accent focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleSaveTaskEdit(task.id)}
                        className="rounded bg-accent px-2 py-1 text-xs text-white"
                      >
                        Save
                      </button>
                    </div>
                  ) : (
                    <div className="flex-1 space-y-1">
                      <p
                        className={`text-sm ${
                          task.completed
                            ? "text-slate-400 line-through"
                            : "text-slate-100"
                        }`}
                      >
                        {task.text}
                      </p>
                      {task.quote ? (
                        <p className="font-mono text-[11px] text-slate-400">
                          Quote [{task.quote.startIndex}–{task.quote.endIndex}]: &quot;
                          {task.quote.text}&quot;
                        </p>
                      ) : (
                        <p className="text-[11px] text-blue-300">
                          Manually confirmed by user
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTaskId(task.id);
                      setEditingTaskText(task.text);
                    }}
                    className="rounded p-1 text-slate-400 hover:bg-charcoal-800 hover:text-slate-200"
                    aria-label="Edit deliverable"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteTask(task.id)}
                    className="rounded p-1 text-slate-400 hover:bg-charcoal-800 hover:text-rose-300"
                    aria-label="Delete deliverable"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {/* Add Manually Confirmed Deliverable */}
        <form onSubmit={handleAddManualTask} className="mt-4 flex gap-2">
          <input
            type="text"
            value={newTaskText}
            onChange={(e) => setNewTaskText(e.target.value)}
            placeholder="Add manually confirmed deliverable..."
            className="flex-1 rounded-lg border border-charcoal-700 bg-charcoal-900 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newTaskText.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-charcoal-600 bg-charcoal-800 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-charcoal-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Confirmed</span>
          </button>
        </form>
      </div>
    </div>
  );
}
