// One property's history: every Land Registry sale and EPC certificate,
// newest first. Nothing is capped or truncated. Two layouts of the same data:
//
//   "table"    - desktop. A compact antd Table (date, kind, price / rating,
//                details, link / reference), shown inline under an expanded
//                property.
//   "timeline" - the property screen. One continuous line, spaced by the years
//                between events, so a home that changed hands often looks busy
//                and one that was held for decades looks quiet. Sale prices
//                are the largest text; certificates are quieter. Trust in a
//                sale's link to this UPRN is spelled out in words on fuzzy
//                matches (no tooltips: they never show on touch screens).

import { Alert, Button, Flex, Skeleton, Table, Tag, Tooltip, Typography } from "antd";
import type { ColumnsType } from "antd/es/table";
import type { CSSProperties } from "react";

import { addressCase } from "../addressCase";
import { BRAND } from "../AntdTheme";
import type { EpcEvent, HistoryEvent, SaleEvent } from "../api/properties";
import { errorAdvice } from "../errors";
import { usePropertyHistory } from "../hooks/usePropertyHistory";

const { Text } = Typography;

export const priceFmt = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  maximumFractionDigits: 0,
});

const dateFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

// Land Registry Price Paid codes.
const LR_PROPERTY_TYPE: Record<string, string> = {
  D: "Detached",
  S: "Semi-detached",
  T: "Terraced",
  F: "Flat / maisonette",
  O: "Other",
};
const LR_DURATION: Record<string, string> = { F: "Freehold", L: "Leasehold" };

// One colour per kind for the table's chips: neutral ink for sales (blue is reserved for brand and action), TPMguild's "verified"
// green for certificates.
const KIND_COLOR = { sale: BRAND.ink2, epc: BRAND.verified } as const;
const KIND_WASH = { sale: BRAND.paper3, epc: BRAND.verifiedWash } as const;

/** A TPMguild-style chip: pale wash of the kind's colour, coloured text, pill. */
function KindTag({ kind, label }: { kind: HistoryEvent["kind"]; label: string }) {
  return (
    <Tag
      bordered={false}
      className="kind-chip"
      style={{ background: KIND_WASH[kind], color: KIND_COLOR[kind] }}
    >
      {label}
    </Tag>
  );
}

export function formatDate(iso: string | null) {
  if (!iso) return "Undated";
  // Dates arrive as YYYY-MM-DD; parse as UTC so the day never shifts.
  return dateFmt.format(new Date(`${iso}T00:00:00Z`));
}

function join(parts: (string | null | undefined | false)[], sep = ", ") {
  return parts.filter(Boolean).join(sep);
}

function saleAddress(e: SaleEvent) {
  return join([addressCase(join([e.saon, join([e.paon, e.street], " ")])), e.postcode]);
}

function epcAddress(e: EpcEvent) {
  return join([addressCase(join([e.address1, e.address2, e.address3])), e.postcode]);
}

// "England and Wales: 1900-1929" -> "built 1900-1929"
function ageBand(band: string | null) {
  return band ? band.replace(/^England and Wales:\s*/i, "built ") : null;
}

function saleDetails(e: SaleEvent) {
  return join([
    e.property_type && (LR_PROPERTY_TYPE[e.property_type] ?? e.property_type),
    e.duration && (LR_DURATION[e.duration] ?? e.duration),
    e.old_new === "Y" && "New build",
    e.ppd_category === "B" && "Non-standard sale",
  ]);
}

function epcDetails(e: EpcEvent) {
  return join([
    e.total_floor_area != null && `${Math.round(e.total_floor_area)} m²`,
    join([e.property_type, e.built_form]),
    ageBand(e.construction_age_band),
    e.tenure,
    e.transaction_type,
  ]);
}

function eventKey(e: HistoryEvent) {
  return e.kind === "sale" ? `sale-${e.transaction_id}` : `epc-${e.certificate_number}`;
}

/** An EPC band in the official green-to-red colours (custom: antd has no such scale). */
export function Rating({ band, size }: { band: string | null; size?: "lg" }) {
  const cls = `epc-band${size ? ` epc-band--${size}` : ""}`;
  if (!band) return <span className={`${cls} epc-band--none`}>?</span>;
  const b = band.toUpperCase();
  return <span className={`${cls} epc-band--${b.toLowerCase()}`}>{b}</span>;
}

