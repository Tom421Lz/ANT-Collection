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
    body = {}
  }

  const limit = Math.min(50, Math.max(1, Number(body?.limit || 20)))
  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })

  const { data: posts, error } = await admin
    .from("tb_posts")
    .select("id, openid, title, content, created_at")
    .order("id", { ascending: false })
    .limit(limit)

  if (error) return json({ error: "db_fetch_failed", detail: error.message }, 500)

  const openids = Array.from(new Set((posts || []).map((p: any) => p.openid).filter(Boolean)))
  const { data: users } = await admin
    .from("wx_users")
    .select("openid, nick_name, avatar_url, exp")
    .in("openid", openids)

  const userMap = new Map((users || []).map((u: any) => [u.openid, u]))

  const { data: replyCounts } = await admin
    .from("tb_replies")
    .select("post_id")
    .in("post_id", (posts || []).map((p: any) => p.id))

  const cntMap = new Map<number, number>()
  for (const r of (replyCounts || [])) {
    const pid = Number((r as any).post_id)
    cntMap.set(pid, (cntMap.get(pid) || 0) + 1)
  }

  const items = (posts || []).map((p: any) => {
    const u = userMap.get(p.openid) || {}
    return {
      id: p.id,
      title: p.title,
      content: p.content,
      created_at: p.created_at,
      reply_count: cntMap.get(p.id) || 0,
      author: {
        openid: p.openid,
        nickName: u.nick_name || "",
        avatarUrl: u.avatar_url || "",
        exp: typeof u.exp === "number" ? u.exp : 0,
      },
    }
  })

  return json({ ok: true, items })
})

