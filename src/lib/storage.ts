import { AppSettingsSchema } from "./schemas";
import type { AppSettings, ProjectSession } from "./types";

const KEYS = {
  sessions: "morden_warfare_sessions_v1",
  activeSessionId: "morden_warfare_active_session_v1",
  draftInput: "morden_warfare_draft_input_v1",
  settings: "morden_warfare_settings_v1",
} as const;

export const DEFAULT_SETTINGS: AppSettings = {
  preferredEngine: "deterministic",
  defaultQuestionMode: "email",
  strictQuoteVerification: true,
  autoSaveDrafts: true,
};

function isBrowser(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadSessions(): ProjectSession[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(KEYS.sessions);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ProjectSession[]) : [];
  } catch {
    return [];
  }
}

export function saveSessions(sessions: ProjectSession[]): void {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(KEYS.sessions, JSON.stringify(sessions));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function loadActiveSessionId(): string | null {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(KEYS.activeSessionId);
}

export function saveActiveSessionId(id: string | null): void {
  if (!isBrowser()) return;
  if (id === null) {
    window.localStorage.removeItem(KEYS.activeSessionId);
  } else {
    window.localStorage.setItem(KEYS.activeSessionId, id);
  }
}

export function loadDraftInput(): string {
  if (!isBrowser()) return "";
  return window.localStorage.getItem(KEYS.draftInput) ?? "";
}

export function saveDraftInput(text: string): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(KEYS.draftInput, text);
}

export function loadSettings(): AppSettings {
  if (!isBrowser()) return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = AppSettingsSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  if (!isBrowser()) return;
  window.localStorage.setItem(KEYS.settings, JSON.stringify(settings));
}

export function clearAllSessionStorage(): void {
  if (!isBrowser()) return;
  window.localStorage.removeItem(KEYS.sessions);
  window.localStorage.removeItem(KEYS.activeSessionId);
  window.localStorage.removeItem(KEYS.draftInput);
}
