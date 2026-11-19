import "server-only";

/**
 * The only accounts that can open the docs. Passwords are not kept here: they are stored and checked by the
 * Pacewise backend (see app/api/auth/login/route.ts). After the backend accepts a password, the account it
 * returns must have one of these usernames, or the docs stay closed. To give someone access, add their
 * Pacewise username here.
 */
export interface DocsUser { username: string; name: string }

export const USERS: readonly DocsUser[] = [
  { username: "aman.jain", name: "Aman Jain" },
  { username: "keerti.agarwal", name: "Keerti Agarwal" },
  { username: "harsh.nishad", name: "Harsh Narayan Nishad" },
  { username: "prasoon.rawat", name: "Prasoon Priya Rawat" },
];
