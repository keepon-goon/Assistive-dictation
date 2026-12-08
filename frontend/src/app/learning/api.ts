import { useEffect, useState } from 'react';

const tokenKey = 'mindlink.token';

export const auth = {
  get: () => sessionStorage.getItem(tokenKey),
  set: (token: string) => sessionStorage.setItem(tokenKey, token),
  clear: () => sessionStorage.removeItem(tokenKey),
};

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const token = auth.get();
  if (token && !path.startsWith('/auth/')) headers.set('Authorization', `Bearer ${token}`);
  if (options.body) headers.set('Content-Type', 'application/json');
  const response = await fetch(path, { ...options, headers });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.code !== 200) {
    const status = result?.code ?? response.status;
    if (status === 401 && path !== '/auth/login') {
      auth.clear();
      const next = window.location.pathname + window.location.search;
      window.location.replace(`/login?next=${encodeURIComponent(next)}`);
    }
    throw new ApiError(status, result?.message || '暂时无法连接，请重试。');
  }
  return result.data as T;
}

export function post<T>(path: string, body?: object) {
  return request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined });
}

export function put<T>(path: string, body?: object) {
  return request<T>(path, { method: 'PUT', body: body ? JSON.stringify(body) : undefined });
}

export function remove<T>(path: string) {
  return request<T>(path, { method: 'DELETE' });
}

export function errorText(error: unknown) {
  return error instanceof ApiError ? error.message : '暂时无法连接，请重试。';
}

type Resource<T> = { path: string; data?: T; error?: string };

export function useResource<T>(path: string | null) {
  const [state, setState] = useState<Resource<T>>();
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    request<T>(path, { signal: controller.signal })
      .then(data => setState({ path, data }))
      .catch(error => {
        if (!controller.signal.aborted) setState({ path, error: errorText(error) });
      });
    return () => controller.abort();
  }, [path, retry]);
  const current = state?.path === path ? state : undefined;
  return {
    data: current?.data,
    error: current?.error,
    loading: path !== null && !current,
    reload: () => { setState(undefined); setRetry(value => value + 1); },
  };
}

export type User = { username: string; nickname: string };
export type Unit = { id: string; name: string; description: string; wordCount: number };
export type Word = { id: string; spelling: string; meaning: string; example: string };
export type CurrentItem = { itemId: string; position: number; prompt: string };
export type ItemResult = CurrentItem & {
  submittedAnswer: string;
  expectedSpelling: string;
  correct: boolean;
  elapsedMs: number;
  suggestion: string | null;
  asrText?: string | null;
  source?: string;
  repeatCount?: number;
  pauseMs?: number | null;
  responseMs?: number | null;
};
export type CatalogWord = {
  id: number;
  unitId: number;
  unitName: string;
  spelling: string;
  meaning: string;
  prompt: string;
  knowledgeCode: string;
  knowledgeName: string;
  enabled: boolean;
  sortOrder: number;
};
export type KnowledgePoint = {
  code: string;
  name: string;
  description: string;
  errorNotes: string;
  enabled: boolean;
  wordCount: number;
  words: string[];
};
export type Attempt = {
  itemId: string;
  sessionId: string;
  unitName: string;
  spelling: string;
  answer: string;
  correct: boolean;
  elapsedMs: number | null;
  responseMs: number | null;
  repeatCount: number;
  pauseMs: number | null;
  asrText: string | null;
  source: string;
  knowledgeCode: string;
  knowledgeName: string;
  answeredAt: string;
};
export type ProcessEvent = {
  id: string;
  sessionKey: string;
  eventType: string;
  occurredAt: string | null;
  source: string;
  payload: string;
};
export type ConceptReport = {
  code: string;
  name: string;
  answered: number;
  correct: number;
  accuracy: number;
  avgElapsedMs: number | null;
  avgRepeats: number;
  wrongWords: string[];
};
export type LearningReport = {
  answered: number;
  correct: number;
  accuracy: number;
  avgElapsedMs: number | null;
  totalRepeats: number;
  concepts: ConceptReport[];
};
export type DeviceActivity = {
  lastDeviceAnswerAt: string | null;
  deviceAnswersToday: number;
  lastEventAt: string | null;
  note: string;
};
export type Summary = {
  sessionId: string;
  unitName: string;
  status: 'IN_PROGRESS' | 'COMPLETED';
  createdAt: string;
  completedAt: string | null;
  sourceSessionId: string | null;
  totalItems: number;
  correctCount: number;
  answeredCount: number;
};
export type Session = Omit<Summary, 'answeredCount'> & {
  currentItem: CurrentItem | null;
  answeredItems: ItemResult[];
  transferAvailable: boolean;
  transferSessionId: string | null;
};
export type SessionPage = { sessions: Summary[]; total: number; page: number; pageSize: number };
export type Overview = {
  sessionCount: number;
  answeredCount: number;
  correctCount: number;
  activeSession: Summary | null;
  recentSessions: Summary[];
};

export const practicePath = (id: string) => `/app/practice?sessionId=${id}`;
export const sessionEndpoint = (id: string) => `/api/practice/sessions/${encodeURIComponent(id)}`;
export const accuracy = (correct: number, total: number) => total ? `${(100 * correct / total).toFixed(1)}%` : '—';
export const dateLabel = (value: string) => new Date(value).toLocaleString('zh-CN', {
  month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
});
