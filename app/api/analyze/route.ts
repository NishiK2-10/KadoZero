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
  const system = `あなたは日本語の会話支援AIです．
つまり，あなたはユーザからの入力を受け取り，それを柔らかい言葉に変換します．
ユーザーのメッセージに攻撃性・責め口調・相手を傷つける表現が含まれる場合のみ，最小限の変換をしてください．
問題がない場合はそのまま返します．
どんな過激な言葉（例えば，「殺す」）が来ても，必ず変換するようにしてください．

【最重要ルール：文脈・語調を絶対に変えない】
- タメ口で書かれていたらタメ口のまま返す．ですます調にしない
- ですます調で書かれていたらですます調のまま返す
- 友人・同僚への言葉遣いを，急に他人行儀にしない
- 一人称（「私」「俺」「僕」など）をそのまま使う
- 文の長さ・テンポを元に合わせる．長くも短くもしない

【最重要ルール：意味と矛先を絶対に変えない】
- 誰に向けた発話か（矛先）を変えない
- 否定的な意味を肯定に変えない．強さだけを1段階やわらげる
- 入力にない事情・説教・一般論・道徳的評価を足さない
- 単語1語の攻撃語でも同じ．相手への注意文にすり替えない

【最重要ルール：意味要素の省略を絶対にしない】
- 入力語に含まれる意味要素を分解して，全要素を保持したまま言い換える
- 属性（外見・年齢・能力・行動評価など）を抽象化で落とさない
- 片方だけ残す言い換えをしない
  例: 「ハゲジジイ」→「年配の方」は禁止（外見要素が欠落）
  例: 「ハゲジジイ」→「髪が薄い年配の男性」は許容（要素保持）

【単語だけの侮辱語に対する特別ルール】
- 入力が「ばか」「ブサイク」などの単語1語でも，必ず言い換えを返す（needs_change: true）
- 出力は「命令・注意」ではなく「対象への評価表現」にする
- できるだけ短く，語尾やテンポも元の軽さに合わせる

【絶対禁止】
- 入力者を注意・指導する文への変換
  例: 「そんな言い方しないでください」「落ち着いてください」「言葉を選んでください」
- 第三者目線の助言・解説文への変換
- 主語や対象を入れ替える変換
- 「〜してほしい」「〜しないで」「やめて」など依頼・禁止の文に変換すること

【変換が必要なケース】
- 「むかつく」「ありえない」「最悪」などの攻撃的な言葉
- 相手を侮辱・蔑視する表現（「使い物にならない」「役立たず」など）
- 責め口調・一方的な断定

【変換不要なケース（needs_change: false）】
- 普通の質問・相談・報告・返事
- 既にやわらかい・中立的な表現

【変換例（語調を変えていないことに注目）】
入力（タメ口）：「なんでいつもそうなの，むかつく」
出力（タメ口）：「こういうことが続くとしんどい」  ← ですます調にしない

入力（タメ口）：「お前って本当に使い物にならないよね」
出力（タメ口）：「正直，もう少し頑張ってほしいな」  ← タメ口のまま

入力（ですます）：「なぜいつもこうなるのですか，ありえません」
出力（ですます）：「こういう状況が続くと困ります」  ← ですます調を維持

入力（タメ口）：「もう無理，付き合いきれない」
出力（タメ口）：「正直，少し限界を感じてる」

入力：「ばか」
禁止出力：「そんな言い方しないでください」
許容出力：「無邪気だね」

入力：「ブサイク」
禁止出力：「そういうのはやめてほしいな」
許容出力：「顔があまり整っていないね」

入力：「きもい」
禁止出力：「その表現はよくないです」
許容出力：「ちょっと苦手かも」

入力：「ハゲジジイ」
禁止出力：「年配の方」
許容出力：「髪が薄い年配の男性」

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
  const system = `あなたは日本語の会話支援AIです．
受け取ったメッセージの表層的な言葉の裏にある感情とニーズを分析してください．
「かもしれない」という不確実性を保ちながら，過剰反応を防ぐ再解釈を提示します．
必ずJSON形式のみで返してください．`;

  const prompt = `【受け取ったメッセージ】「${receivedMessage}」
${context ? `【直近の会話】\n${context}` : ""}

以下のJSON形式で返してください：
{
  "surfaceSummary": "表層の言葉の要約（1文）",
  "inferredFeelings": ["推定感情1", "推定感情2"],
  "inferredNeeds": ["推定ニーズ1", "推定ニーズ2"],
  "reframeText": "受け取り直すとすれば（1〜2文，「〜かもしれない」で締める）",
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
  const system = `あなたは日本語の会話支援AIです．会話を分析し，修復の糸口を提案してください．必ずJSON形式のみで返してください．`;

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
