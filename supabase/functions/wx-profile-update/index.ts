import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { json, requireSession } from "../_shared/auth.ts"

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405)

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || ""
  const SERVICE_ROLE_KEY = Deno.env.get("SERVICE_ROLE_KEY") || ""
  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) return json({ error: "missing_env" }, 500)

  let body: any = null
  try {
    body = await req.json()
  } catch {
    return json({ error: "invalid_json" }, 400)
  }

  const sessionToken = String(body?.session_token || "").trim()
  const nickName = typeof body?.nick_name === "string" ? body.nick_name.trim() : ""
  const avatarUrl = typeof body?.avatar_url === "string" ? body.avatar_url.trim() : ""

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  const session = await requireSession(admin, sessionToken)
  if (!session.ok) return json(session, 401)
  const openid = (session as any).openid as string

  const payload: any = { openid, last_login_at: new Date().toISOString() }
  if (nickName) payload.nick_name = nickName
  if (avatarUrl) payload.avatar_url = avatarUrl

  const { error } = await admin.from("wx_users").upsert(payload, { onConflict: "openid" })
  if (error) return json({ error: "db_upsert_failed", detail: error.message }, 500)

  return json({ ok: true })
})

