import "server-only";
import { randomBytes } from "node:crypto";

/**
 * Login email for staff who sign in with their phone number. The .invalid
 * top-level domain is reserved, so this address can never receive mail.
 */
export function phoneLoginEmail(phone: string): string {
  return `${phone}@phone.nestfood.invalid`;
}

// No 0/o, 1/l/i: easy to read out or type from a WhatsApp message.
const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** A temporary password like "k7mq-x2pt-h9cw". The person must change it on first sign in. */
export function temporaryPassword(): string {
  const group = () =>
    Array.from(randomBytes(4), (b) => ALPHABET[b % ALPHABET.length]).join("");
  return `${group()}-${group()}-${group()}`;
}
