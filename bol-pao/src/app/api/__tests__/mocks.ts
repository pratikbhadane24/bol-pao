import { vi } from "vitest";

export const PROFILE = {
  id: "11111111-1111-4111-8111-111111111111", kind: "child" as const, name: "Aarav", ageYears: 3.5,
  lang: "en-IN" as const, consentAt: "2026-11-26T00:00:00Z", flags: [], createdAt: "2026-11-26T00:00:00Z",
};
export const SESSION_ID = "22222222-2222-4222-8222-222222222222";

export function audioForm(fields: Record<string, string>, size = 10): FormData {
  const form = new FormData();
  form.append("audio", new File([new Uint8Array(size)], "a.webm", { type: "audio/webm" }));
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  return form;
}

export const post = (url: string, body: FormData | object) =>
  new Request(`http://localhost${url}`, {
    method: "POST",
    body: body instanceof FormData ? body : JSON.stringify(body),
    headers: body instanceof FormData ? undefined : { "content-type": "application/json" },
  });

export const params = (id: string) => ({ params: Promise.resolve({ id }) });

export async function body(res: Response) {
  return (await res.json()) as { success: boolean; data: any; error: string | null };
}

export function resetMocks() {
  vi.clearAllMocks();
}
