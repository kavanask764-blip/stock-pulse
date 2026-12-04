export type ApiEnvelope<T> = {
  success: boolean;
  data: T;
  error?: string;
  details?: unknown;
};

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function withBasePath(path: string): string {
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  return `${basePath}${path}`;
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(withBasePath(url), {
    ...options,
    headers: {
      ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(options.headers ?? {})
    },
    credentials: "same-origin"
  });
  let json: ApiEnvelope<T> | null = null;
  try {
    json = (await response.json()) as ApiEnvelope<T>;
  } catch {
    throw new Error(response.ok ? "Unexpected response from the server." : `Request failed (${response.status}).`);
  }
  if (!response.ok || !json.success) {
    throw new Error(json.error || `Request failed (${response.status}).`);
  }
  return json.data;
}

export async function uploadImage(file: File): Promise<string> {
  const form = new FormData();
  form.append("file", file);
  const data = await apiFetch<{ url: string }>("/api/upload", { method: "POST", body: form });
  return data.url;
}

export function formatApiError(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
