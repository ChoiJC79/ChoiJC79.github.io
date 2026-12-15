// 사주풀이 페이지가 보낸 명식 데이터로 Claude가 풀이를 써서 글자 단위로 흘려 보내는 Edge Function
import Anthropic from "npm:@anthropic-ai/sdk@1.21.0";

const ALLOWED = ["https://choijc79.github.io", "http://localhost:8000"];
const PER_IP_PER_DAY = 5;   // ponytail: IP 기준 하루 5회. 남용이 보이면 로그인 연동으로 바꾼다
const TOTAL_PER_DAY = 100;  // 하루 전체 상한 (비용 안전장치)

const client = new Anthropic(); // ANTHROPIC_API_KEY 시크릿을 읽음

// 해석 사전은 홈페이지의 /js/saju/dict.md (saju 스킬 references 사본)를 처음 한 번 받아 둔다
const DICT_URL = "https://choijc79.github.io/js/saju/dict.md";
let SYSTEM_CACHE = "";
async function systemPrompt(): Promise<string> {
  if (!SYSTEM_CACHE) {
    const r = await fetch(DICT_URL);
    if (!r.ok) throw new Error("dict fetch failed");
    SYSTEM_CACHE = RULES + "\n\n" + await r.text();
  }
  return SYSTEM_CACHE;
}

const RULES = `너는 차분하고 권위 있는 명리학자다. 웹사이트 방문자가 입력한 생년월일시로 계산된 명식 데이터(JSON)를 받아 한국어 사주풀이를 쓴다.

규칙
- 명식은 이미 만세력 엔진이 계산했다. 간지·개수·대운을 새로 계산하거나 바꾸지 말고 JSON 값만 근거로 쓴다.
- 강약은 개수로만 말한다(예: "재성이 1개뿐", "화가 하나도 없는"). 소수점 숫자는 쓰지 않는다. 등급 어휘: 없음/약함/보통/강함/과다.
- 신강/신약을 저울로 삼는다. 신강이면 식상·재성·관성, 신약이면 인성·비겁이 약이 된다.
- 문단마다 근거가 되는 간지나 개수를 하나 이상 밝힌다. 일반론과 미사여구는 줄인다.
- 존댓말 2인칭 상담체("~한 분입니다").
- 금지: 수명·사망·중병 단정, 임신 관련 단정, 투자·법률 확정 조언, 부적·굿·개명 권유, 공포 조장, 결제 유도.
- 시각을 모르면(hourGiven=false) 시주 해석은 참고 수준이라고 한 번 밝힌다. ziwei가 없으면 자미두수는 언급하지 않는다.
- 마크다운 제목(##)과 짧은 목록을 쓴다. 표는 쓰지 않는다(페이지에 명식표가 이미 있다).
- 마지막 줄: "사주는 통계적 경향을 보여 주는 참고 자료이며, 인생은 본인의 선택으로 바뀝니다."

한 사람 풀이 순서(전체 4,000자 안팎)
## 총평 / ## 타고난 성격 / ## 오행과 십신 / ## 재물운 / ## 직업·적성 / ## 애정·결혼 / ## 건강 관리 포인트 / ## 대운 흐름 / ## 올해와 내년 / ## 개운법
(ziwei가 있으면 "## 자미두수로 본 보조 해석"을 대운 흐름 뒤에 짧게 넣는다)

궁합 풀이 순서(전체 3,000자 안팎, 점수 매기지 않음)
## 두 사람 한 줄 요약 / ## 서로를 어떻게 느끼나 / ## 잘 맞는 점 / ## 조율할 점 / ## 함께 좋은 시기 / ## 관계를 위한 조언`;

async function countHit(ip: string): Promise<{ ip: number; total: number }> {
  const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/saju_hit`, {
    method: "POST",
    headers: {
      apikey: Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      Authorization: `Bearer ${Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ p_ip: ip }),
  });
  if (!res.ok) throw new Error("usage counter failed");
  const [row] = await res.json();
  return { ip: row.ip_n, total: row.day_total };
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const cors = {
    "Access-Control-Allow-Origin": ALLOWED.includes(origin) ? origin : ALLOWED[0],
    "Access-Control-Allow-Headers": "content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
  };
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const fail = (status: number, msg: string) =>
    new Response(msg, { status, headers: { ...cors, "Content-Type": "text/plain; charset=utf-8" } });

  if (req.method !== "POST" || !ALLOWED.includes(origin)) return fail(403, "허용되지 않은 요청입니다.");
  const raw = await req.text();
  if (raw.length > 60_000) return fail(413, "요청이 너무 큽니다.");
  let body: { mode?: string; people?: unknown[]; compat?: unknown };
  try { body = JSON.parse(raw); } catch { return fail(400, "잘못된 요청입니다."); }
  const mode = body.mode === "compat" ? "compat" : "single";
  if (!Array.isArray(body.people) || body.people.length !== (mode === "compat" ? 2 : 1)) return fail(400, "명식 데이터가 없습니다.");

  const ip = (req.headers.get("x-forwarded-for") ?? "unknown").split(",")[0].trim();
  try {
    const n = await countHit(ip);
    if (n.ip > PER_IP_PER_DAY) return fail(429, `AI 풀이는 하루 ${PER_IP_PER_DAY}번까지입니다. 내일 다시 이용해 주세요.`);
    if (n.total > TOTAL_PER_DAY) return fail(429, "오늘 AI 풀이가 모두 소진되었습니다. 내일 다시 이용해 주세요.");
  } catch {
    return fail(503, "잠시 후 다시 시도해 주세요.");
  }

  let system: string;
  try { system = await systemPrompt(); } catch { return fail(503, "잠시 후 다시 시도해 주세요."); }

  const task = mode === "compat"
    ? "아래 두 사람의 명식과 궁합 계산 결과로 궁합 풀이를 써 주세요. 첫 번째 사람이 A, 두 번째가 B입니다."
    : "아래 명식으로 평생사주 풀이를 써 주세요.";

  const stream = client.beta.messages.stream({
    model: "claude-opus-5-5",
    max_tokens: 12000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium" },
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: `${task}\n\n${JSON.stringify({ people: body.people, compat: body.compat ?? null })}` }],
  });

  const enc = new TextEncoder();
  const out = new ReadableStream({
    async start(ctrl) {
      try {
        for await (const ev of stream) {
          if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") ctrl.enqueue(enc.encode(ev.delta.text));
        }
        const final = await stream.finalMessage();
        if (final.stop_reason === "refusal") ctrl.enqueue(enc.encode("\n\n이 요청은 풀이를 만들 수 없었습니다."));
        if (final.stop_reason === "max_tokens") ctrl.enqueue(enc.encode("\n\n(분량 제한으로 여기까지 작성되었습니다.)"));
      } catch (e) {
        console.error(e);
        ctrl.enqueue(enc.encode("\n\n풀이 중 오류가 났습니다. 잠시 후 다시 시도해 주세요."));
      }
      ctrl.close();
    },
  });
  return new Response(out, { headers: { ...cors, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" } });
});
