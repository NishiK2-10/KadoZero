"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { IntentCategory, ConversationIntent } from "@/lib/types";

const INTENT_OPTIONS: {
  category: IntentCategory;
  emoji: string;
  description: string;
}[] = [
  { category: "謝りたい", emoji: "🙏", description: "誠意を伝えたい" },
  { category: "断りたい", emoji: "🚫", description: "相手を傷つけずに断る" },
  {
    category: "境界線を伝えたい",
    emoji: "🛡",
    description: "自分の限界を守りたい",
  },
  {
    category: "フィードバックを伝えたい",
    emoji: "💡",
    description: "建設的に伝えたい",
  },
  {
    category: "不満を正直に伝えたい",
    emoji: "😤",
    description: "本音を届けたい",
  },
  { category: "確認したい", emoji: "🔍", description: "認識を合わせたい" },
  {
    category: "率直に反対したい",
    emoji: "✋",
    description: "意見をはっきり言いたい",
  },
  { category: "気持ちを伝えたい", emoji: "💬", description: "心のうちを話す" },
  {
    category: "なんとなく話したい",
    emoji: "☕",
    description: "特に目的はない",
  },
];

const INTENT_AI_HINTS: Record<IntentCategory, string> = {
  謝りたい: "誠意が伝わる言い方をサポートします",
  断りたい: "あなたの「No」を守りながら、関係を壊しにくい表現を提案します",
  境界線を伝えたい: "主張の核を消さない「境界線保持モード」で動きます",
  フィードバックを伝えたい: "批判ではなく建設的な言葉に変換します",
  不満を正直に伝えたい: "本音を保ちながら、受け取りやすい形を提案します",
  確認したい: "相手が答えやすい質問の形を提案します",
  率直に反対したい: "反対の核を保ちつつ、対話が続く表現を提案します",
  気持ちを伝えたい: "感情が正確に届く言葉を一緒に見つけます",
  なんとなく話したい: "提案は控えめにします。自由に話してください",
};

interface IntentModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (intent: ConversationIntent) => void;
  current: ConversationIntent | null;
}

export function IntentModal({
  open,
  onClose,
  onSelect,
  current,
}: IntentModalProps) {
  const [selected, setSelected] = useState<IntentCategory | null>(
    current?.category ?? null
  );
  const [detail, setDetail] = useState(current?.detail ?? "");

  const handleConfirm = () => {
    if (!selected) return;
    onSelect({ category: selected, detail: detail || undefined });
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-gray-800">
            今日の会話の目的は？
          </DialogTitle>
          <p className="text-xs text-gray-500 mt-1">
            目的を選ぶと、AI がその目的に合わせてサポートします
          </p>
        </DialogHeader>

        <div className="grid grid-cols-1 gap-2 mt-2">
          {INTENT_OPTIONS.map((opt) => (
            <button
              key={opt.category}
              onClick={() => setSelected(opt.category)}
              className={`flex items-start gap-3 rounded-xl px-4 py-3 text-left transition-all border ${
                selected === opt.category
                  ? "border-blue-400 bg-blue-50"
                  : "border-gray-100 hover:border-gray-200 hover:bg-gray-50"
              }`}
            >
              <span className="text-lg">{opt.emoji}</span>
              <div>
                <div className="text-sm font-medium text-gray-800">
                  {opt.category}
                </div>
                <div className="text-xs text-gray-500">{opt.description}</div>
              </div>
            </button>
          ))}
        </div>

        {selected && (
          <div className="mt-3 animate-in fade-in duration-200">
            <div className="text-xs text-blue-600 bg-blue-50 rounded-lg px-3 py-2">
              {INTENT_AI_HINTS[selected]}
            </div>
            <input
              type="text"
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
              placeholder="もう少し詳しく（任意）"
              className="mt-2 w-full text-sm rounded-lg border border-gray-200 px-3 py-2 focus:outline-none focus:border-blue-300 bg-white"
            />
          </div>
        )}

        <div className="flex gap-2 mt-3">
          <Button variant="outline" className="flex-1 text-sm" onClick={onClose}>
            スキップ
          </Button>
          <Button
            className="flex-1 text-sm bg-blue-500 hover:bg-blue-600 text-white"
            disabled={!selected}
            onClick={handleConfirm}
          >
            設定して始める
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
