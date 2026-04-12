import { Redis } from "@upstash/redis";

let _redis: Redis | null = null;
function getRedis(): Redis {
  if (!_redis) {
    _redis = new Redis({
      url: process.env.UPSTASH_REDIS_REST_URL!,
      token: process.env.UPSTASH_REDIS_REST_TOKEN!,
    });
  }
  return _redis;
}

// ─── Types ────────────────────────────────────────────────────────────────────

export interface User {
  id: string;
  loginId: string;       // ログイン用・重複不可・非公開
  displayName: string;   // チャットに表示される名前
  passwordHash: string;  // SHA-256 ハッシュ
  createdAt: string;
}

export interface Room {
  id: string;
  title: string;
  type: "dm" | "group";
  participantIds: string[];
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

// ─── Auth helpers ─────────────────────────────────────────────────────────────

/** 新規登録．loginId が既に存在すれば null を返す */
export async function registerUser(
  loginId: string,
  displayName: string,
  passwordHash: string
): Promise<User | null> {
  const key = `loginid:${loginId.toLowerCase()}`;
  const existing = await getRedis().get<string>(key);
  if (existing) return null; // 重複
  const user: User = {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    loginId,
    displayName,
    passwordHash,
    createdAt: new Date().toISOString(),
  };
  await getRedis().set(`user:${user.id}`, user);
  await getRedis().set(key, user.id);
  return user;
}

/** ログイン．存在しなければ null */
export async function loginUser(loginId: string): Promise<User | null> {
  const id = await getRedis().get<string>(`loginid:${loginId.toLowerCase()}`);
  if (!id) return null;
  return getRedis().get<User>(`user:${id}`);
}

export async function getUser(userId: string): Promise<User | null> {
  return getRedis().get<User>(`user:${userId}`);
}

export async function getUserByLoginId(loginId: string): Promise<User | null> {
  const id = await getRedis().get<string>(`loginid:${loginId.toLowerCase()}`);
  if (!id) return null;
  return getRedis().get<User>(`user:${id}`);
}

// ─── Friend helpers ───────────────────────────────────────────────────────────

export async function addFriend(userIdA: string, userIdB: string): Promise<void> {
  await Promise.all([
    getRedis().sadd(`friends:${userIdA}`, userIdB),
    getRedis().sadd(`friends:${userIdB}`, userIdA),
  ]);
}

export async function getFriendIds(userId: string): Promise<string[]> {
  const members = await getRedis().smembers(`friends:${userId}`);
  return members as string[];
}

export async function isFriend(userIdA: string, userIdB: string): Promise<boolean> {
  return (await getRedis().sismember(`friends:${userIdA}`, userIdB)) === 1;
}

// ─── Room helpers ─────────────────────────────────────────────────────────────

async function getAllRooms(): Promise<Room[]> {
  return (await getRedis().get<Room[]>("rooms")) ?? [];
}

async function saveRooms(rooms: Room[]): Promise<void> {
  await getRedis().set("rooms", rooms);
}

export async function getRoom(roomId: string): Promise<Room | null> {
  const rooms = await getAllRooms();
  return rooms.find((r) => r.id === roomId) ?? null;
}

export async function isParticipant(roomId: string, userId: string): Promise<boolean> {
  const room = await getRoom(roomId);
  return room?.participantIds.includes(userId) ?? false;
}

export async function getRoomsForUser(userId: string): Promise<Room[]> {
  const rooms = await getAllRooms();
  return rooms
    .filter((r) => r.participantIds.includes(userId))
    .sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
}

export async function getOrCreateDmRoom(userIdA: string, userIdB: string): Promise<Room> {
  const pairKey = `dmPairToRoom:${[userIdA, userIdB].sort().join(":")}`;
  const existingId = await getRedis().get<string>(pairKey);
  if (existingId) {
    const room = await getRoom(existingId);
    if (room) return room;
  }
  const [userA, userB] = await Promise.all([getUser(userIdA), getUser(userIdB)]);
  const room: Room = {
    id: `room-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title: `${userA?.displayName ?? "?"} & ${userB?.displayName ?? "?"}`,
    type: "dm",
    participantIds: [userIdA, userIdB],
    createdAt: new Date().toISOString(),
    lastMessageAt: new Date().toISOString(),
    lastMessagePreview: "",
  };
  const rooms = await getAllRooms();
  await saveRooms([...rooms, room]);
  await getRedis().set(pairKey, room.id);
  return room;
}

export async function createGroupRoom(title: string, participantIds: string[]): Promise<Room> {
  const room: Room = {
    id: `room-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    title,
    type: "group",
    participantIds,
    createdAt: new Date().toISOString(),
    lastMessageAt: new Date().toISOString(),
    lastMessagePreview: "",
  };
  const rooms = await getAllRooms();
  await saveRooms([...rooms, room]);
  return room;
}

export async function deleteRoom(roomId: string): Promise<void> {
  const rooms = await getAllRooms();
  await saveRooms(rooms.filter((r) => r.id !== roomId));
  await getRedis().del(`messages:${roomId}`);
}

// ─── Message helpers ──────────────────────────────────────────────────────────

export async function getMessages(roomId: string, after?: string): Promise<ServerMessage[]> {
  const all = await getRedis().lrange<ServerMessage>(`messages:${roomId}`, 0, -1);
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
  await getRedis().rpush(`messages:${msg.roomId}`, message);

  const rooms = await getAllRooms();
  const updated = rooms.map((r) =>
    r.id === msg.roomId
      ? { ...r, lastMessageAt: message.sentAt, lastMessagePreview: message.content.slice(0, 40) }
      : r
  );
  await saveRooms(updated);

  return message;
}
