"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  Conversation,
  ConversationIntent,
  ConversationHealthSnapshot,
  Message,
} from "./types";
import { MOCK_CONVERSATIONS } from "./mock-data";
import { calculateHealth } from "./tone";

interface AppStore {
  conversations: Conversation[];
  isFirstVisit: boolean;
  drafts: Record<string, string>;
  userName: string | null;
  setUserName: (name: string) => void;

  setFirstVisitDone: () => void;
  initConversations: () => void;
  addConversation: (conv: Conversation) => void;
  addMessage: (conversationId: string, message: Message) => void;
  setIntent: (conversationId: string, intent: ConversationIntent) => void;
  updateHealth: (
    conversationId: string,
    health: ConversationHealthSnapshot
  ) => void;
  setDraft: (conversationId: string, content: string) => void;
  clearDraft: (conversationId: string) => void;
  getConversation: (id: string) => Conversation | undefined;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set, get) => ({
      conversations: [],
      isFirstVisit: true,
      drafts: {},
      userName: null,

      setUserName: (name) => set({ userName: name }),

      setFirstVisitDone: () => set({ isFirstVisit: false }),

      initConversations: () => {
        const state = get();
        if (state.conversations.length === 0) {
          set({ conversations: MOCK_CONVERSATIONS });
        }
      },

      addConversation: (conv) =>
        set((state) => ({
          conversations: [conv, ...state.conversations],
        })),

      addMessage: (conversationId, message) =>
        set((state) => {
          const updated = state.conversations.map((conv) => {
            if (conv.id !== conversationId) return conv;
            const messages = [...conv.messages, message];
            const health = calculateHealth(messages);
            return {
              ...conv,
              messages,
              health,
              lastMessageAt: message.sentAt,
            };
          });
          return { conversations: updated };
        }),

      setIntent: (conversationId, intent) =>
        set((state) => ({
          conversations: state.conversations.map((conv) =>
            conv.id === conversationId ? { ...conv, intent } : conv
          ),
        })),

      updateHealth: (conversationId, health) =>
        set((state) => ({
          conversations: state.conversations.map((conv) =>
            conv.id === conversationId ? { ...conv, health } : conv
          ),
        })),

      setDraft: (conversationId, content) =>
        set((state) => ({
          drafts: { ...state.drafts, [conversationId]: content },
        })),

      clearDraft: (conversationId) =>
        set((state) => {
          const drafts = { ...state.drafts };
          delete drafts[conversationId];
          return { drafts };
        }),

      getConversation: (id) =>
        get().conversations.find((c) => c.id === id),
    }),
    {
      name: "kadozero-store",
      partialize: (state) => ({
        conversations: state.conversations,
        isFirstVisit: state.isFirstVisit,
        userName: state.userName,
      }),
    }
  )
);
