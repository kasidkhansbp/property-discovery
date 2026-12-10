// Data hook over GET /properties/search. Idle (no request) until there is a
// submitted query. A 4xx means the query itself is unusable (too short, too
// broad), so it isn't retried: retrying would give the same answer.

import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";

import { ApiError } from "../api/client";
import { fetchPropertySearch } from "../api/properties";

// Match DEFAULT_SEARCH_LIMIT / MAX_SEARCH_LIMIT in gateway/app/properties_query.py.
export const SEARCH_PAGE_SIZE = 20;
export const SEARCH_MAX_LIMIT = 100;

const STALE_TIME_MS = 5 * 60 * 1000;

function retrySearch(failures: number, error: Error) {
  return !(error instanceof ApiError && error.status >= 400 && error.status < 500) && failures < 1;
}

/**
 * Shared with the submit and "I'm Feeling Lucky" fetches, so they fill the same
 * cache entry. `submitted` is not part of the key: it only tells the gateway to
 * record the search.
 */
export function propertySearchQuery(q: string, limit: number, submitted = false) {
  const query = q.trim();
  return {
    queryKey: ["property-search", query, limit] as const,
    queryFn: ({ signal }: { signal?: AbortSignal }) =>
      fetchPropertySearch(query, limit, signal, submitted),
    staleTime: STALE_TIME_MS,
  };
}

export function usePropertySearch(q: string, limit: number) {
  const query = q.trim();
  return useQuery({
    ...propertySearchQuery(query, limit),
    enabled: query.length > 0,
    // "Show more" keeps the current results on screen while the longer list loads.
    placeholderData: keepPreviousData,
    retry: retrySearch,
  });
}

/**
 * Starts the request for a search the person typed and submitted, marked so the
 * gateway records it. usePropertySearch then joins this request instead of
 * sending its own. Its own requests (reload, Back, shared link, "Show more")
 * are never marked, and a repeat answered from cache sends nothing.
 */
export function useSubmitSearch() {
  const client = useQueryClient();
  return (q: string) => {
    void client.prefetchQuery({
      ...propertySearchQuery(q, SEARCH_PAGE_SIZE, true),
      retry: retrySearch,
    });
  };
}
