export type IntentCategory =
  | "謝りたい"
  | "断りたい"
  | "境界線を伝えたい"
  | "フィードバックを伝えたい"
  | "不満を正直に伝えたい"
  | "確認したい"
  | "率直に反対したい"
  | "気持ちを伝えたい"
  | "なんとなく話したい";

export interface ConversationIntent {
  category: IntentCategory;
  detail?: string;
}

export type MisalignmentRisk = "low" | "medium" | "high";

export interface ConversationHealthSnapshot {
  toneScore: number; // 0-100, 高いほど平和
  misalignmentRisk: MisalignmentRisk;
  balanceScore: number; // 0-100, 50が理想的
  toneHistory: { turnIndex: number; score: number }[];
}

export interface Participant {
  id: string;
  displayName: string;
  role: "self" | "other";
  avatarInitial: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string; // Participant.id
  content: string;
  sentAt: string; // ISO string
  wasAiSuggested?: boolean;
  reflectionChoice?: "good" | "too_much" | "not_enough";
}

export interface Conversation {
  id: string;
  title: string;
  participants: Participant[];
  intent: ConversationIntent | null;
  messages: Message[];
  health: ConversationHealthSnapshot;
  createdAt: string;
  lastMessageAt: string;
}

// AI 分析結果
export interface DraftAnalysis {
  feelings: string[];
  needs: string[];
  riskLevel: "low" | "medium" | "high";
  riskReason: string;
  suggestions: {
    neutral: string;
    softer: string;
    coreGuard: string;
  };
}

export interface ReframeResult {
  surfaceSummary: string;
  inferredFeelings: string[];
  inferredNeeds: string[];
  reframeText: string;
  confidence: "low" | "medium" | "high";
}

export type SuggestionMode = "neutral" | "softer" | "coreGuard";
