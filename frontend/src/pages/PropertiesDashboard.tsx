// The two Properties screens, built from Ant Design components.
//
// SearchHome (the home page, "/", for everyone) is a search-engine layout: a
// centred search page with the brand and one big box, and once a query is
// submitted, the bar on top with the results below. The submitted search
// lives in the URL (?q=...&more=1), so Back from a property screen returns to
// the same results, and a search can be shared.
//
// PropertiesTablePage (the admin-only Properties tab) is the full
// `properties` table (one row per UPRN), 50 rows a page. Paging is keyset:
// `cursors` is the list of cursors visited so far (null = first page) and the
// current page uses the last one. Next pushes the page's next_after_uprn, Prev
// pops, First resets; so every page, however deep, is one fast index seek, and
// going back is served from cache. The cursors live above the router
// (useBrowseCursors), so they survive a visit to a property: coming back
// returns to the same table page.

import { useQueryClient } from "@tanstack/react-query";
import { Alert, Button, Skeleton, Typography } from "antd";
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { ApiError } from "../api/client";
import { CursorPagination } from "../components/CursorPagination";
import { HouseAnimation } from "../components/HouseAnimation";
import { PropertiesTable } from "../components/PropertiesTable";
import { EXAMPLES, PropertySearchBar } from "../components/PropertySearchBar";
import { PropertySearchResults } from "../components/PropertySearchResults";
import { useBrowseCursors } from "../hooks/useBrowseCursors";
import { PROPERTIES_PAGE_SIZE, usePropertiesPage } from "../hooks/useProperties";
import {
  propertySearchQuery,
  SEARCH_MAX_LIMIT,
  SEARCH_PAGE_SIZE,
  usePropertySearch,
  useSubmitSearch,
} from "../hooks/usePropertySearch";
import { propertyLinkState, propertyPath } from "../routes";

const { Text, Title } = Typography;

// Random picks for an empty "I'm Feeling Lucky": the examples that aren't a bare UPRN.
const LUCKY_EXAMPLES = EXAMPLES.filter((ex) => !/^\d+$/.test(ex));

function describe(err: unknown) {
  return err instanceof ApiError ? `${err.message} (HTTP ${err.status})` : String(err);
}

export function SearchHome() {
  const [params, setParams] = useSearchParams();
  const searchQuery = params.get("q")?.trim() ?? "";
  const searchLimit = params.get("more") === "1" ? SEARCH_MAX_LIMIT : SEARCH_PAGE_SIZE;
  const search = usePropertySearch(searchQuery, searchLimit);
  const searching = searchQuery.length > 0;
  const submitSearch = useSubmitSearch();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [lucky, setLucky] = useState(false);

  function runSearch(q: string, typed = false) {
    // Start a typed search here, so only those are recorded (see useSubmitSearch).
    if (typed && q) submitSearch(q);
    // A new search is a new history entry, so Back returns to what was before.
    setParams(q ? { q } : {});
  }

  // I'm Feeling Lucky: search, then open the top addressed match's property
  // screen directly. A UPRN with no address has no sales or EPC record (the
  // address comes from EPC), so it is skipped. An empty box tries a random
  // example, never a bare UPRN, which may be one of those. No addressed match,
  // or a query the gateway can't use, falls back to the normal results page,
  // which explains.
  async function feelingLucky(q: string) {
    const query = q || LUCKY_EXAMPLES[Math.floor(Math.random() * LUCKY_EXAMPLES.length)];
    setLucky(true);
    try {
      // Only what the person typed is recorded, not a random example.
      const result = await queryClient.fetchQuery(
        propertySearchQuery(query, SEARCH_PAGE_SIZE, q !== ""),
      );
      const top = result.items.find((row) => row.full_address);
      if (top) {
        navigate(propertyPath(top.uprn), { state: propertyLinkState(top) });
        return;
      }
    } catch {
      /* the results page shows the error */
    } finally {
      setLucky(false);
    }
    runSearch(query);
  }

  function showMore() {
    // Same results, just more of them: replace, don't add a history entry.
    setParams({ q: searchQuery, more: "1" }, { replace: true });
  }

  const bar = (
    <PropertySearchBar
      value={searchQuery}
      onSearch={runSearch}
      busy={search.isFetching}
      layout={searching ? "compact" : "landing"}
      onLucky={feelingLucky}
      luckyBusy={lucky}
    />
  );

  if (!searching) {
    // Search-engine home: the brand, one big box, nothing else on the page.
    return (
      <div className="dashboard">
        <section className="search-landing" aria-labelledby="search-landing-title">
          <div className="search-landing__brand" aria-hidden="true">
            <HouseAnimation />
          </div>
          <Title level={1} id="search-landing-title" className="search-landing__title">
            {/* Words rise in one by one; "Buy" then turns blue and gets an
                underline sweep (see styles.css). */}
            <span className="landing-word">Before</span>{" "}
            <span className="landing-word">You</span>{" "}
            <span className="landing-word landing-word--key">Buy</span>
          </Title>
          <Text type="secondary" className="search-landing__sub">
            Search any home by address, postcode or UPRN
          </Text>
          {bar}
        </section>
      </div>
    );
  }

  // Results page: just the bar on top, like a search engine. Clearing the box
  // (its ×) or Back returns to the search page.
  return (
    <div className="dashboard">
      <section className="search-hero search-hero--compact" aria-label="Search properties">
        {bar}
      </section>
      <SearchBody
        search={search}
        canShowMore={searchLimit < SEARCH_MAX_LIMIT}
        onShowMore={showMore}
      />
    </div>
  );
}

