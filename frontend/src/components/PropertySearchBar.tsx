// The property search box, in a search-engine style: a rounded pill with a
// soft shadow. It edits a local draft and only searches on submit (Enter or
// a Search button), like a web search engine: no request per keystroke. The
// clear (×) icon clears the box and the search.
//
// Two layouts:
//   landing - search icon on the left, the Search and I'm Feeling Lucky
//             buttons underneath, then the example chips (the home page).
//   compact - a search button inside the pill on the right (results page).

import { LoadingOutlined, SearchOutlined } from "@ant-design/icons";
import { Button, Flex, Input, Tag, Typography } from "antd";
import { useEffect, useState, type FormEvent } from "react";

export const EXAMPLES = [
  "SW1A 1BG",
  "SW1A 1",
  "1 marlborough rd SW1A 1BG",
  "baker street tipton",
  "100023336956",
];

interface PropertySearchBarProps {
  /** The submitted query; the box resets to it when it changes from outside. */
  value: string;
  /** `typed` is false for the example chips and for clearing the box. */
  onSearch: (q: string, typed: boolean) => void;
  busy?: boolean;
  layout?: "landing" | "compact";
  /** Landing only: go straight to the top match for the draft. */
  onLucky?: (q: string) => void;
  luckyBusy?: boolean;
}

export function PropertySearchBar({
  value,
  onSearch,
  busy,
  layout = "compact",
  onLucky,
  luckyBusy,
}: PropertySearchBarProps) {
  const [draft, setDraft] = useState(value);
  const landing = layout === "landing";

  useEffect(() => setDraft(value), [value]);

  function run(q: string, typed = false) {
    setDraft(q);
    onSearch(q.trim(), typed);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    run(draft, true);
  }

  return (
    <form
      className={`property-search property-search--${layout}`}
      role="search"
      onSubmit={submit}
    >
      {/* Sticky on phones (see styles.css). */}
      <div className="property-search__bar">
        <Input
          className="property-search__pill"
          aria-label="Search properties"
          placeholder="Search by address, postcode or UPRN"
          value={draft}
          maxLength={200}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="search"
          allowClear
          prefix={
            landing ? (
              busy ? (
                <LoadingOutlined className="property-search__icon" />
              ) : (
                <SearchOutlined className="property-search__icon" />
              )
            ) : undefined
          }
          suffix={
            landing ? undefined : (
              <Button
                type="text"
                htmlType="submit"
                shape="circle"
                aria-label="Search"
                className="property-search__submit-icon"
                icon={busy ? <LoadingOutlined /> : <SearchOutlined />}
              />
            )
          }
          onChange={(e) => {
            // The clear icon fires a click-type change with an empty value.
            if (e.type === "click" && e.target.value === "") run("");
            else setDraft(e.target.value);
          }}
        />
      </div>

      {landing && (
        <Flex justify="center" gap={12} className="property-search__actions">
          <Button htmlType="submit" className="property-search__button" loading={busy}>
            Search
          </Button>
          {onLucky && (
            <Button
              className="property-search__button"
              loading={luckyBusy}
              onClick={() => onLucky(draft.trim())}
            >
              I'm Feeling Lucky
            </Button>
          )}
        </Flex>
      )}

      {/* Tappable examples: on a phone, typing one is the slow part. Home page
          only: after a search they are just in the way of the results. */}
      {landing && (
        <Flex wrap gap={6} align="center" className="property-search__examples">
          <Typography.Text type="secondary">e.g.</Typography.Text>
          {EXAMPLES.map((ex) => (
            <Tag
              key={ex}
              className="property-search__example"
              role="button"
              tabIndex={0}
              onClick={() => run(ex)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  run(ex);
                }
              }}
            >
              {ex}
            </Tag>
          ))}
        </Flex>
      )}
    </form>
  );
}
