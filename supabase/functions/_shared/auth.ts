export async function sha256Hex(text: string) {
  const bytes = new TextEncoder().encode(text)
  const digest = await crypto.subtle.digest("SHA-256", bytes)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
}

export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  })
}

export async function requireSession(admin: any, sessionToken: string) {
  const SESSION_SECRET = Deno.env.get("SESSION_SECRET") || ""
  if (!SESSION_SECRET) return { ok: false, error: "missing_env" }
  if (!sessionToken) return { ok: false, error: "missing_session_token" }

  const tokenHash = await sha256Hex(`${SESSION_SECRET}:${sessionToken}`)
  const nowIso = new Date().toISOString()

  const { data, error } = await admin
    .from("wx_sessions")
    .select("openid, expires_at")
    .eq("token_hash", tokenHash)
    .gte("expires_at", nowIso)
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error) return { ok: false, error: "db_session_lookup_failed", detail: error.message }
  if (!data || !data.openid) return { ok: false, error: "invalid_session" }

  return { ok: true, openid: data.openid as string }
}

