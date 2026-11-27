// In-memory runtime session store (no localStorage / IndexedDB)
// Cleanly shared across /, /studio, /findings, and /proof, and wiped on "Wipe Memory".

import {
  createAllEnabledCategories,
  type CategoryFilterMap,
} from '../engine/sessionPipeline';
import type {
  EntityType,
  InputKind,
  PopulationId,
  RedactionMode,
  SessionEvent,
  SessionEventTone,
} from '../engine/types';
import { SAMPLES } from '../samples';

export interface StudioSessionState {
  rawText: string;
  fileName: string;
  inputKind: InputKind;
  mode: RedactionMode;
  typed: boolean;
  xray: boolean;
  generalized: boolean;
  populationId: PopulationId;
  enabledCategories: CategoryFilterMap;
  syncScroll: boolean;
  events: SessionEvent[];
}

function makeEvent(tone: SessionEventTone, title: string, detail: string): SessionEvent {
  return {
    id: `ev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    tone,
    title,
    detail,
  };
}

const defaultSession: StudioSessionState = {
  rawText: SAMPLES[0].text,
  fileName: SAMPLES[0].fileName,
  inputKind: SAMPLES[0].kind,
  mode: 'full',
  typed: true,
  xray: true,
  generalized: false,
  populationId: 'pune',
  enabledCategories: createAllEnabledCategories(),
  syncScroll: true,
  events: [
    makeEvent(
      'info',
      'Session initialized',
      `Mounted default sample "${SAMPLES[0].fileName}" in volatile memory.`,
    ),
  ],
};

let activeSession: StudioSessionState = { ...defaultSession };
const listeners = new Set<(state: StudioSessionState) => void>();

function notify() {
  listeners.forEach((fn) => fn(activeSession));
}

export function getSession(): StudioSessionState {
  return activeSession;
}

export function setSession(updates: Partial<StudioSessionState>): void {
  activeSession = { ...activeSession, ...updates };
  notify();
}

export function pushSessionEvent(
  tone: SessionEventTone,
  title: string,
  detail: string,
): void {
  const next = [makeEvent(tone, title, detail), ...activeSession.events].slice(0, 60);
  activeSession = { ...activeSession, events: next };
  notify();
}

export function toggleCategoryFilter(type: EntityType): void {
  const current = activeSession.enabledCategories[type];
  const nextMap = { ...activeSession.enabledCategories, [type]: !current };
  const nextEvents = [
    makeEvent(
      current ? 'warning' : 'info',
      `Category filter ${!current ? 'enabled' : 'disabled'}`,
      `${type.toUpperCase()} redaction is now ${!current ? 'active' : 'paused (filtered out)'}.`,
    ),
    ...activeSession.events,
  ].slice(0, 60);
  activeSession = {
    ...activeSession,
    enabledCategories: nextMap,
    events: nextEvents,
  };
  notify();
}

export function resetSession(): void {
  activeSession = {
    rawText: '',
    fileName: '',
    inputKind: 'text',
    mode: 'full',
    typed: true,
    xray: true,
    generalized: false,
    populationId: 'pune',
    enabledCategories: createAllEnabledCategories(),
    syncScroll: activeSession.syncScroll,
    events: [
      makeEvent(
        'warning',
        'Workspace memory purged',
        'Cleared document buffer, pseudonym mappings, receipts, and detection state.',
      ),
    ],
  };
  notify();
}

export function subscribeSession(fn: (state: StudioSessionState) => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
