import { Message, ConversationHealthSnapshot } from "./types";

const TENSE_WORDS = [
  "なんで",
  "なぜ",
  "ありえない",
  "最悪",
  "むかつく",
  "うざい",
  "は？",
  "はあ",
  "どういうこと",
  "意味わからない",
  "ふざけないで",
  "いい加減",
];

const PEACEFUL_WORDS = [
  "ありがとう",
  "ごめん",
  "わかった",
  "そうなんだ",
  "なるほど",
  "嬉しい",
  "助かる",
  "教えて",
  "どう思う",
];

function scoreSingleMessage(content: string): number {
  let score = 70;

  // ペナルティ
  const hasTenseWord = TENSE_WORDS.some((w) => content.includes(w));
  if (hasTenseWord) score -= 20;

  const exclamationCount = (content.match(/！/g) || []).length;
  if (exclamationCount >= 2) score -= 10;

  const hasAllCaps = /[A-Z]{3,}/.test(content);
  if (hasAllCaps) score -= 5;

  if (content.length < 5) score -= 5; // 短すぎる返信

  // ボーナス
  const hasPeacefulWord = PEACEFUL_WORDS.some((w) => content.includes(w));
  if (hasPeacefulWord) score += 15;

  const hasQuestion = content.includes("？") || content.includes("?");
  if (hasQuestion) score += 5;

  if (content.length > 40) score += 5; // 丁寧な長さ

  return Math.max(0, Math.min(100, score));
}

export function calculateHealth(
  messages: Message[]
): ConversationHealthSnapshot {
  if (messages.length === 0) {
    return {
      toneScore: 75,
      misalignmentRisk: "low",
      balanceScore: 50,
      toneHistory: [],
    };
  }

  const recent = messages.slice(-10);
  const toneHistory = recent.map((m, i) => ({
    turnIndex: i,
    score: scoreSingleMessage(m.content),
  }));

  const avgTone =
    toneHistory.reduce((sum, t) => sum + t.score, 0) / toneHistory.length;

  // バランス計算
  const selfCount = recent.filter((m) => m.senderId === "self").length;
  const otherCount = recent.length - selfCount;
  const ratio = recent.length > 0 ? selfCount / recent.length : 0.5;
  // 0.5 が理想 → 50点。偏るほど0か100に近づく
  const balanceScore = Math.round(100 - Math.abs(ratio - 0.5) * 200);

  // 誤解リスク
  let misalignmentRisk: "low" | "medium" | "high" = "low";
  if (avgTone < 45) misalignmentRisk = "high";
  else if (avgTone < 60) misalignmentRisk = "medium";

  return {
    toneScore: Math.round(avgTone),
    misalignmentRisk,
    balanceScore: Math.max(0, Math.min(100, balanceScore)),
    toneHistory,
  };
}

export function getToneColor(score: number): string {
  if (score >= 65) return "#93C5FD"; // 青（落ち着き）
  if (score >= 45) return "#FCD34D"; // 黄（注意）
  return "#F87171"; // 赤（緊張）
}

export function getToneLabel(score: number): string {
  if (score >= 70) return "落ち着いた対話";
  if (score >= 55) return "やや緊張気味";
  if (score >= 40) return "注意が必要";
  return "緊張した状態";
}

export function getMisalignmentLabel(risk: "low" | "medium" | "high"): string {
  if (risk === "low") return "低い";
  if (risk === "medium") return "中程度";
  return "高い";
}
