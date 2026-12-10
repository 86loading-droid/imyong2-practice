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
  const t = await fetch(`${SB}/rest/v1/rpc/mj_ai_take`, {
    method: "POST",
    headers: { apikey: ANON, Authorization: `Bearer ${ANON}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_sid: sid, p_pin: pin, p_limit: limit }),
  });
  const tj = await t.json().catch(() => null);
  if (!t.ok) return out(401, { code: "login", message: (tj && tj.message) || "login" });
  if (!tj?.ok) return out(tj?.err === "limit" ? 429 : 401, { code: tj?.err === "limit" ? "daily_limit" : "not_granted", limit });

  const contents = typeof input === "string"
    ? [{ role: "user", parts: [{ text: input }] }]
    : input.map((m: any) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: String(m.content || "") }] }));
  const last = contents[contents.length - 1];
  for (const im of images) last.parts.push({ inline_data: { mime_type: String(im.mime || "image/jpeg"), data: String(im.data || "") } });
  const gen: any = { temperature: 0.4, maxOutputTokens: 8192 };
  if (b?.json) gen.responseMimeType = "application/json";
  const models = [Deno.env.get("GEMINI_MODEL") || "gemini-flash-latest", "gemini-2.5-flash"];
  // 생각(thinking) 단계를 줄여 응답 시간을 줄임: 2.5 계열은 예산, 3 계열은 단계
  const think = (m: string) => m.includes("2.5") ? { thinkingBudget: Number(Deno.env.get("AI_THINK") || 512) } : { thinkingLevel: Deno.env.get("AI_THINK_LEVEL") || "low" };
  let last_err = "";
  for (const m of models) {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({ contents, generationConfig: { ...gen, thinkingConfig: think(m) } }),
    });
    const j = await r.json().catch(() => null);
    if (r.ok) {
      const c = j?.candidates?.[0];
      const txt = (c?.content?.parts || []).map((p: any) => p.text || "").join("");
      return out(200, { text: txt, truncated: c?.finishReason === "MAX_TOKENS", model: j?.modelVersion || m, used: tj.n, limit });
    }
    last_err = (j && j.error && j.error.message) || `HTTP ${r.status}`;
    if (r.status === 429) return out(429, { code: "rate_limited", message: last_err });
    if (r.status !== 404 && r.status !== 400) break;
  }
  return out(502, { code: "ai_error", message: last_err.slice(0, 300) });
});
