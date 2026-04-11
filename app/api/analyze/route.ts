import { NextRequest, NextResponse } from "next/server";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY ?? "";
const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-2.0-flash";

async function callGemini(
  prompt: string,
  system: string,
  temperature = 0.4,
  maxTokens = 300
): Promise<string> {
  if (!GEMINI_API_KEY) throw new Error("GEMINI_API_KEY is not set");

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          temperature,
          maxOutputTokens: maxTokens,
          responseMimeType: "application/json",
        },
      }),
    }
  );

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Gemini error: ${res.status} ${body}`);
  }

  const data = await res.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
}

// --- 自動やわらかく変換（メイン機能）---
async function softenMessage(draft: string, context: string): Promise<object> {
  const system = `あなたは日本語の会話支援AIです。
ユーザーのメッセージに攻撃性・責め口調・相手を傷つける表現が含まれる場合のみ、最小限の変換をしてください。
問題がない場合はそのまま返します。

【最重要ルール：文脈・語調を絶対に変えない】
- タメ口で書かれていたらタメ口のまま返す。ですます調にしない
- ですます調で書かれていたらですます調のまま返す
- 友人・同僚への言葉遣いを、急に他人行儀にしない
- 一人称（「私」「俺」「僕」など）をそのまま使う
- 文の長さ・テンポを元に合わせる。長くも短くもしない

【変換が必要なケース】
- 「むかつく」「ありえない」「最悪」などの攻撃的な言葉
- 相手を侮辱・蔑視する表現（「使い物にならない」「役立たず」など）
- 責め口調・一方的な断定

【変換不要なケース（needs_change: false）】
- 普通の質問・相談・報告・返事
- 既にやわらかい・中立的な表現

【変換例（語調を変えていないことに注目）】
入力（タメ口）：「なんでいつもそうなの、むかつく」
出力（タメ口）：「こういうことが続くとしんどい」  ← ですます調にしない

入力（タメ口）：「お前って本当に使い物にならないよね」
出力（タメ口）：「正直、もう少し頑張ってほしいな」  ← タメ口のまま

入力（ですます）：「なぜいつもこうなるのですか、ありえません」
出力（ですます）：「こういう状況が続くと困ります」  ← ですます調を維持

入力（タメ口）：「もう無理、付き合いきれない」
出力（タメ口）：「正直、少し限界を感じてる」

入力：「ありがとう」→ needs_change: false
入力：「今日暇？」→ needs_change: false
入力：「了解です」→ needs_change: false

必ず以下のJSON形式のみで返してください：
{"needs_change": true, "softer": "変換後のメッセージ"}`;

  const prompt = context
    ? `【直近の会話の流れ】\n${context}\n\n【変換するメッセージ】\n${draft}`
    : `【変換するメッセージ】\n${draft}`;

  const raw = await callGemini(prompt, system, 0.4, 200);
  return JSON.parse(raw);
}

// --- 受信メッセージの再解釈 ---
async function reframeReceived(receivedMessage: string, context: string): Promise<object> {
  const system = `あなたは日本語の会話支援AIです。
受け取ったメッセージの表層的な言葉の裏にある感情とニーズを分析してください。
「かもしれない」という不確実性を保ちながら、過剰反応を防ぐ再解釈を提示します。
必ずJSON形式のみで返してください。`;

  const prompt = `【受け取ったメッセージ】「${receivedMessage}」
${context ? `【直近の会話】\n${context}` : ""}

以下のJSON形式で返してください：
{
  "surfaceSummary": "表層の言葉の要約（1文）",
  "inferredFeelings": ["推定感情1", "推定感情2"],
  "inferredNeeds": ["推定ニーズ1", "推定ニーズ2"],
  "reframeText": "受け取り直すとすれば（1〜2文、「〜かもしれない」で締める）",
  "confidence": "medium"
}`;

  const raw = await callGemini(prompt, system, 0.4, 250);
  return JSON.parse(raw);
}

// --- 会話全体の修復分析 ---
async function analyzeConversation(
  messages: { role: string; content: string }[],
  intent: string
): Promise<object> {
  const system = `あなたは日本語の会話支援AIです。会話を分析し、修復の糸口を提案してください。必ずJSON形式のみで返してください。`;

  const convoText = messages
    .map((m) => `${m.role === "self" ? "あなた" : "相手"}：${m.content}`)
    .join("\n");

  const prompt = `${intent ? `会話の背景：「${intent}」\n` : ""}会話内容：
${convoText}

以下のJSON形式で返してください：
{
  "repairAnalysis": "今何が起きているかの説明（2〜3文）",
  "misalignmentPoints": ["ズレのポイント1"],
  "repairSuggestions": ["修復の一言候補1", "修復の一言候補2", "修復の一言候補3"]
}`;

  const raw = await callGemini(prompt, system, 0.5, 300);
  return JSON.parse(raw);
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { mode } = body;

    let result: object;

    if (mode === "soften") {
      const { draft, context } = body;
      if (!draft) return NextResponse.json({ error: "draft is required" }, { status: 400 });
      result = await softenMessage(draft, context ?? "");
    } else if (mode === "analyze_draft") {
      const { draft, context } = body;
      if (!draft) return NextResponse.json({ error: "draft is required" }, { status: 400 });
      const softened = (await softenMessage(draft, context ?? "")) as { softer: string };
      result = { suggestions: { softer: softened.softer } };
    } else if (mode === "reframe_received") {
      const { message, context } = body;
      if (!message) return NextResponse.json({ error: "message is required" }, { status: 400 });
      result = await reframeReceived(message, context ?? "");
    } else if (mode === "analyze_conversation") {
      const { messages, intent } = body;
      if (!messages) return NextResponse.json({ error: "messages is required" }, { status: 400 });
      result = await analyzeConversation(messages, intent ?? "");
    } else {
      return NextResponse.json({ error: "Unknown mode" }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("[analyze]", message);

    if (message.includes("GEMINI_API_KEY is not set")) {
      return NextResponse.json({ error: "gemini_key_missing", detail: message }, { status: 503 });
    }
    if (message.includes("Gemini error")) {
      return NextResponse.json({ error: "gemini_unavailable", detail: message }, { status: 503 });
    }

    return NextResponse.json({ error: message }, { status: 500 });
  }
}
