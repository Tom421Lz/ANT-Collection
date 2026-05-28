import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { json, requireSession } from "../_shared/auth.ts"

function clampText(s: string, maxLen: number) {
  const t = (s || "").trim()
  if (!t) return ""
  return t.length > maxLen ? t.slice(0, maxLen) : t
}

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
  const postId = Number(body?.post_id || 0)
  const content = clampText(String(body?.content || ""), 2000)
  if (!postId) return json({ error: "missing_post_id" }, 400)
  if (!content) return json({ error: "missing_content" }, 400)

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  const session = await requireSession(admin, sessionToken)
  if (!session.ok) return json(session, 401)
  const openid = (session as any).openid as string

  const { error } = await admin.from("tb_replies").insert({
    post_id: postId,
    openid,
    content,
  })
  if (error) return json({ error: "db_insert_failed", detail: error.message }, 500)

  await admin.rpc("increment_user_exp", { p_openid: openid, p_delta: 1 }).catch(() => {})

  return json({ ok: true })
})

