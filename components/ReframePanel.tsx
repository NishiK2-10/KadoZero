"use client";

import { ReframeResult } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

interface ReframePanelProps {
  loading: boolean;
  error: boolean;
  result: ReframeResult | null;
  onClose: () => void;
}

export function ReframePanel({
  loading,
  error,
  result,
  onClose,
}: ReframePanelProps) {
  return (
    <div className="bg-white border border-blue-100 rounded-xl p-3 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-200">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-blue-600">
          この言葉の奥にあるかもしれないもの
        </span>
        <button
          onClick={onClose}
          className="text-gray-300 hover:text-gray-500 text-xs"
        >
          ✕
        </button>
      </div>

      {loading && (
        <div className="space-y-2 animate-pulse">
          <div className="h-3 bg-gray-100 rounded w-3/4" />
          <div className="h-3 bg-gray-100 rounded w-1/2" />
          <div className="h-3 bg-gray-100 rounded w-5/6" />
        </div>
      )}

      {error && (
        <div className="text-xs text-gray-400">
          分析を取得できませんでした。
          <br />
          Ollama が起動しているか確認してください。
        </div>
      )}

      {result && !loading && (
        <div className="space-y-2">
          <div>
            <div className="text-xs text-gray-400 mb-1">表層の言葉</div>
            <div className="text-xs text-gray-600">{result.surfaceSummary}</div>
          </div>

          <div>
            <div className="text-xs text-gray-400 mb-1">
              背後の感情（可能性）
            </div>
            <div className="flex flex-wrap gap-1">
              {result.inferredFeelings.map((f, i) => (
                <Badge
                  key={i}
                  variant="secondary"
                  className="text-xs bg-amber-50 text-amber-700 border-amber-200"
                >
                  {f}
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <div className="text-xs text-gray-400 mb-1">
              背後のニーズ（可能性）
            </div>
            <div className="flex flex-wrap gap-1">
              {result.inferredNeeds.map((n, i) => (
                <Badge
                  key={i}
                  variant="secondary"
                  className="text-xs bg-blue-50 text-blue-700 border-blue-200"
                >
                  {n}
                </Badge>
              ))}
            </div>
          </div>

          <div className="bg-blue-50 rounded-lg px-3 py-2">
            <div className="text-xs text-blue-700">{result.reframeText}</div>
          </div>

          <div className="text-xs text-gray-300 text-right">
            ※ AI の推定です
          </div>
        </div>
      )}
    </div>
  );
}
