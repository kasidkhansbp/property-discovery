// What to tell a visitor when a request fails: what happened and what to do,
// with no status codes or internal names. (The admin screens show the raw
// status instead, because it helps whoever is fixing it.)

import { ApiError } from "./api/client";

export function errorAdvice(err: unknown): string {
  if (err instanceof ApiError) {
    // 4xx messages are written for the person searching, e.g. "type at least...".
    if (err.status >= 400 && err.status < 500) return err.message;
    return "The problem is on our side. Wait a moment, then try again.";
  }
  // fetch() rejects with a TypeError when no response arrived at all.
  if (err instanceof TypeError) {
    return "Check your internet connection, then try again.";
  }
  return "Wait a moment, then try again.";
}
