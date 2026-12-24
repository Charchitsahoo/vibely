import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/** A random, URL-safe value that cannot be guessed (256 bits). */
export function createToken(): string {
  return randomBytes(32).toString('base64url');
}

export function sha256(value: string): Buffer {
  return createHash('sha256').update(value).digest();
}

/** Compares two secrets without revealing through timing how much of them matches. */
export function isSameSecret(a: string, b: string): boolean {
  return timingSafeEqual(sha256(a), sha256(b));
}
