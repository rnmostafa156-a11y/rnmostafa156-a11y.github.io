// Supabase Edge Function: student-avatar
// Deploy with verify_jwt=false in config.toml. This endpoint authenticates
// each upload against member_tokens using the existing per-device token.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const admin = createClient(url, serviceKey, { auth: { persistSession: false } });
    const body = await req.json();
    const nickname = String(body.nickname || "").trim();
    const token = String(body.token || "");
    const contentType = String(body.contentType || "");
    const raw = String(body.imageBase64 || "");
    if (!nickname || token.length < 16 || !["image/webp", "image/jpeg", "image/png"].includes(contentType) || !raw) {
      return Response.json({ error: "bad_request" }, { status: 400, headers: cors });
    }
    const { data: tokenRow, error: tokenError } = await admin
      .from("member_tokens").select("token_hash").eq("nickname", nickname).maybeSingle();
    if (tokenError || !tokenRow) return Response.json({ error: "denied" }, { status: 403, headers: cors });

    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
    const hash = Array.from(new Uint8Array(digest)).map(x => x.toString(16).padStart(2, "0")).join("");
    if (hash !== tokenRow.token_hash) return Response.json({ error: "denied" }, { status: 403, headers: cors });

    const { data: member } = await admin.from("members").select("nickname").eq("nickname", nickname).maybeSingle();
    if (!member) return Response.json({ error: "missing" }, { status: 404, headers: cors });

    const base64 = raw.replace(/^data:image\\/(webp|jpeg|png);base64,/, "");
    if (base64.length > 1_500_000) return Response.json({ error: "too_large" }, { status: 413, headers: cors });
    const binary = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
    if (binary.byteLength > 1_000_000) return Response.json({ error: "too_large" }, { status: 413, headers: cors });

    const ext = contentType === "image/webp" ? "webp" : contentType === "image/png" ? "png" : "jpg";
    const path = `${encodeURIComponent(nickname)}/avatar.${ext}`;
    const { error: uploadError } = await admin.storage.from("student-avatars").upload(path, binary, {
      contentType, upsert: true, cacheControl: "3600",
    });
    if (uploadError) return Response.json({ error: "upload_failed" }, { status: 500, headers: cors });

    const { error: saveError } = await admin.from("student_profiles")
      .upsert({ nickname, avatar_path: path, updated_at: new Date().toISOString() }, { onConflict: "nickname" });
    if (saveError) return Response.json({ error: "profile_save_failed" }, { status: 500, headers: cors });
    const publicUrl = admin.storage.from("student-avatars").getPublicUrl(path).data.publicUrl;
    return Response.json({ ok: true, avatar_path: path, avatar_url: publicUrl }, { headers: cors });
  } catch (_e) {
    return Response.json({ error: "server_error" }, { status: 500, headers: cors });
  }
});
