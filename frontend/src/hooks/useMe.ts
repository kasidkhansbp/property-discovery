// Who is signed in. One cached `/auth/me` call decides what the app shows:
// the sign-in page (null), the "being reviewed" screen (pending) or the app.

import { useQuery } from "@tanstack/react-query";

import { fetchMe, type Me } from "../api/auth";

export const ME_KEY = ["me"] as const;

export function useMe() {
  return useQuery<Me | null>({
    queryKey: ME_KEY,
    queryFn: ({ signal }) => fetchMe(signal),
    staleTime: Infinity, // refreshed explicitly on sign-in, sign-out and 401s
    retry: false,
  });
}
