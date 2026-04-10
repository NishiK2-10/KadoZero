"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Message } from "@/lib/types";

interface RepairModalProps {
  open: boolean;
  onClose: () => void;
  messages: Message[];
  intent: string;
  onAdoptRepair: (text: string) => void;
}

interface RepairResult {
  repairAnalysis: string;
  misalignmentPoints: string[];
  repairSuggestions: string[];
}

export function RepairModal({
  open,
  onClose,
  messages,
  intent,
  onAdoptRepair,
}: RepairModalProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<RepairResult | null>(null);
  const [error, setError] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const runAnalysis = async () => {
    setLoading(true);
    setError(false);
    setResult(null);

    try {
      const recentMessages = messages.slice(-10).map((m) => ({
        role: m.senderId === "self" ? "self" : "other",
        content: m.content,
      }));

      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "analyze_conversation",
          messages: recentMessages,
          intent,
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) throw new Error();
      setResult(data as RepairResult);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleOpen = (isOpen: boolean) => {
    if (isOpen && !result && !loading) runAnalysis();
    if (!isOpen) onClose();
  };

  const handleAdopt = () => {
    if (selectedIdx !== null && result) {
      onAdoptRepair(result.repairSuggestions[selectedIdx]);
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-gray-800">
            この会話を立て直すために
          </DialogTitle>
        </DialogHeader>

        {loading && (
          <div className="space-y-3 animate-pulse py-2">
            <div className="h-3 bg-gray-100 rounded w-full" />
            <div className="h-3 bg-gray-100 rounded w-4/5" />
            <div className="h-3 bg-gray-100 rounded w-3/4" />
          </div>
        )}

        {error && (
          <div className="text-sm text-gray-500 py-2">
            分析を取得できませんでした。
            <button
              onClick={runAnalysis}
              className="ml-2 text-blue-500 underline text-xs"
            >
              再試行
            </button>
          </div>
        )}

        {result && !loading && (
          <div className="space-y-4">
            <div className="text-sm text-gray-700 leading-relaxed">
              {result.repairAnalysis}
            </div>

            {result.misalignmentPoints.length > 0 && (
              <div>
                <div className="text-xs text-gray-400 mb-1">ズレのポイント</div>
                <ul className="space-y-1">
                  {result.misalignmentPoints.map((p, i) => (
                    <li key={i} className="text-xs text-amber-700 flex gap-1">
                      <span>•</span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div>
              <div className="text-xs text-gray-400 mb-2">
                修復の入り口となる一言
              </div>
              <div className="space-y-2">
                {result.repairSuggestions.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => setSelectedIdx(i)}
                    className={`w-full text-left rounded-xl px-4 py-3 text-sm leading-relaxed transition-all border ${
                      selectedIdx === i
                        ? "border-blue-400 bg-blue-50 text-blue-800"
                        : "border-gray-100 bg-gray-50 text-gray-700 hover:border-gray-200"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 text-xs"
                onClick={onClose}
              >
                このまま続ける
              </Button>
              <Button
                size="sm"
                className="flex-1 text-xs bg-blue-500 hover:bg-blue-600 text-white"
                disabled={selectedIdx === null}
                onClick={handleAdopt}
              >
                使ってみる
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
