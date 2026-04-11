import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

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

export async function getRooms(): Promise<Room[]> {
  const rooms = (await redis.get<Room[]>("rooms")) ?? [];
  return rooms.sort(
    (a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()
  );
}

export async function roomExists(roomId: string): Promise<boolean> {
  const rooms = (await redis.get<Room[]>("rooms")) ?? [];
  return rooms.some((r) => r.id === roomId);
}

export async function addRoom(title: string): Promise<Room> {
  const room: Room = {
    id: `room-${Date.now()}`,
    title,
    createdAt: new Date().toISOString(),
    lastMessageAt: new Date().toISOString(),
    lastMessagePreview: "",
  };
  const rooms = (await redis.get<Room[]>("rooms")) ?? [];
  await redis.set("rooms", [...rooms, room]);
  return room;
}

export async function deleteRoom(roomId: string): Promise<void> {
  const rooms = (await redis.get<Room[]>("rooms")) ?? [];
  await redis.set("rooms", rooms.filter((r) => r.id !== roomId));
  await redis.del(`messages:${roomId}`);
}

export async function getMessages(roomId: string, after?: string): Promise<ServerMessage[]> {
  const all = (await redis.lrange<ServerMessage>(`messages:${roomId}`, 0, -1));
  if (!after) return all;
  return all.filter((m) => m.sentAt > after);
}

export async function addMessage(
  msg: Omit<ServerMessage, "id" | "sentAt">
): Promise<ServerMessage> {
  const message: ServerMessage = {
    ...msg,
    id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    sentAt: new Date().toISOString(),
  };
  await redis.rpush(`messages:${msg.roomId}`, message);

  const rooms = (await redis.get<Room[]>("rooms")) ?? [];
  const updated = rooms.map((r) =>
    r.id === msg.roomId
      ? { ...r, lastMessageAt: message.sentAt, lastMessagePreview: message.content.slice(0, 40) }
      : r
  );
  await redis.set("rooms", updated);

  return message;
}
