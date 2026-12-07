export interface ApiResult {
  ok: boolean;
  error?: string;
  needsConfirm?: boolean;
}

export async function callApi(
  path: string,
  method: "POST" | "DELETE",
  body: Record<string, unknown> | FormData
): Promise<ApiResult> {
  const isForm = body instanceof FormData;
  const res = await fetch(`/api/member/fullart/${path}`, {
    method,
    headers: isForm ? undefined : { "Content-Type": "application/json" },
    body: isForm ? body : JSON.stringify(body),
  });
  const json = await res.json().catch(() => ({}));
  if (res.ok) return { ok: true };
  return { ok: false, error: json.error ?? "Något gick fel.", needsConfirm: json.needsConfirm === true };
}
