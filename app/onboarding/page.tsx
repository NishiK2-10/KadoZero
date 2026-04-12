"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppStore } from "@/lib/store";
import { Button } from "@/components/ui/button";

const CARDS = [
  {
    step: 1,
    tag: "問い",
    title: "テキストでのやり取りは，なぜうまくいかないのか",
    body: "チャットには声のトーンも表情も間合いもない．「なんで」という一言が，責めているのか単純な疑問なのかさえ判別できない．その結果，人は表層の言葉だけを受け取り，意図でなく文字に反応し，気づいたら言い合いになっている．",
    visual: (
      <div className="relative w-full h-32 flex items-center justify-center">
        <div className="flex gap-3 items-end">
          <div className="bg-gray-100 rounded-2xl px-4 py-2.5 text-sm text-gray-600 max-w-[140px]">
            なんで返信しないの
          </div>
          <div className="text-2xl">😰</div>
        </div>
        <div className="absolute bottom-2 right-4 text-xs text-gray-400">
          本当は「心配していた」
        </div>
      </div>
    ),
  },
  {
    step: 2,
    tag: "設計",
    title: "言葉には，三つの層がある",
    body: "KadoZero は，あなたのメッセージを「表層の言葉」「感情」「ニーズ」の三層に分解します．そして相手の言葉も，同じように読み解きます．表層同士の衝突ではなく，ニーズとニーズの対話を可能にします．",
    visual: (
      <div className="w-full flex justify-center">
        <div className="space-y-1.5 text-center">
          {[
            { label: "表層", example: "「なんで返信しないの」", color: "#F87171" },
            { label: "感情", example: "→ 不安，傷ついた感覚", color: "#FCD34D" },
            { label: "ニーズ", example: "→ つながりを感じたい", color: "#93C5FD" },
          ].map((item) => (
            <div
              key={item.label}
              className="flex items-center gap-3 rounded-xl px-4 py-2 text-sm"
              style={{ backgroundColor: `${item.color}20` }}
            >
              <span
                className="text-xs font-medium w-10 shrink-0"
                style={{ color: item.color }}
              >
                {item.label}
              </span>
              <span className="text-gray-600 text-xs text-left">{item.example}</span>
            </div>
          ))}
        </div>
      </div>
    ),
  },
  {
    step: 3,
    tag: "体験",
    title: "本音を言える，でも関係は壊れない",
    body: "AIが文章を「やさしく書き直す」のではありません．あなたが自分の本音を理解し，それを壊れにくい形で届けるプロセスを支援します．あなたの「No」は守られ，あなたの「怒り」は消えません．",
    visual: (
      <div className="w-full space-y-2">
        <div className="text-xs text-gray-400 mb-2 text-center">
          「断りたいのに言えない」そんな時
        </div>
        {[
          {
            mode: "before",
            label: "あなたの本音",
            text: "正直無理です，いつも頼まれてしんどい",
            bg: "#F3F4F6",
          },
          {
            mode: "after",
            label: "KadoZero の候補",
            text: "最近少し余裕がなくて，難しい状況が続きそうです",
            bg: "#EFF6FF",
          },
        ].map((item) => (
          <div
            key={item.mode}
            className="rounded-xl px-3 py-2"
            style={{ backgroundColor: item.bg }}
          >
            <div className="text-xs text-gray-400 mb-0.5">{item.label}</div>
            <div className="text-sm text-gray-700">{item.text}</div>
          </div>
        ))}
        <div className="text-xs text-center text-green-600">
          ✓ 断るという核は保持されています
        </div>
      </div>
    ),
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { initConversations, setFirstVisitDone } = useAppStore();
  const [current, setCurrent] = useState(0);

  const handleNext = () => {
    if (current < CARDS.length - 1) {
      setCurrent(current + 1);
    } else {
      initConversations();
      setFirstVisitDone();
      router.replace("/");
    }
  };

  const handleSkip = () => {
    initConversations();
    setFirstVisitDone();
    router.replace("/");
  };

  const card = CARDS[current];

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center px-6"
      style={{ backgroundColor: "#FAFAF9" }}
    >
      <div className="w-full max-w-sm">
        {/* ロゴ */}
        <div className="text-center mb-8">
          <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
            KadoZero
          </h1>
          <p className="text-xs text-gray-400 mt-1">世界一やさしいチャット</p>
        </div>

        {/* ステップインジケータ */}
        <div className="flex gap-1.5 justify-center mb-6">
          {CARDS.map((_, i) => (
            <div
              key={i}
              className="h-1 rounded-full transition-all duration-300"
              style={{
                width: i === current ? "24px" : "8px",
                backgroundColor: i === current ? "#3B82F6" : "#E5E7EB",
              }}
            />
          ))}
        </div>

        {/* カード */}
        <div
          key={current}
          className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm animate-in fade-in slide-in-from-right-4 duration-300"
        >
          <span className="text-xs text-blue-500 font-medium">{card.tag}</span>
          <h2 className="text-base font-semibold text-gray-900 mt-1 mb-3 leading-snug">
            {card.title}
          </h2>

          {/* ビジュアル */}
          <div className="mb-4">{card.visual}</div>

          <p className="text-sm text-gray-600 leading-relaxed">{card.body}</p>
        </div>

        {/* ナビゲーション */}
        <div className="flex gap-3 mt-6">
          <button
            onClick={handleSkip}
            className="text-sm text-gray-400 hover:text-gray-600 px-4 py-2"
          >
            スキップ
          </button>
          <Button
            className="flex-1 bg-blue-500 hover:bg-blue-600 text-white rounded-xl py-5"
            onClick={handleNext}
          >
            {current < CARDS.length - 1 ? "次へ" : "始める →"}
          </Button>
        </div>
      </div>
    </div>
  );
}
