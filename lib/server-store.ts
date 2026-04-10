export interface Room {
  id: string;
  title: string;
  createdAt: string;
  lastMessageAt: string;
  lastMessagePreview: string;
}

export interface ServerMessage {
  id: string;
  roomId: string;
  senderName: string;
  content: string;
  originalContent: string;
  wasAiSuggested: boolean;
  sentAt: string;
}

interface KadoZeroStore {
  rooms: Map<string, Room>;
  messages: Map<string, ServerMessage[]>;
}

declare global {
  // eslint-disable-next-line no-var
  var __kadoZeroStore: KadoZeroStore | undefined;
}

// HMR でリセットされないよう globalThis に保持する
export const db: KadoZeroStore =
  globalThis.__kadoZeroStore ??
  (globalThis.__kadoZeroStore = {
    rooms: new Map(),
    messages: new Map(),
  });

export function getRooms(): Room[] {
  return Array.from(db.rooms.values()).sort(
    (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
  );
}

export function getMessages(roomId: string, after?: string): ServerMessage[] {
  const all = db.messages.get(roomId) ?? [];
  if (!after) return all;
  return all.filter((m) => m.sentAt > after);
}

export function addRoom(title: string): Room {
  const room: Room = {
    id: `room-${Date.now()}`,
    title,
    createdAt: new Date().toISOString(),
    lastMessageAt: new Date().toISOString(),
    lastMessagePreview: "",
  };
  db.rooms.set(room.id, room);
  db.messages.set(room.id, []);
  return room;
}

export function deleteRoom(roomId: string): boolean {
  const existed = db.rooms.delete(roomId);
  db.messages.delete(roomId);
  return existed;
}

export function addMessage(msg: Omit<ServerMessage, "id" | "sentAt">): ServerMessage {
  const message: ServerMessage = {
    ...msg,
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sentAt: new Date().toISOString(),
  };
  const list = db.messages.get(msg.roomId) ?? [];
  list.push(message);
  db.messages.set(msg.roomId, list);

  // ルームの最終メッセージを更新
  const room = db.rooms.get(msg.roomId);
  if (room) {
    room.lastMessageAt = message.sentAt;
    room.lastMessagePreview = message.content.slice(0, 40);
  }
  return message;
}
