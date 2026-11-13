import "server-only";

/**
 * The only accounts that can open the docs. Passwords are never stored: each entry keeps a random salt and a
 * PBKDF2-SHA256 hash (210 000 iterations, 32 bytes). To add a person or change a password, generate a new
 * salt + hash with the same parameters (see README) and replace the entry.
 */
export interface DocsUser { username: string; name: string; salt: string; hash: string }

export const PBKDF2_ITERATIONS = 210_000;

export const USERS: readonly DocsUser[] = [
  { username: "aman.jain", name: "Aman Jain", salt: "p-CQRyOmkNXvRH_iVcmL-w", hash: "B6efH0JVxsf4pJbrREDOzYMAsmBMIo6IkbP3B5lLH_U" },
  { username: "keerti.agarwal", name: "Keerti Agarwal", salt: "1D0jIJliRtW7BDp0DNeu8g", hash: "WrpTKfrkMOhMtox4p79WEwbMbBgPQV84V0hdY_utUEU" },
  { username: "harsh.nishad", name: "Harsh Narayan Nishad", salt: "VHmxbcyYGNks8bw-IjQOCg", hash: "lwMXQ-BAQILddczZHludxQKbBWxLNbFsmKNlt1UqNC0" },
  { username: "prasoon.rawat", name: "Prasoon Priya Rawat", salt: "gLNmDd_vGe2GV4CqlfdB1g", hash: "gQmRxclcg_V92Dl7mRvyHzza91jRtQ2_5_rAjtoXdF8" },
];