/** "D → B": the current band, then the band the home could reach. */
function RatingChange({ e }: { e: EpcEvent }) {
  return (
    <span className="rating-change">
      <Rating band={e.current_energy_rating} />
      <span className="rating-change__arrow" role="img" aria-label="could reach">
        →
      </span>
      <Rating band={e.potential_energy_rating} />
    </span>
  );
}

function ratingScores(e: EpcEvent) {
  return `${e.current_energy_efficiency ?? "?"} → ${e.potential_energy_efficiency ?? "?"}`;
}

// ---- Desktop: table ---------------------------------------------------------

const TABLE_COLUMNS: ColumnsType<HistoryEvent> = [
  {
    title: "Date",
    key: "date",
    width: 100,
    render: (_, e) => <span className="nowrap">{formatDate(e.date)}</span>,
  },
  {
    title: "Event",
    key: "kind",
    width: 68,
    render: (_, e) => <KindTag kind={e.kind} label={e.kind === "sale" ? "Sale" : "EPC"} />,
  },
  {
    title: "Price / rating",
    key: "headline",
    align: "right",
    width: 112,
    render: (_, e) =>
      e.kind === "sale" ? (
        <Text strong className="nowrap">
          {e.price != null ? priceFmt.format(e.price) : "-"}
        </Text>
      ) : (
        <Flex vertical align="flex-end">
          <RatingChange e={e} />
          <Text type="secondary" style={{ fontSize: 13 }}>
            {ratingScores(e)}
          </Text>
        </Flex>
      ),
  },
  {
    title: "Details",
    key: "details",
    render: (_, e) => (
      <>
        <div>{(e.kind === "sale" ? saleDetails(e) : epcDetails(e)) || "-"}</div>
        <Text type="secondary" style={{ fontSize: 13 }}>
          {e.kind === "sale" ? saleAddress(e) : epcAddress(e)}
        </Text>
      </>
    ),
  },
  {
    title: "Link / reference",
    key: "ref",
    width: 132,
    render: (_, e) => {
      if (e.kind === "epc") {
        return (
          <Tooltip title="Certificate number">
            <Text type="secondary" style={{ fontSize: 13, overflowWrap: "anywhere" }}>
              {e.certificate_number}
            </Text>
          </Tooltip>
        );
      }
      const fuzzy = e.match_type !== "EXACT";
      return (
        <Tooltip
          title={`Linked to this UPRN by ${e.match_type.toLowerCase()} match (score ${e.match_score.toFixed(2)})`}
        >
          <Tag color={fuzzy ? "warning" : undefined} bordered>
            {fuzzy ? `${e.match_type.toLowerCase()} ${e.match_score.toFixed(2)}` : "exact"}
          </Tag>
        </Tooltip>
      );
    },
  },
];

function HistoryTable({ events }: { events: HistoryEvent[] }) {
  return (
    <Table<HistoryEvent>
      size="small"
      bordered
      columns={TABLE_COLUMNS}
      dataSource={events}
      rowKey={eventKey}
      pagination={false}
      // Fixed layout at 100% width: Details takes what the fixed columns leave
      // and wraps, so the whole table fits without a horizontal scrollbar.
      tableLayout="fixed"
    />
  );
}

// ---- Property screen: timeline -------------------------------------------------------

/** "+£42,000 (+18%) since 2014", or null when either price is missing. */
function priceChange(e: SaleEvent, prev: SaleEvent | undefined) {
  if (!prev || e.price == null || prev.price == null || prev.price <= 0) return null;
  const diff = e.price - prev.price;
  const pct = Math.round((diff / prev.price) * 100);
  const sign = diff > 0 ? "+" : diff < 0 ? "−" : "±";
  const since = prev.date ? ` since ${prev.date.slice(0, 4)}` : "";
  return {
    type: diff > 0 ? ("success" as const) : diff < 0 ? ("danger" as const) : ("secondary" as const),
    text: `${sign}${priceFmt.format(Math.abs(diff))} (${sign}${Math.abs(pct)}%)${since}`,
  };
}

function SaleBody({ e, prev }: { e: SaleEvent; prev: SaleEvent | undefined }) {
  const details = saleDetails(e);
  const change = priceChange(e, prev);
  return (
    <>
      <p className="timeline__price">
        {e.price != null ? priceFmt.format(e.price) : "Price not recorded"}
      </p>
      {change && (
        <p className={`timeline__change timeline__change--${change.type}`}>{change.text}</p>
      )}
      {details && <p className="timeline__details">{details}</p>}
      {e.match_type !== "EXACT" && (
        // A non-exact link is a judgement call: show the address the sale was
        // recorded under, so it can be checked against this property.
        <Alert
          type="warning"
          showIcon
          style={{ marginTop: 8 }}
          message={
            <>
              Approximate match ({e.match_type.toLowerCase()}, score {e.match_score.toFixed(2)}).
              Recorded as: {saleAddress(e) || "no address"}
            </>
          }
        />
      )}
    </>
  );
}

