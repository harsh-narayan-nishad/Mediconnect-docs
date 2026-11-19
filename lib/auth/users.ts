/**
 * Front-end-only sign-in. The only accounts that can open the docs are hardcoded here; there is no server and
 * no backend. Passwords are not stored in plain text: each entry keeps SHA-256("mediconnect-docs:<username>:<password>").
 * To add a person or change a password, put the new hash here (e.g.
 *   printf '%s' 'mediconnect-docs:aman.jain:NewPass' | shasum -a 256
 * ).
 *
 * The session lives in this browser's localStorage for 7 days; signing out clears it. This only hides the docs
 * behind the sign-in screen: the pages themselves are not locked on the server.
 */
export interface DocsUser { id: string; username: string; name: string; hash: string }

export const USERS: readonly DocsUser[] = [
  { id: "user-002", username: "harsh.nishad", name: "Harsh Narayan Nishad", hash: "de2fc1dc4d61c26b89446f367c497f18a76fbbc465e87e1b64c399d6596263a8" },
  { id: "user-022", username: "prasoon.rawat", name: "Prasoon Priya Rawat", hash: "235f3699f071a52a8d484189fd9216b91697e0c84f0788c17b19ba10058076d3" },
  { id: "user-023", username: "keerti.agarwal", name: "Keerti Agarwal", hash: "6a320daba4763aa389fb15b730f6278f1206fd79bec109ff3673b35dd0c896c3" },
  { id: "user-024", username: "aman.jain", name: "Aman Jain", hash: "e1e74affcc71dc1063958a3c72eec3b31af3e3b5c28092cc8bd5869475411855" },
];

export interface DocsSession { username: string; name: string; signedInAt: number; expiresAt: number }

const SESSION_KEY = "mediconnect-docs-session";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function save(user: DocsUser): DocsSession {
  const now = Date.now();
  const session = { username: user.username, name: user.name, signedInAt: now, expiresAt: now + SESSION_MS };
  try { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); } catch { /* storage blocked: signed in for this page only */ }
  return session;
}

/** Username + password sign-in. Returns the new session, or null for a wrong username or password. */
export async function signIn(username: string, password: string): Promise<DocsSession | null> {
  const name = username.trim().toLowerCase();
  const user = USERS.find((u) => u.username === name);
  const hash = await sha256(`mediconnect-docs:${name}:${password}`);
  return user && user.hash === hash ? save(user) : null;
}

/**
 * "Continue with Google": reads the e-mail from the ID token Google's button returned and signs in when it is one
 * of the team accounts listed in NEXT_PUBLIC_DOCS_GOOGLE_ACCOUNTS ("email:username,email:username,…").
 */
export function signInWithGoogle(credential: string): DocsSession | null {
  try {
    const part = credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(part + "===".slice((part.length + 3) % 4))) as { email?: string; email_verified?: boolean | string; aud?: string; exp?: number };
    const verified = payload.email_verified === true || payload.email_verified === "true";
    const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
    if (!payload.email || !verified || (clientId && payload.aud !== clientId) || (payload.exp ?? 0) * 1000 < Date.now()) return null;
    for (const pair of (process.env.NEXT_PUBLIC_DOCS_GOOGLE_ACCOUNTS ?? "").split(",")) {
      const [email, username] = pair.split(":").map((s) => s?.trim().toLowerCase());
      const user = email === payload.email.toLowerCase() ? USERS.find((u) => u.username === username) : undefined;
      if (user) return save(user);
    }
  } catch { /* not a valid token */ }
  return null;
}

/** The signed-in person in this browser, or null (none, expired, or storage unreadable). */
export function getSession(): DocsSession | null {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY) ?? "null") as DocsSession | null;
    if (s && typeof s.expiresAt === "number" && s.expiresAt > Date.now() && USERS.some((u) => u.username === s.username)) return s;
    localStorage.removeItem(SESSION_KEY);
  } catch { /* storage blocked */ }
  return null;
}

export function signOut() {
  try { localStorage.removeItem(SESSION_KEY); } catch { /* storage blocked */ }
}
