import { createClient } from "https://esm.sh/@supabase/supabase-js@2"
import { json } from "../_shared/auth.ts"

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

  const postId = Number(body?.post_id || 0)
  const limit = Math.min(100, Math.max(1, Number(body?.limit || 50)))
  if (!postId) return json({ error: "missing_post_id" }, 400)

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  const { data: replies, error } = await admin
    .from("tb_replies")
    .select("id, post_id, openid, content, created_at")
    .eq("post_id", postId)
    .order("id", { ascending: true })
    .limit(limit)

  if (error) return json({ error: "db_fetch_failed", detail: error.message }, 500)

  const openids = Array.from(new Set((replies || []).map((r: any) => r.openid).filter(Boolean)))
  const { data: users } = await admin
    .from("wx_users")
    .select("openid, nick_name, avatar_url, exp")
    .in("openid", openids)

  const userMap = new Map((users || []).map((u: any) => [u.openid, u]))

  const items = (replies || []).map((r: any) => {
    const u = userMap.get(r.openid) || {}
    return {
      id: r.id,
      content: r.content,
      created_at: r.created_at,
      author: {
        openid: r.openid,
        nickName: u.nick_name || "",
        avatarUrl: u.avatar_url || "",
        exp: typeof u.exp === "number" ? u.exp : 0,
      },
    }
  })

  return json({ ok: true, items })
})