function EpcBody({ e }: { e: EpcEvent }) {
  const details = epcDetails(e);
  return (
    <>
      <p className="timeline__rating">
        <RatingChange e={e} />
        <span className="timeline__scores">{ratingScores(e)}</span>
      </p>
      {details && <p className="timeline__details">{details}</p>}
      {e.certificate_number && (
        <p className="timeline__ref">
          Certificate <span className="mono">{e.certificate_number}</span>
        </p>
      )}
    </>
  );
}

/** Years from an event back to the next (older) one; 0 when either is undated. */
function yearsBetween(e: HistoryEvent, older: HistoryEvent | undefined) {
  if (!e.date || !older?.date) return 0;
  const ms = Date.parse(e.date) - Date.parse(older.date);
  return Math.max(0, ms / (365.25 * 24 * 60 * 60 * 1000));
}

/** Events newest first. Also drawn on the sign-in page, with example data. */
export function HistoryTimeline({ events }: { events: HistoryEvent[] }) {
  // Events are newest first, so each sale's previous sale is the next one down.
  const sales = events.filter((e): e is SaleEvent => e.kind === "sale");
  const previousSale = new Map(sales.map((s, i) => [s.transaction_id, sales[i + 1]]));

  return (
    <ol className="timeline">
      {events.map((e, i) => (
        <li
          key={eventKey(e)}
          className={`timeline__event timeline__event--${e.kind}`}
          // The space below an event grows with the years to the next one.
          style={{ "--years": yearsBetween(e, events[i + 1]).toFixed(2) } as CSSProperties}
        >
          <p className="timeline__when">
            {e.kind === "sale" ? "Sold" : "Energy certificate"}{" "}
            <time dateTime={e.date ?? undefined}>{formatDate(e.date)}</time>
          </p>
          {e.kind === "sale" ? (
            <SaleBody e={e} prev={previousSale.get(e.transaction_id)} />
          ) : (
            <EpcBody e={e} />
          )}
        </li>
      ))}
    </ol>
  );
}

// ---- Shared: loading, error, empty, summary ---------------------------------

function plural(n: number, one: string, many: string) {
  return `${n} ${n === 1 ? one : many}`;
}

export type HistoryVariant = "table" | "timeline";

export function PropertyHistory({ uprn, variant }: { uprn: number; variant: HistoryVariant }) {
  const history = usePropertyHistory(uprn);
  const cls = `history history--${variant}`;

  if (history.isPending) {
    return (
      <div className={cls} aria-busy="true">
        <Skeleton active title={false} paragraph={{ rows: variant === "timeline" ? 6 : 3 }} />
      </div>
    );
  }

  if (history.isError) {
    // A failed request says nothing about the house, so it is never shown as
    // "no data": that would claim a property was never sold when the gateway
    // simply didn't answer.
    return (
      <div className={cls}>
        <Alert
          type="error"
          showIcon
          message="Couldn’t load this home’s history."
          description={errorAdvice(history.error)}
          action={
            <Button size="small" onClick={() => history.refetch()}>
              Retry
            </Button>
          }
        />
      </div>
    );
  }

  const { events, sale_count, epc_count } = history.data;

  if (events.length === 0) {
    return (
      <div className={cls}>
        <Alert
          type="info"
          showIcon
          message="No sales or EPC data available for this property."
          description="It may not have been sold since Land Registry records began in 1995, or a sale may exist that hasn't been matched to this UPRN. No EPC certificate was found for it either."
        />
      </div>
    );
  }

  return (
    <div className={cls}>
      <Text type="secondary" className="history__summary">
        {sale_count > 0 ? plural(sale_count, "sale", "sales") : <Text strong>No recorded sales</Text>}
        {sale_count > 0 && epc_count > 0 ? " and " : ", "}
        {epc_count > 0 ? (
          plural(epc_count, "EPC certificate", "EPC certificates")
        ) : (
          <Text strong>No EPC data available</Text>
        )}
        {sale_count === 0 &&
          ". Possibly not sold since 1995, or a sale hasn't been matched to this UPRN."}
      </Text>
      {variant === "timeline" ? (
        <HistoryTimeline events={events} />
      ) : (
        <HistoryTable events={events} />
      )}
    </div>
  );
}
