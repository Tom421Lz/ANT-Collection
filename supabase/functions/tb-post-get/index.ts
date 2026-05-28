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

  const id = Number(body?.id || 0)
  if (!id) return json({ error: "missing_id" }, 400)

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, { auth: { persistSession: false } })
  const { data: post, error } = await admin
    .from("tb_posts")
    .select("id, openid, title, content, created_at")
    .eq("id", id)
    .single()

  if (error) return json({ error: "db_fetch_failed", detail: error.message }, 500)

  const { data: user } = await admin
    .from("wx_users")
    .select("openid, nick_name, avatar_url, exp")
    .eq("openid", post.openid)
    .maybeSingle()

  return json({
    ok: true,
    post: {
      id: post.id,
      title: post.title,
      content: post.content,
      created_at: post.created_at,
      author: {
        openid: post.openid,
        nickName: user?.nick_name || "",
        avatarUrl: user?.avatar_url || "",
        exp: typeof user?.exp === "number" ? user.exp : 0,
      },
    },
  })
})

