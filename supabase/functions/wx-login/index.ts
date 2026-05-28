// Supabase Edge Function: wx-login
// POST { code, profile?: { nickName, avatarUrl } }
//
// Env required:
// - WX_APPID
// - WX_SECRET
// - SESSION_SECRET
// - SERVICE_ROLE_KEY
//
// Tables required:
// - wx_users(openid text primary key, nick_name text, avatar_url text, created_at timestamptz default now(), last_login_at timestamptz)
// - wx_sessions(id bigserial pk, openid text, token_hash text, created_at timestamptz default now(), expires_at timestamptz)

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

async function sha256Hex(text: string) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomToken() {
  // 32 bytes -> 64 hex chars
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const WX_APPID = Deno.env.get("WX_APPID") || "";
  const WX_SECRET = Deno.env.get("WX_SECRET") || "";
  const SESSION_SECRET = Deno.env.get("SESSION_SECRET") || "";
  const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
  const SERVICE_ROLE_KEY = Deno.env.get("SERVICE_ROLE_KEY") || "";

  if (!WX_APPID || !WX_SECRET || !SESSION_SECRET || !SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return json({ error: "missing_env" }, 500);
  }

  let body: any = null;
  try {
    body = await req.json();
  } catch {
    return json({ error: "invalid_json" }, 400);
  }

  const code = String(body?.code || "").trim();
  if (!code) return json({ error: "missing_code" }, 400);

  const url = new URL("https://api.weixin.qq.com/sns/jscode2session");
  url.searchParams.set("appid", WX_APPID);
  url.searchParams.set("secret", WX_SECRET);
  url.searchParams.set("js_code", code);
  url.searchParams.set("grant_type", "authorization_code");

  const wxRes = await fetch(url, { method: "GET" });
  const wxData = await wxRes.json().catch(() => ({}));

  const openid = String(wxData?.openid || "");
  if (!openid) {
    return json({ error: "wx_login_failed", wx: wxData }, 401);
  }

  const profile = body?.profile || null;
  const nickName = profile && typeof profile.nickName === "string" ? profile.nickName : null;
  const avatarUrl = profile && typeof profile.avatarUrl === "string" ? profile.avatarUrl : null;

  const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  // upsert user
  const { error: userErr } = await admin.from("wx_users").upsert({
    openid,
    nick_name: nickName,
    avatar_url: avatarUrl,
    last_login_at: new Date().toISOString(),
  }, { onConflict: "openid" });
  if (userErr) return json({ error: "db_user_upsert_failed", detail: userErr.message }, 500);

  // create session
  const sessionToken = randomToken();
  const tokenHash = await sha256Hex(`${SESSION_SECRET}:${sessionToken}`);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days

  const { error: sesErr } = await admin.from("wx_sessions").insert({
    openid,
    token_hash: tokenHash,
    expires_at: expiresAt.toISOString(),
  });
  if (sesErr) return json({ error: "db_session_insert_failed", detail: sesErr.message }, 500);

  return json({
    session_token: sessionToken,
    expires_at: expiresAt.toISOString(),
  });
});
