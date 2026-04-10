"use client";

import { useState } from "react";

interface UsernamePromptProps {
  onConfirm: (name: string) => void;
}

export function UsernamePrompt({ onConfirm }: UsernamePromptProps) {
  const [value, setValue] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const name = value.trim();
    if (!name) return;
    onConfirm(name);
  };

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 px-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
        <div className="text-center mb-5">
          <div className="text-3xl mb-2">✦</div>
          <h2 className="text-lg font-semibold text-gray-900">あなたの名前を教えてください</h2>
          <p className="text-sm text-gray-400 mt-1">チャットに表示されます</p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="例：みなみ、田中、あなた…"
            autoFocus
            maxLength={20}
            className="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-blue-300 bg-gray-50"
          />
          <button
            type="submit"
            disabled={!value.trim()}
            className="w-full bg-blue-500 hover:bg-blue-600 disabled:bg-gray-200 text-white rounded-xl py-3 text-sm font-medium transition-colors"
          >
            はじめる
          </button>
        </form>
      </div>
    </div>
  );
}
