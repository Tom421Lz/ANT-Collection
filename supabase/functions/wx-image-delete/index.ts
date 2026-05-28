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
  const imageId = Number(body?.image_id || 0)
  if (!imageId) return json({ error: "missing_image_id" }, 400)

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  const session = await requireSession(admin, sessionToken)
  if (!session.ok) return json(session, 401)
  const openid = (session as any).openid as string

  // Only delete rows owned by this openid
  const { data: rows, error: delErr } = await admin
    .from("images")
    .delete()
    .eq("id", imageId)
    .eq("openid", openid)
    .select("id")

  if (delErr) return json({ error: "db_delete_failed", detail: delErr.message }, 500)
  if (!rows || rows.length === 0) return json({ ok: false, error: "not_found_or_not_owner" }, 403)

  return json({ ok: true })
})

