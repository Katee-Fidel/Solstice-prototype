import type { ActivityEntry, CheckInOperation } from '@/types';

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

async function json<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const response = await fetch(input, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) } });
  if (!response.ok) {
    const body = await response.json().catch(() => ({ message: response.statusText }));
    throw new Error(body.message ?? 'Request failed.');
  }
  return response.json();
}

export function requestCheckIn(code: string) {
  return json<CheckInOperation>(`${API_URL}/api/check-ins`, { method: 'POST', body: JSON.stringify({ code }) });
}

export function retryCheckIn(attendeeId: string) {
  return json<CheckInOperation>(`${API_URL}/api/check-ins/retry`, { method: 'POST', body: JSON.stringify({ attendeeId }) });
}

export function getActivity() {
  return json<ActivityEntry[]>(`${API_URL}/api/check-ins/activity`, { cache: 'no-store' });
}

export function resetDemo() {
  return json<{ ok: true }>(`${API_URL}/api/check-ins/demo/reset`, { method: 'POST' });
}

export function demoPrinter(status: 'SUCCESS' | 'FAILURE') {
  return json(`${API_URL}/api/check-ins/demo/printer`, { method: 'POST', body: JSON.stringify({ status }) });
}