function SearchBody({
  search,
  canShowMore,
  onShowMore,
}: {
  search: ReturnType<typeof usePropertySearch>;
  canShowMore: boolean;
  onShowMore: () => void;
}) {
  if (search.isError) {
    const err = search.error;
    // 4xx: the query can't be used as typed (too short, too broad). The message
    // says what to type instead, so show it as guidance, not as a failure.
    if (err instanceof ApiError && err.status >= 400 && err.status < 500) {
      return (
        <div className="results">
          <Alert type="warning" showIcon message={err.message} />
        </div>
      );
    }
    return (
      <Alert
        type="error"
        showIcon
        message="Search failed."
        description={describe(err)}
        action={
          <Button size="small" danger onClick={() => search.refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  if (!search.data) {
    return (
      <div className="results">
        <Skeleton active paragraph={{ rows: 4 }} />
      </div>
    );
  }

  return (
    <PropertySearchResults
      result={search.data}
      stale={search.isPlaceholderData || search.isFetching}
      onShowMore={canShowMore ? onShowMore : undefined}
    />
  );
}

export function PropertiesTablePage() {
  const [cursors, setCursors] = useBrowseCursors();
  const page = cursors.length - 1;
  const properties = usePropertiesPage(cursors[page]);

  const data = properties.data;
  const stale = properties.isPlaceholderData || properties.isFetching;
  // While showing the previous page's rows as a placeholder, its cursor would be wrong.
  const nextCursor = properties.isPlaceholderData ? null : (data?.next_after_uprn ?? null);

  function goNext() {
    if (nextCursor != null) setCursors((c) => [...c, nextCursor]);
  }

  function goPrev() {
    setCursors((c) => (c.length > 1 ? c.slice(0, -1) : c));
  }

  function goFirst() {
    setCursors([null]);
  }

  return (
    <div className="dashboard">
      <section className="search-hero" aria-labelledby="properties-title">
        <div className="eyebrow">Properties</div>
        <Title level={2} id="properties-title" className="search-hero__title">
          All properties
        </Title>
        <Text type="secondary" className="search-hero__sub">
          Every UPRN with its OS location, latest EPC address, sales and energy history,
          ordered by UPRN
        </Text>
      </section>

      {properties.isError && (
        <Alert
          type="error"
          showIcon
          style={{ marginBottom: 12 }}
          message="Couldn’t load properties."
          description={describe(properties.error)}
          action={
            <Button size="small" danger onClick={() => properties.refetch()}>
              Retry
            </Button>
          }
        />
      )}

      {properties.isLoading && !data ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : (
        data && (
          <>
            <PropertiesTable rows={data.items} stale={stale} />
            <CursorPagination
              page={page}
              pageSize={PROPERTIES_PAGE_SIZE}
              rowsOnPage={data.items.length}
              estimatedTotal={data.total}
              hasNext={nextCursor != null}
              onFirst={goFirst}
              onPrev={goPrev}
              onNext={goNext}
              busy={stale}
            />
          </>
        )
      )}
    </div>
  );
}
