import { hash, verify } from "@node-rs/argon2";
import { newToken } from "./token";
const OPTS = { memoryCost: 19456, timeCost: 2, parallelism: 1 }; // Argon2id (library default algorithm), OWASP minimum parameters
export const hashPassword = (p: string) => hash(p, OPTS);
export async function verifyPassword(h: string, p: string) { try { return await verify(h, p); } catch { return false; } }
let dummy: Promise<string> | undefined;
/** Verify against a throwaway hash when the account does not exist, so login timing does not reveal valid emails. */
export const dummyHash = () => (dummy ??= hashPassword(newToken()));
