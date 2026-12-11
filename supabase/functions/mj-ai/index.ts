// 공개 주소 AI 채점·피드백: 학번·비밀번호 확인 → 하루 상한 확인 → Gemini 호출
// 비밀값: GEMINI_API_KEY (교수님이 대시보드 Edge Functions > Secrets 에 직접 입력)
// 선택 설정: GEMINI_MODEL(기본 gemini-flash-latest), AI_DAILY(학생 1명 하루 상한, 기본 10)
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out(405, { code: "method" });
  let b: any;
  try { b = await req.json(); } catch { return out(400, { code: "bad_json" }); }
  const sid = String(b?.sid || ""), pin = String(b?.pin || "");
  let input = b?.input;
  if (typeof input !== "string" && !Array.isArray(input)) return out(400, { code: "bad_input" });
  const text = typeof input === "string" ? input : input.map((m: any) => String(m?.content || "")).join("\n");
  if (text.length > 40000) return out(413, { code: "too_long" });
  const images = Array.isArray(b?.images) ? b.images.slice(0, 6) : [];
  if (images.some((i: any) => String(i?.data || "").length > 2_000_000)) return out(413, { code: "image_too_big" });

  const key = Deno.env.get("GEMINI_API_KEY");
  if (!key) return out(503, { code: "not_configured", message: "AI 키가 아직 설정되지 않았습니다." });
  const SB = Deno.env.get("SUPABASE_URL")!, ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
  const limit = Number(Deno.env.get("AI_DAILY") || 10);
  // 매일 점검(health): 학생 계정 없이 짧은 문장 하나로 AI 응답만 확인, 하루 5회까지
  const health = b?.health === true;
  const t = await fetch(`${SB}/rest/v1/rpc/${health ? "mj_health_take" : "mj_ai_take"}`, {
    method: "POST",
    headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, "Content-Type": "application/json" },
    body: JSON.stringify(health ? {} : { p_sid: sid, p_pin: pin, p_limit: limit }),
  });
  let tj = await t.json().catch(() => null);
  if (health) {
    if (tj !== true) return out(429, { code: "health_limit" });
    tj = { ok: true, n: 0 };
    input = "다음 문장을 한 단어로 요약하세요: 특수교사 임용 면접 연습";
  }
  if (!t.ok) return out(401, { code: "login", message: (tj && tj.message) || "login" });
  if (!tj?.ok) return out(tj?.err === "limit" ? 429 : 401, { code: tj?.err === "limit" ? "daily_limit" : "not_granted", limit });

  const contents = typeof input === "string"
    ? [{ role: "user", parts: [{ text: input }] }]
    : input.map((m: any) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: String(m.content || "") }] }));
  const last = contents[contents.length - 1];
  for (const im of images) last.parts.push({ inline_data: { mime_type: String(im.mime || "image/jpeg"), data: String(im.data || "") } });
  const gen: any = { temperature: 0.4, maxOutputTokens: 8192 };
  if (b?.json) gen.responseMimeType = "application/json";
  // 붐빔(503)·일시 오류는 같은 모델 한 번 더, 그래도 안 되면 다음 모델로. 끝내 실패하면 오늘 횟수를 되돌림
  // 무료 등급에서는 flash-lite 가 덜 붐벼 먼저 쓰고, 안 되면 flash, pro 순서
  const models = [Deno.env.get("GEMINI_MODEL") || "gemini-flash-lite-latest", "gemini-flash-latest", "gemma-3-27b-it", "gemini-pro-latest"];
  // gemma 는 무료 한도가 넉넉하지만 JSON 모드·생각 설정을 받지 않음
  const think = (m: string) => m.includes("2.5") ? { thinkingBudget: Number(Deno.env.get("AI_THINK") || 512) } : m.includes("lite") ? {} : { thinkingLevel: Deno.env.get("AI_THINK_LEVEL") || "low" };
  const refund = () => health ? Promise.resolve(null) : fetch(`${SB}/rest/v1/rpc/mj_ai_refund`, {
    method: "POST",
    headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_sid: sid, p_pin: pin }),
  }).catch(() => null);
  let last_err = "", last_status = 0;
  const t0 = Date.now(); // 학생이 너무 오래 기다리지 않도록 전체 40초 안에서만 시도
  for (const m of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (Date.now() - t0 > 40000) break;
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
        method: "POST",
        headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
        body: JSON.stringify({ contents, generationConfig: m.startsWith("gemma") ? { temperature: gen.temperature, maxOutputTokens: gen.maxOutputTokens } : { ...gen, thinkingConfig: think(m) } }),
        signal: AbortSignal.timeout(Math.max(5000, 45000 - (Date.now() - t0))),
      }).catch(() => null);
      const j = r ? await r.json().catch(() => null) : null;
      if (r && r.ok) {
        const c = j?.candidates?.[0];
        const txt = (c?.content?.parts || []).map((p: any) => p.text || "").join("");
        if (txt) return out(200, { text: txt, truncated: c?.finishReason === "MAX_TOKENS", model: j?.modelVersion || m, used: tj.n, limit });
        last_err = "empty"; last_status = 200; break;
      }
      last_status = r ? r.status : 0;
      last_err = (j && j.error && j.error.message) || `HTTP ${last_status}`;
      const transient = !r || last_status === 429 || last_status >= 500;
      if (!transient) break;
      if (attempt === 0) await new Promise((ok) => setTimeout(ok, 2000)); // 붐빔은 잠깐 뒤 한 번 더, 그래도 안 되면 다음 모델
    }
  }
  await refund();
  const busy = last_status === 429 || last_status === 503 || /high demand|overloaded|unavailable/i.test(last_err);
  return out(busy ? 503 : 502, { code: busy ? "ai_busy" : "ai_error", message: last_err.slice(0, 300) });
});
