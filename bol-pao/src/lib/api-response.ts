export interface ApiEnvelope<T> {
  readonly success: boolean;
  readonly data: T | null;
  readonly error: string | null;
}

export function ok<T>(data: T): Response {
  const body: ApiEnvelope<T> = { success: true, data, error: null };
  return Response.json(body, { status: 200 });
}

export function fail(error: string, status: number): Response {
  const body: ApiEnvelope<never> = { success: false, data: null, error };
  return Response.json(body, { status });
}
