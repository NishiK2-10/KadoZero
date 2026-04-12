import { createHash } from "crypto";

/** loginId + password を組み合わせた SHA-256 ハッシュを返す */
export function hashPassword(loginId: string, password: string): string {
  return createHash("sha256")
    .update(`${loginId.toLowerCase()}:${password}:kz-2024`)
    .digest("hex");
}
