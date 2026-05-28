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
  const imageUrl = String(body?.image_url || "").trim()
  const name = String(body?.name || "").trim()
  const time = String(body?.time || "").trim()

  if (!imageUrl) return json({ error: "missing_image_url" }, 400)

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  const session = await requireSession(admin, sessionToken)
  if (!session.ok) return json(session, 401)
  const openid = (session as any).openid as string

  const payload: any = {
    openid,
    image: imageUrl,
    name: name || null,
    time: time || new Date().toLocaleString("zh-CN", { hour12: false }),
  }

  const { error } = await admin.from("images").insert(payload)
  if (error) return json({ error: "db_insert_failed", detail: error.message }, 500)

  return json({ ok: true })
})

