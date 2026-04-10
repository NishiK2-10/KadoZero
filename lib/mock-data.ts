import { Conversation } from "./types";

const now = new Date();
const hoursAgo = (h: number) =>
  new Date(now.getTime() - h * 60 * 60 * 1000).toISOString();
const daysAgo = (d: number) =>
  new Date(now.getTime() - d * 24 * 60 * 60 * 1000).toISOString();

export const MOCK_CONVERSATIONS: Conversation[] = [
  {
    id: "conv-1",
    title: "みなみ",
    participants: [
      { id: "self", displayName: "あなた", role: "self", avatarInitial: "あ" },
      {
        id: "minami",
        displayName: "みなみ",
        role: "other",
        avatarInitial: "み",
      },
    ],
    intent: { category: "気持ちを伝えたい", detail: "最近の距離感について" },
    messages: [
      {
        id: "m1-1",
        conversationId: "conv-1",
        senderId: "minami",
        content: "最近どう？なんか忙しそうだったね",
        sentAt: hoursAgo(3),
      },
      {
        id: "m1-2",
        conversationId: "conv-1",
        senderId: "self",
        content: "うん、少し余裕なくて。でも元気だよ",
        sentAt: hoursAgo(2.9),
      },
      {
        id: "m1-3",
        conversationId: "conv-1",
        senderId: "minami",
        content: "そっか。また遊ぼうね，時間あるときに",
        sentAt: hoursAgo(2.8),
      },
      {
        id: "m1-4",
        conversationId: "conv-1",
        senderId: "self",
        content:
          "うん，ありがとう．正直，最近少し寂しかったんだよね．もう少し近くにいてほしいな，って思ってた",
        sentAt: hoursAgo(2.5),
        wasAiSuggested: true,
        reflectionChoice: "good",
      },
      {
        id: "m1-5",
        conversationId: "conv-1",
        senderId: "minami",
        content:
          "ごめん，そんな風に感じさせてたんだね．ちゃんと言ってくれてありがとう．もっと連絡するね",
        sentAt: hoursAgo(2.4),
      },
    ],
    health: {
      toneScore: 78,
      misalignmentRisk: "low",
      balanceScore: 52,
      toneHistory: [
        { turnIndex: 0, score: 75 },
        { turnIndex: 1, score: 72 },
        { turnIndex: 2, score: 74 },
        { turnIndex: 3, score: 80 },
        { turnIndex: 4, score: 85 },
      ],
    },
    createdAt: daysAgo(1),
    lastMessageAt: hoursAgo(2.4),
  },
  {
    id: "conv-2",
    title: "田中（ゼミ）",
    participants: [
      { id: "self", displayName: "あなた", role: "self", avatarInitial: "あ" },
      {
        id: "tanaka",
        displayName: "田中",
        role: "other",
        avatarInitial: "田",
      },
    ],
    intent: {
      category: "フィードバックを伝えたい",
      detail: "発表スライドについて",
    },
    messages: [
      {
        id: "m2-1",
        conversationId: "conv-2",
        senderId: "tanaka",
        content: "先輩，スライド見てもらえましたか？",
        sentAt: hoursAgo(5),
      },
      {
        id: "m2-2",
        conversationId: "conv-2",
        senderId: "self",
        content:
          "見たよ．この図，何が言いたいのか正直よくわからない．もう少し説明が必要だと思う",
        sentAt: hoursAgo(4.8),
      },
      {
        id: "m2-3",
        conversationId: "conv-2",
        senderId: "tanaka",
        content: "そうですか……わかりました",
        sentAt: hoursAgo(4.6),
      },
      {
        id: "m2-4",
        conversationId: "conv-2",
        senderId: "self",
        content:
          "ちょっと言い方がきつかったかも．この図で一番伝えたかったことって何？そこを聞かせてほしい",
        sentAt: hoursAgo(4.4),
        wasAiSuggested: true,
      },
      {
        id: "m2-5",
        conversationId: "conv-2",
        senderId: "tanaka",
        content:
          "実は，比較データの変化を見せたくて……でも確かに見づらいですよね",
        sentAt: hoursAgo(4.2),
      },
      {
        id: "m2-6",
        conversationId: "conv-2",
        senderId: "self",
        content:
          "なるほど！それならグラフ形式の方が伝わりやすいかも．一緒に考えようか",
        sentAt: hoursAgo(4.0),
      },
    ],
    health: {
      toneScore: 42,
      misalignmentRisk: "medium",
      balanceScore: 38,
      toneHistory: [
        { turnIndex: 0, score: 68 },
        { turnIndex: 1, score: 35 },
        { turnIndex: 2, score: 28 },
        { turnIndex: 3, score: 50 },
        { turnIndex: 4, score: 65 },
        { turnIndex: 5, score: 72 },
      ],
    },
    createdAt: daysAgo(2),
    lastMessageAt: hoursAgo(4.0),
  },
  {
    id: "conv-3",
    title: "バイトの先輩",
    participants: [
      { id: "self", displayName: "あなた", role: "self", avatarInitial: "あ" },
      {
        id: "senpai",
        displayName: "先輩",
        role: "other",
        avatarInitial: "先",
      },
    ],
    intent: { category: "断りたい", detail: "シフト交換の依頼を断る" },
    messages: [
      {
        id: "m3-1",
        conversationId: "conv-3",
        senderId: "senpai",
        content: "今週土曜のシフト，代わってもらえない？",
        sentAt: daysAgo(1),
      },
      {
        id: "m3-2",
        conversationId: "conv-3",
        senderId: "self",
        content:
          "先輩，正直に言うと，最近自分の予定が立て込んでいて，シフト交換の対応が難しい状況が続きそうです．先輩のことは好きなので正直に伝えたかったんですが，基本的に今後は難しいかもしれません",
        sentAt: daysAgo(1),
        wasAiSuggested: true,
        reflectionChoice: "good",
      },
      {
        id: "m3-3",
        conversationId: "conv-3",
        senderId: "senpai",
        content: "そっか，ありがとう正直に言ってくれて．無理言ってごめんね",
        sentAt: daysAgo(1),
      },
    ],
    health: {
      toneScore: 65,
      misalignmentRisk: "low",
      balanceScore: 55,
      toneHistory: [
        { turnIndex: 0, score: 60 },
        { turnIndex: 1, score: 70 },
        { turnIndex: 2, score: 75 },
      ],
    },
    createdAt: daysAgo(3),
    lastMessageAt: daysAgo(1),
  },
];
