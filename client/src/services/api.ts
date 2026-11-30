import { ENV } from "@/config/env";

export async function apiRequest<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${ENV.API_URL}${path}`, {
    headers: { "Content-Type": "application/json", ...(options?.headers || {}) },
    ...options,
  });

  if (!res.ok) {
    throw new Error(`API error (${res.status}) on ${path}`);
  }

  return res.json() as Promise<T>;
}
