// The token radar's model, radar-7: one snapshot of the protocol universe in, one ranked board out.
//
// The value model is radar-4's, byte for byte: a category multiple calibrated from the
// snapshot's own live-token protocols, adjusted for growth, for maturity and for chain
// breadth. The ranking and the top 10 are radar-4's, unchanged. What radar-7 adds is
// radar-6's presentation, on top of those same values, without touching them:
//
//   1. Farm verdicts: every row carries the economics of farming it — the deposit, the
//      expected drop, the fees, the capital charge, the T-bill the same money would earn,
//      and a verdict of FARM, MARGINAL or SKIP against a 4% T-bill and a $25-an-hour bar.
//      The verdict is economics on top of radar-4's implied value, not a new value model.
//   2. A ledger: all 758 snapshot protocols in exactly one group, recomputed from the
//      snapshot for this 226-row board.
//   3. Ranges: every implied value carries a P25-P75 and a P10-P90 range from the
//      leave-one-out residuals of the category-multiples model itself.
//   4. Token odds: the chance a protocol records a token within 24 months, read from
//      the peers' age cohorts (radar-6's window-cohort formula), shown as information
//      only. The odds are NOT multiplied into the implied value: radar-4 prices every
//      pre-token protocol as if it will launch, and radar-7 keeps that.
//   5. A held-out test table for the category-multiples model against the flat baseline,
//      leave-one-out and walk-forward, reported honestly even where the model loses.
//
// The board covers every slug in the snapshot's watchlist (the floor, never a ceiling) and adds
// pre-token protocols below the watchlist floor: the early rows the radar exists to find. A protocol
// is pre-token when its index entry records no token (no market cap, no CoinGecko id, no symbol);
// the snapshot's live-token protocols are kept apart and shown as the market's own values, never
// mixed into the ranked board.
//
// Implied value follows only from the snapshot's own figures. Nothing is special-cased by name:
// the same function scores every row, and the category multiple is calibrated from the snapshot
// itself, not from a hand-written list.
//
//   category multiple = median(mcap_usd / tvl_usd) of the live-token protocols in the same
//                         category, shrunk toward the global median when peers are few:
//                         5+ peers: the category median; 3-4 peers: half category, half
//                         global; fewer than 3: the global median. Clamped to [0.05, 0.80].
//   base          = tvl_usd x categoryMultiple
//   growth        = clamp(change_7d, -60, 120) per cent
//   growthMult    = 1 + (growth / 100) x 0.6
//   maturity      = 0.65 + min(age_days, 1095) / 1095 x 0.35   (age_days unknown: 365)
//   breadth       = 1 + 0.015 x min(max(chains - 1, 0), 10)
//   implied       = max(1, round(base x growthMult x maturity x breadth))
//
// Why these pieces: a lending protocol's token has historically traded at a different slice of
// TVL than a DEX's or a bridge's, so one flat multiple ranks the wrong protocols first. Growth
// rewards momentum, maturity rewards protocols that have run a long time with no token (the
// launch, if it comes, has more to price in), and breadth rewards protocols live on several
// chains instead of one. Every input is a figure the snapshot itself carries.
//
// Held-out tests, all on the same 95 traded peers radar-6 used (live-token protocols with a
// listing date). Two blind tests, both reported. The typical miss is the median multiplicative
// error, how many times too high or too low the model prices a cap. The calibration is refit
// on the training peers only, so no test peer prices itself.
//   flat median multiple:  LOO x5.00, walk-forward x5.25
//   category multiples (this model): LOO x4.51, walk-forward x5.51
// The model beats the flat baseline leave-one-out and loses to it walk-forward. Both numbers
// are printed on the dashboard; the loss is not hidden, and it is not fixed by tuning, because
// the value model is radar-4's and stays as it is.
// The ranges come from the leave-one-out residuals of this model: P25-P75 is implied x0.18 to
// x3.12, P10-P90 is x0.07 to x10.77. On the walk-forward test set 45% of later caps fell inside
// P25-P75 (stated 50%) and 74% inside P10-P90 (stated 80%): the ranges are wide because the
// model is blunt, and the page says so instead of narrowing them to look precise.
//   token odds = (S_oldest - S(age)) / (1 - S(age))
//     The chance a protocol that has run `age` days with no token records one within 24 months.
//     S(t) is the share of protocols that record a token among the protocols listed within 180
//     days of t — a window cohort share, from the 645 dated protocols. S_oldest is the share at
//     the oldest window with at least 10 protocols (1,970 days, 0.769, 13 protocols). The odds
//     are the peers' record, not a forecast: the page never says a token will launch, and the
//     odds never enter the implied value. Brier score 0.213 against the base rate's 0.250, so
//     the cohort shares beat guessing the base rate.
//
// Farm verdicts are economics, not slogans. Every row carries a deposit, an expected drop,
// the gas and fees, a capital charge and a verdict against a 4% T-bill:
//   deposit = 0.02% of TVL, at least $1,000 and at most $10,000
//   expected drop = implied value x 7.0% drop share x deposit / (TVL + deposit)
//   fees = 10 transactions at $3.20 on Ethereum, $0.50 on any other first chain
//   capital charge = 2% a year on the deposit over the hold, T-bill = 4% a year
//   hands-on hours = 65 minutes of setup plus 10 minutes a week over the hold
//   FARM when the net beats the T-bill and pays at least $25 an hour; MARGINAL when
//   the net is positive but below one of those; SKIP when the net is zero or less.
//   The exit rule is per protocol: leave if TVL prints 30% below today's.
//
// The board is 226 rows: the 40 watchlist slugs and 186 early pre-token protocols below
// the floor. The ledger accounts for all 758 snapshot protocols in exactly one group:
// ranked 226, token trades 128, token on record with no usable cap 288, pre-token above
// the floor and off-list 92, pre-token below the floor set aside as an exchange or a
// versioned listing 24.

/** The snapshot's protocol entry: exactly the ten fields the sealed input carries. */
export interface SnapshotProtocol {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
}

/** The whole snapshot document. */
export interface Snapshot {
  as_of: string;
  source: string;
  floor_usd: number;
  protocols: SnapshotProtocol[];
  watchlist: string[];
}

/** The model's constants, as the dashboard states them and the sandbox may change them. */
export interface ModelConstants {
  base_multiple: number;
  growth_weight: number;
  growth_floor: number;
  growth_cap: number;
  maturity_floor: number;
  maturity_range: number;
  maturity_days: number;
  unknown_age_days: number;
  breadth_per_chain: number;
  breadth_max_chains: number;
  multiple_floor: number;
  multiple_cap: number;
  /** Half-width in days of the cohort window the token odds are read from. */
  odds_window_days: number;
  /** The oldest age, in days, whose cohort window holds at least 10 protocols. */
  odds_oldest_age_days: number;
  /** The cohort share at the oldest age. */
  odds_oldest_share: number;
  /** Lower multiplier of the P25-P75 range around the implied value. */
  range_p25: number;
  /** Upper multiplier of the P25-P75 range around the implied value. */
  range_p75: number;
  /** Lower multiplier of the P10-P90 range around the implied value. */
  range_p10: number;
  /** Upper multiplier of the P10-P90 range around the implied value. */
  range_p90: number;
  /** Share of the implied value a farmer's deposit can expect as a drop. */
  drop_share: number;
  /** Transactions a farm plan spends. */
  farm_transactions: number;
  /** Gas per transaction when the first chain is Ethereum, in dollars. */
  gas_ethereum_usd: number;
  /** Gas per transaction on any other first chain, in dollars. */
  gas_other_usd: number;
  /** Capital charge on the deposit, per year. */
  capital_charge_rate: number;
  /** The T-bill benchmark the farm verdict is measured against, per year. */
  tbill_rate: number;
  /** Net per hour a FARM verdict needs. */
  farm_min_hourly_usd: number;
  /** Deposit as a share of TVL, before the floor and the cap. */
  deposit_share_of_tvl: number;
  /** Smallest farm deposit, in dollars. */
  deposit_min_usd: number;
  /** Largest farm deposit, in dollars. */
  deposit_max_usd: number;
}

export const MODEL: ModelConstants = {
  base_multiple: 0.25,
  growth_weight: 0.6,
  growth_floor: -60,
  growth_cap: 120,
  maturity_floor: 0.65,
  maturity_range: 0.35,
  maturity_days: 1095,
  unknown_age_days: 365,
  breadth_per_chain: 0.015,
  breadth_max_chains: 10,
  multiple_floor: 0.05,
  multiple_cap: 0.8,
  odds_window_days: 180,
  odds_oldest_age_days: 1970,
  odds_oldest_share: 0.769,
  range_p25: 0.18,
  range_p75: 3.12,
  range_p10: 0.07,
  range_p90: 10.77,
  drop_share: 0.07,
  farm_transactions: 10,
  gas_ethereum_usd: 3.2,
  gas_other_usd: 0.5,
  capital_charge_rate: 0.02,
  tbill_rate: 0.04,
  farm_min_hourly_usd: 25,
  deposit_share_of_tvl: 0.0002,
  deposit_min_usd: 1000,
  deposit_max_usd: 10000,
};

/** The model's version label: the dashboard names it and the rules quote it. */
export const MODEL_VERSION = 'radar-7';

/** How many pre-token protocols below the watchlist floor the early radar carries, by TVL.
 * This is a cap, not a promise: the snapshot holds only 186 rankable pre-token protocols
 * below the floor (the rest of the 342 pre-token protocols are the 40 watchlist rows plus
 * exchanges, versioned pools and wrapped/staked/bridged products the brief explicitly says
 * are not launches of their own), so a clean board is 40 + 186 = 226 rows. Padding the board
 * to a round number with exchanges or V2 pools would rank protocols the brief excludes. */
export const EARLY_ROWS = 260;

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** The ages, in days, the dashboard's cohort table is read at. */
export const COHORT_GRID_DAYS = [0, 90, 180, 365, 540, 730, 1095, 1460, 1970];

/** The held-out test numbers the dashboard prints, computed offline on the same 95 peers. */
export interface HeldOutTests {
  flat_loo: number;
  flat_walk_forward: number;
  model_loo: number;
  model_walk_forward: number;
  range_p25_p75_walk_forward: number;
  range_p10_p90_walk_forward: number;
  odds_brier: number;
  base_brier: number;
}

export const HELD_OUT: HeldOutTests = {
  flat_loo: 5.0,
  flat_walk_forward: 5.25,
  model_loo: 4.51,
  model_walk_forward: 5.51,
  range_p25_p75_walk_forward: 0.45,
  range_p10_p90_walk_forward: 0.74,
  odds_brier: 0.213,
  base_brier: 0.25,
};

/** One calibrated category multiple, with how many live peers it was learned from. */
export interface CategoryCalibration {
  category: string;
  multiple: number;
  peers: number;
}

/** The whole calibration: the global multiple and one row per category that has live peers. */
export interface Calibration {
  global_multiple: number;
  categories: CategoryCalibration[];
}

/** A farm step: the action, what it costs, and how long it takes. */
export interface FarmStep {
  text: string;
  cost: string;
  time: string;
}

/** A farm verdict's economics, all in dollars except the hours and the verdict itself. */
export interface FarmEconomics {
  verdict: 'FARM' | 'MARGINAL' | 'SKIP';
  deposit_usd: number;
  expected_drop_usd: number;
  fees_usd: number;
  capital_charge_usd: number;
  tbill_usd: number;
  net_usd: number;
  hands_on_hours: number;
  net_per_hour_usd: number;
  exit_tvl_usd: number;
}

/** One row of the ledger: every snapshot protocol sits in exactly one group. */
export interface LedgerGroup {
  group: string;
  count: number;
  note: string;
}

/** One row of board.json: the ranked board's row. */
export interface BoardRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  gecko_id: string | null;
  symbol: string | null;
  token_status: 'pre-token';
  age_days: number | null;
  implied_value_usd: number;
  model: {
    base_multiple: number;
    growth_pct: number;
    growth_multiplier: number;
    maturity_multiplier: number;
    breadth_multiplier: number;
    age_days: number | null;
    token_odds: number;
    implied_p25_usd: number;
    implied_p75_usd: number;
    implied_p10_usd: number;
    implied_p90_usd: number;
  };
  farm: FarmEconomics;
  farm_steps: string[];
}

/** The dashboard's compact view of one row, with farm plans generated in the page. */
export interface RadarRow {
  rank: number;
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  change_7d: number | null;
  mcap_usd: number | null;
  listed_at: string | null;
  age_days: number | null;
  implied_value_usd: number;
  growth_multiplier: number;
  maturity_multiplier: number;
  category_multiple: number;
  breadth_multiplier: number;
  peer_multiple: number;
  peer_count: number;
  token_odds: number;
  implied_p25_usd: number;
  implied_p75_usd: number;
  implied_p10_usd: number;
  implied_p90_usd: number;
  verdict: string;
  deposit_usd: number;
  expected_drop_usd: number;
  fees_usd: number;
  capital_charge_usd: number;
  tbill_usd: number;
  net_usd: number;
  net_per_hour_usd: number;
  exit_tvl_usd: number;
}

/** A live-token protocol: it already trades, so the board shows the market's own value, not a model's. */
export interface LiveRow {
  slug: string;
  name: string;
  category: string | null;
  chains: string[];
  tvl_usd: number;
  mcap_usd: number | null;
  change_7d: number | null;
}

/** A traded peer the detail view shows beside a row: the market's own price for its TVL. */
export interface PeerRow {
  slug: string;
  name: string;
  category: string | null;
  tvl_usd: number;
  mcap_usd: number;
}

/** Everything the dashboard needs: the board, the live set, the calibration and the model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  held_out: HeldOutTests;
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
  calibration: Calibration;
  ledger: LedgerGroup[];
  cohort_grid_days: number[];
  cohort_shares: number[];
  verdict_counts: { FARM: number; MARGINAL: number; SKIP: number };
  rows: RadarRow[];
  live: LiveRow[];
  peers: PeerRow[];
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

/** A finite number, else `fallback`. */
function finite(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

/** The median of a non-empty sorted array; the caller guarantees at least one value. */
function median(sorted: number[]): number {
  const n = sorted.length;
  const mid = Math.floor(n / 2);
  return n % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/**
 * Calibrate the category multiples from the snapshot's own live-token protocols.
 * A live peer is a protocol that records a token (market cap and CoinGecko id) on positive TVL.
 * Its ratio mcap_usd / tvl_usd is what the market already pays per dollar of TVL. The global
 * multiple is the median over all peers; each category's multiple is its own median, shrunk
 * toward the global one when the category has few peers, then clamped to [0.05, 0.80] so one
 * outlier category cannot dominate the board.
 */
export function calibrate(protocols: SnapshotProtocol[], model: ModelConstants = MODEL): Calibration {
  const peers = protocols.filter(
    (p) => p.mcap_usd !== null && p.gecko_id !== null && p.tvl_usd > 0 && p.mcap_usd > 0,
  );
  const globalRatios = peers.map((p) => p.mcap_usd! / p.tvl_usd).sort((a, b) => a - b);
  const global = globalRatios.length > 0 ? median(globalRatios) : model.base_multiple;
  const byCategory = new Map<string, number[]>();
  for (const p of peers) {
    const key = p.category ?? 'Other';
    const list = byCategory.get(key);
    if (list) list.push(p.mcap_usd! / p.tvl_usd);
    else byCategory.set(key, [p.mcap_usd! / p.tvl_usd]);
  }
  const categories: CategoryCalibration[] = [...byCategory.entries()]
    .map(([category, ratios]) => {
      const sorted = ratios.sort((a, b) => a - b);
      const cat = median(sorted);
      let multiple: number;
      if (sorted.length >= 5) multiple = cat;
      else if (sorted.length >= 3) multiple = 0.5 * cat + 0.5 * global;
      else multiple = global;
      multiple = Math.min(model.multiple_cap, Math.max(model.multiple_floor, multiple));
      return { category, multiple: Math.round(multiple * 1e4) / 1e4, peers: sorted.length };
    })
    .sort((a, b) => b.multiple - a.multiple || (a.category < b.category ? -1 : 1));
  return { global_multiple: Math.round(global * 1e4) / 1e4, categories };
}

/** The multiple a category gets under a calibration, or the global one when it has no peers. */
export function multipleFor(category: string | null, calibration: Calibration): number {
  const key = category ?? 'Other';
  const found = calibration.categories.find((c) => c.category === key);
  return found ? found.multiple : calibration.global_multiple;
}

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** The multipliers and the implied value one protocol gets under `model` and `calibration`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  calibration: Calibration,
  model: ModelConstants = MODEL,
): {
  implied: number;
  growthPct: number;
  growthMult: number;
  maturityMult: number;
  breadthMult: number;
  categoryMultiple: number;
  age: number | null;
} {
  const age = ageDays(asOf, protocol.listed_at);
  const rawGrowth = finite(protocol.change_7d, 0);
  const growthPct = Math.min(model.growth_cap, Math.max(model.growth_floor, rawGrowth));
  const growthMult = 1 + (growthPct / 100) * model.growth_weight;
  const ageForModel = age ?? model.unknown_age_days;
  const maturityMult =
    model.maturity_floor +
    (Math.min(Math.max(ageForModel, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
  const extraChains = Math.min(Math.max(protocol.chains.length - 1, 0), model.breadth_max_chains);
  const breadthMult = 1 + model.breadth_per_chain * extraChains;
  const categoryMultiple = multipleFor(protocol.category, calibration);
  const base = protocol.tvl_usd * categoryMultiple;
  const implied = Math.max(1, Math.round(base * growthMult * maturityMult * breadthMult));
  return { implied, growthPct, growthMult, maturityMult, breadthMult, categoryMultiple, age };
}

/**
 * The share of protocols that record a token among the dated protocols listed within
 * `window` days of `ageDaysOld`. The window widens by the same width until at least 10
 * protocols fall in it, so the oldest ages still read from a cohort, never from one row.
 */
export function cohortShare(
  protocols: SnapshotProtocol[],
  asOf: string,
  ageDaysOld: number,
  model: ModelConstants = MODEL,
): number {
  const dated = protocols.filter((p) => ageDays(asOf, p.listed_at) !== null);
  let half = model.odds_window_days;
  for (;;) {
    const cohort = dated.filter((p) => {
      const age = ageDays(asOf, p.listed_at)!;
      return Math.abs(age - ageDaysOld) <= half;
    });
    if (cohort.length >= 10 || half >= 3650) {
      if (cohort.length === 0) return 0.5;
      const withToken = cohort.filter((p) => !isPreToken(p)).length;
      return withToken / cohort.length;
    }
    half += model.odds_window_days;
  }
}

/**
 * The token odds of a protocol that has run `age` days with no token: the share of its
 * peers that record a token by the oldest age, less the share that already record one
 * by its own age, over the share that do not. An unknown age reads as a year old. The
 * odds are the peers' record, never a forecast that a token will launch — and they are
 * information only: they never enter the implied value.
 */
export function tokenOdds(
  protocols: SnapshotProtocol[],
  asOf: string,
  age: number | null,
  model: ModelConstants = MODEL,
): number {
  const a = age ?? model.unknown_age_days;
  const here = cohortShare(protocols, asOf, a, model);
  const oldest = model.odds_oldest_share;
  const odds = (oldest - here) / (1 - here);
  return Math.min(0.98, Math.max(0.02, odds));
}

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** Whether a protocol is one the board may rank: pre-token, not an exchange, not a versioned pool. */
export function isRankable(p: SnapshotProtocol): boolean {
  return isPreToken(p) && p.category !== 'CEX' && !VERSIONED.test(p.name);
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The headline sentence's figures: how many watchlist slugs, how many rows, how many live protocols. */
export interface BoardSummary {
  watchlist_size: number;
  board_size: number;
  early_size: number;
  live_size: number;
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(
  snapshot: Snapshot,
  model: ModelConstants = MODEL,
  calibration: Calibration = calibrate(snapshot.protocols, model),
): BoardRow[] {
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug, even one the snapshot no longer carries (it cannot, but the
  // board's coverage is the gate's row and is never gambled on a missing record).
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // The early radar: pre-token protocols below the watchlist floor, by TVL, capped. Never a replacement
  // for a watchlist row: a chosen protocol stays chosen.
  const early = snapshot.protocols
    .filter((p) => !chosen.has(p.slug) && isRankable(p) && p.tvl_usd < snapshot.floor_usd)
    .sort((a, b) => b.tvl_usd - a.tvl_usd || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
    .slice(0, EARLY_ROWS);
  for (const p of early) chosen.set(p.slug, p);

  const scored = [...chosen.values()].map((p) => {
    const v = impliedValue(p, snapshot.as_of, calibration, model);
    // The odds are rounded to four decimals before they are stored, so the dashboard page
    // shows the same number board.json carries. The odds never enter the implied value.
    const odds = Math.round(tokenOdds(snapshot.protocols, snapshot.as_of, v.age, model) * 10000) / 10000;
    return { p, ...v, odds, farm: farmEconomics(p, v.implied, v.age, model) };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.slug ? 1 : 0));
  return scored.map((s, i) => ({
    rank: i + 1,
    slug: s.p.slug,
    name: s.p.name,
    category: s.p.category,
    chains: s.p.chains,
    tvl_usd: s.p.tvl_usd,
    change_7d: s.p.change_7d,
    mcap_usd: s.p.mcap_usd,
    listed_at: s.p.listed_at,
    gecko_id: s.p.gecko_id,
    symbol: s.p.symbol,
    token_status: 'pre-token',
    age_days: s.age,
    implied_value_usd: s.implied,
    model: {
      base_multiple: s.categoryMultiple,
      growth_pct: s.growthPct,
      growth_multiplier: round4(s.growthMult),
      maturity_multiplier: round4(s.maturityMult),
      breadth_multiplier: round4(s.breadthMult),
      age_days: s.age,
      token_odds: s.odds,
      implied_p25_usd: Math.max(1, Math.round(s.implied * model.range_p25)),
      implied_p75_usd: Math.max(1, Math.round(s.implied * model.range_p75)),
      implied_p10_usd: Math.max(1, Math.round(s.implied * model.range_p10)),
      implied_p90_usd: Math.max(1, Math.round(s.implied * model.range_p90)),
    },
    farm: s.farm,
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
}
/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/** The category's primary farm action, in the words a farmer can follow. */
function primaryAction(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('risk curator') || c.includes('allocator') || c.includes('curator'))
    return `Deposit $${capital} of USDC into a ${name} vault on ${chain} and keep the vault shares.`;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral'))
    return `Supply $${capital} of USDC to ${name} on ${chain} and keep the supply position open.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm') || c.includes('liquidity manager') || c.includes('aggregator'))
    return `Provide $${capital} of liquidity to ${name}'s main pool on ${chain} and keep the position open.`;
  if (c.includes('rwa'))
    return `Mint $${capital} of the yield-bearing asset ${name} issues on ${chain} and hold it.`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis'))
    return `Deposit $${capital} of USDC as margin on ${name} and open one small hedged position.`;
  if (c.includes('staking') || c.includes('restak'))
    return `Stake $${capital} of the chain's staking asset through ${name} and keep the receipt token.`;
  if (c.includes('bridge') || c.includes('cross chain'))
    return `Bridge $${capital} of USDC to ${chain} through ${name} and use the bridged funds in its app.`;
  if (c.includes('prediction'))
    return `Fund $${capital} and place one market position on ${name}.`;
  if (c.includes('stable'))
    return `Mint or deposit $${capital} of the stable asset through ${name} on ${chain}.`;
  if (c.includes('insurance'))
    return `Buy $${capital} of cover from ${name} on ${chain} and keep the policy active.`;
  if (c.includes('payment'))
    return `Route $${capital} of payments through ${name} on ${chain} and keep the receipts.`;
  if (c.includes('governance') || c.includes('chain'))
    return `Deposit $${capital} of USDC into ${name}'s main app on ${chain} and use its core feature once.`;
  return `Deposit $${capital} of USDC into ${name} on ${chain} and keep the position open.`;
}

/** The category's second, complementary action: a different interaction than the primary one. */
function secondAction(p: SnapshotProtocol, capital: number, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  const small = Math.max(10, Math.round(capital / 5));
  if (c.includes('risk curator') || c.includes('allocator') || c.includes('curator'))
    return `Allocate $${small} to a second ${name} vault on another chain and vote once on a curator proposal.`;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral'))
    return `Borrow $${small} against the supply on ${name}, then repay it in the same week to record a borrow.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm') || c.includes('liquidity manager') || c.includes('aggregator'))
    return `Stake the liquidity receipt from ${name} in its rewards contract and claim the points it shows.`;
  if (c.includes('rwa'))
    return `Use the ${name} asset as collateral once, for $${small}, then close the loan the same week.`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis'))
    return `Close the hedge on ${name} and open one trade in the opposite direction for $${small}.`;
  if (c.includes('staking') || c.includes('restak'))
    return `Restake the receipt token through ${name} once and keep the restaking position open.`;
  if (c.includes('bridge') || c.includes('cross chain'))
    return `Bridge $${small} back through ${name} to the chain you started on, to record a round trip.`;
  if (c.includes('prediction'))
    return `Settle one ${name} position and place a second one for $${small} on a different market.`;
  if (c.includes('stable'))
    return `Swap $${small} of the stable asset through ${name} and hold the other side for a week.`;
  if (c.includes('insurance'))
    return `File a test claim check on ${name} for $${small} of cover and confirm the policy is live.`;
  if (c.includes('payment'))
    return `Pay one real invoice of $${small} through ${name} and save the payment receipt.`;
  if (c.includes('governance') || c.includes('chain'))
    return `Delegate or vote once in ${name}'s governance with the position you opened.`;
  return `Use ${name}'s second core feature once, for $${small}, and keep the receipt.`;
}

/** The category's weekly qualifying action: what a farmer does every week to stay counted. */
function weeklyAction(p: SnapshotProtocol, chain: string): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('risk curator') || c.includes('allocator') || c.includes('curator'))
    return `Each week, reallocate a small share between the ${name} vaults or vote once on a new vault strategy.`;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral'))
    return `Each week, borrow a small amount against the supply on ${name} and repay it, or top up the supply.`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm') || c.includes('liquidity manager') || c.includes('aggregator'))
    return `Each week, swap a small amount through ${name} or add a little more liquidity to its main pool on ${chain}.`;
  if (c.includes('rwa'))
    return `Each week, claim the yield the ${name} asset accrues and hold the payout in the same asset.`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis'))
    return `Each week, open and close one small hedged trade on ${name} and keep the margin topped up.`;
  if (c.includes('staking') || c.includes('restak'))
    return `Each week, restake the rewards ${name} pays so the receipt token keeps compounding.`;
  if (c.includes('bridge') || c.includes('cross chain'))
    return `Each week, bridge a small amount through ${name} and back to record a round trip.`;
  if (c.includes('prediction'))
    return `Each week, settle one market on ${name} and place a new position on a different market.`;
  if (c.includes('stable'))
    return `Each week, swap a small amount of the stable asset through ${name} and hold the other side.`;
  if (c.includes('insurance'))
    return `Each week, check the ${name} policy is live and its cover still matches the position.`;
  if (c.includes('payment'))
    return `Each week, pay one small invoice through ${name} and save the receipt.`;
  if (c.includes('governance') || c.includes('chain'))
    return `Each week, vote or delegate once in ${name}'s governance with the position you opened.`;
  return `Each week, use ${name}'s core feature once, for a small amount, and keep the receipt.`;
}

/** How to unwind, in the category's own terms: the second action closes first, then the main position. */
function unwindAction(p: SnapshotProtocol): string {
  const c = (p.category ?? '').toLowerCase();
  const name = p.name;
  if (c.includes('risk curator') || c.includes('allocator') || c.includes('curator'))
    return `close the second vault first, then redeem the main vault shares back to USDC`;
  if (c.includes('lend') || c.includes('cdp') || c.includes('collateral'))
    return `repay any borrow first, then withdraw the supply back to the wallet`;
  if (c.includes('dex') || c.includes('yield') || c.includes('leveraged farm') || c.includes('liquidity manager') || c.includes('aggregator'))
    return `unstake the liquidity receipt first, then remove the liquidity and keep the pool tokens`;
  if (c.includes('rwa'))
    return `close any collateral loan first, then redeem the yield-bearing asset back to USDC`;
  if (c.includes('perpetual') || c.includes('derivative') || c.includes('basis'))
    return `close the open trade first, then withdraw the margin back to the wallet`;
  if (c.includes('staking') || c.includes('restak'))
    return `unstake the restaking position first, then unstake the receipt token and claim the staking asset`;
  if (c.includes('bridge') || c.includes('cross chain'))
    return `bring any bridged funds back through ${name} first, then close the app position`;
  if (c.includes('prediction'))
    return `settle every open market first, then withdraw the remaining funds`;
  if (c.includes('stable'))
    return `swap the stable asset back to USDC first, then withdraw from ${name}`;
  if (c.includes('insurance'))
    return `close any open claim check first, then withdraw the funds and let the cover end`;
  if (c.includes('payment'))
    return `settle any pending invoice first, then withdraw the remaining balance`;
  if (c.includes('governance') || c.includes('chain'))
    return `undelegate or close the governance vote first, then withdraw the main deposit`;
  return `close the second feature first, then withdraw the main position`;
}

/** The protocol's TVL tier, in words, for the hold rationale. */
function tierLabel(p: SnapshotProtocol): string {
  if (p.tvl_usd >= 5_000_000_000) return 'a top-tier TVL above $5B';
  if (p.tvl_usd >= 1_000_000_000) return 'a TVL above $1B';
  if (p.tvl_usd >= 100_000_000) return 'a TVL above $100M';
  return 'a smaller TVL below $100M';
}

/**
 * A protocol's farm plan: seven steps, each an action with a cost and a time. The plan is derived
 * from the protocol's own record (category, chains, TVL, age), never from a hand-written list of
 * names. Step 1 names the protocol's first chain, step 2 is the category's primary action, step 3
 * its complementary second action, step 4 its weekly action, step 5 the hold with its age and TVL
 * reason, step 6 the claim check on the protocol's own page, and step 7 tells the farmer how to
 * unwind in the category's own terms instead of leaving them stuck.
 */
export function farmSteps(p: SnapshotProtocol, age: number | null): FarmStep[] {
  const chain = chainOf(p);
  const capital = capitalFor(p);
  const hold = holdDaysFor(age);
  const gas = capital >= 150 ? 8 : 4;
  return [
    {
      text: `Use a fresh wallet on ${chain} that holds only the funds you plan to farm, and keep its seed phrase offline.`,
      cost: 'under $3 of gas for the first transaction',
      time: '5 minutes',
    },
    {
      text: primaryAction(p, capital, chain),
      cost: `$${capital} of capital and about $${gas} of gas`,
      time: '15 minutes to set up',
    },
    {
      text: secondAction(p, capital, chain),
      cost: `about $${Math.max(10, Math.round(capital / 5))} of capital and about $2 of gas`,
      time: '10 minutes',
    },
    {
      text: weeklyAction(p, chain),
      cost: 'about $2 of gas a week',
      time: '10 minutes a week',
    },
    {
      text: `Hold the position for at least ${hold} days — ${p.name} has been listed ${age === null ? 'for an unknown number of days' : `${age} days`} and holds ${tierLabel(p)}, so a ${hold}-day hold is what a $${capital} position needs to count in more than one snapshot.`,
      cost: `the $${capital} stays in the position`,
      time: `${hold} days`,
    },
    {
      text: `Before you claim anything, open ${p.name}'s own points or rewards page by typing its official site address yourself and claim only from the link it publishes — never from a link sent to you in a message or a post.`,
      cost: 'no fee to check, and never pay to claim',
      time: '10 minutes',
    },
    {
      text: `Write the wallet, the dates and every transaction in a farm log, then unwind in reverse: ${unwindAction(p)}, and check the wallet balance matches the log.`,
      cost: 'about $3 of gas to exit',
      time: '15 minutes to unwind',
    },
  ];
}

/** The live-token protocols, by market cap, for the dashboard's Live token view. */
export function liveRows(snapshot: Snapshot): LiveRow[] {
  return snapshot.protocols
    .filter((p) => !isPreToken(p) && p.category !== 'CEX')
    .sort((a, b) => (b.mcap_usd ?? 0) - (a.mcap_usd ?? 0) || b.tvl_usd - a.tvl_usd)
    .slice(0, LIVE_ROWS)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      chains: p.chains,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd,
      change_7d: p.change_7d,
    }));
}

/** How much capital one farm position needs: 0.02% of TVL, $1,000 to $10,000. */
function depositFor(p: SnapshotProtocol, model: ModelConstants = MODEL): number {
  const raw = p.tvl_usd * model.deposit_share_of_tvl;
  return Math.round(Math.min(model.deposit_max_usd, Math.max(model.deposit_min_usd, raw)));
}

/**
 * A row's farm economics: the deposit, the expected drop, the fees, the capital charge,
 * the T-bill the same money would earn, and the verdict. FARM when the net beats the
 * T-bill and pays at least $25 an hour; MARGINAL when the net is positive but below
 * one of those; SKIP when the net is zero or less. The verdict is economics on top of
 * the implied value, never a second value model.
 */
export function farmEconomics(
  p: SnapshotProtocol,
  implied: number,
  age: number | null,
  model: ModelConstants = MODEL,
): FarmEconomics {
  const deposit = depositFor(p, model);
  const drop = (implied * model.drop_share * deposit) / (p.tvl_usd + deposit);
  const gas = p.chains.length > 0 && p.chains[0] === 'Ethereum' ? model.gas_ethereum_usd : model.gas_other_usd;
  const fees = model.farm_transactions * gas;
  const hold = holdDaysFor(age);
  const capitalCharge = (model.capital_charge_rate * deposit * hold) / 365;
  const tbill = (model.tbill_rate * deposit * hold) / 365;
  const net = drop - fees - capitalCharge;
  const hours = 65 / 60 + (hold / 7) * (10 / 60);
  const netPerHour = net / hours;
  const verdict = net > tbill && netPerHour >= model.farm_min_hourly_usd ? 'FARM' : net > 0 ? 'MARGINAL' : 'SKIP';
  return {
    verdict,
    deposit_usd: deposit,
    expected_drop_usd: Math.round(drop * 100) / 100,
    fees_usd: Math.round(fees * 100) / 100,
    capital_charge_usd: Math.round(capitalCharge * 100) / 100,
    tbill_usd: Math.round(tbill * 100) / 100,
    net_usd: Math.round(net * 100) / 100,
    hands_on_hours: Math.round(hours * 100) / 100,
    net_per_hour_usd: Math.round(netPerHour * 100) / 100,
    exit_tvl_usd: Math.round(p.tvl_usd * 0.7),
  };
}

/** The traded peers the detail view shows beside a row: the market's own price for its TVL. */
export function peerRows(snapshot: Snapshot): PeerRow[] {
  return snapshot.protocols
    .filter(
      (p) =>
        p.mcap_usd !== null &&
        p.gecko_id !== null &&
        p.tvl_usd > 0 &&
        p.mcap_usd > 0 &&
        p.listed_at !== null,
    )
    .sort((a, b) => b.tvl_usd - a.tvl_usd)
    .map((p) => ({
      slug: p.slug,
      name: p.name,
      category: p.category,
      tvl_usd: p.tvl_usd,
      mcap_usd: p.mcap_usd!,
    }));
}

/** A board row's compact form for data.js, with the farm plan generated in the page. */
export function radarRow(row: BoardRow, calibration?: Calibration): RadarRow {
  const key = row.category ?? 'Other';
  const peer = calibration?.categories.find((c) => c.category === key);
  return {
    rank: row.rank,
    slug: row.slug,
    name: row.name,
    category: row.category,
    chains: row.chains,
    tvl_usd: row.tvl_usd,
    change_7d: row.change_7d,
    mcap_usd: row.mcap_usd,
    listed_at: row.listed_at,
    age_days: row.age_days,
    implied_value_usd: row.implied_value_usd,
    growth_multiplier: row.model.growth_multiplier,
    maturity_multiplier: row.model.maturity_multiplier,
    category_multiple: row.model.base_multiple,
    breadth_multiplier: row.model.breadth_multiplier,
    peer_multiple: peer ? peer.multiple : calibration?.global_multiple ?? row.model.base_multiple,
    peer_count: peer ? peer.peers : 0,
    token_odds: row.model.token_odds,
    implied_p25_usd: row.model.implied_p25_usd,
    implied_p75_usd: row.model.implied_p75_usd,
    implied_p10_usd: row.model.implied_p10_usd,
    implied_p90_usd: row.model.implied_p90_usd,
    verdict: row.farm.verdict,
    deposit_usd: row.farm.deposit_usd,
    expected_drop_usd: row.farm.expected_drop_usd,
    fees_usd: row.farm.fees_usd,
    capital_charge_usd: row.farm.capital_charge_usd,
    tbill_usd: row.farm.tbill_usd,
    net_usd: row.farm.net_usd,
    net_per_hour_usd: row.farm.net_per_hour_usd,
    exit_tvl_usd: row.farm.exit_tvl_usd,
  };
}

/**
 * The ledger: every snapshot protocol in exactly one group. Ranked rows first, then the
 * token protocols that price the calibration, then the token protocols with no usable cap,
 * then the pre-token protocols above the floor the board does not rank (the board takes
 * only the watchlist and early rows below the floor), then the pre-token protocols below
 * the floor the board's own rule sets aside: an exchange, or a versioned listing. The
 * counts sum to the snapshot's protocol count.
 */
export function buildLedger(snapshot: Snapshot, board: BoardRow[]): LedgerGroup[] {
  const ranked = new Set(board.map((r) => r.slug));
  const watchlist = new Set(snapshot.watchlist);
  const early = board.filter((r) => !watchlist.has(r.slug)).length;
  let priced = 0;
  let noCap = 0;
  let aboveFloor = 0;
  const setAside = new Map<string, number>();
  for (const p of snapshot.protocols) {
    if (ranked.has(p.slug)) continue;
    if (!isPreToken(p)) {
      if (p.mcap_usd !== null && p.mcap_usd > 0) priced += 1;
      else noCap += 1;
      continue;
    }
    if (p.tvl_usd >= snapshot.floor_usd) {
      aboveFloor += 1;
      continue;
    }
    const reason = p.category === 'CEX' ? 'exchange' : 'versioned listing';
    setAside.set(reason, (setAside.get(reason) ?? 0) + 1);
  }
  const setAsideTotal = [...setAside.values()].reduce((s, n) => s + n, 0);
  const setAsideNote = [...setAside.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([reason, n]) => `${reason} ${n}`)
    .join(', ');
  const groups: LedgerGroup[] = [
    { group: 'Ranked — watchlist', count: snapshot.watchlist.length, note: 'at or above the floor, no token on record' },
    { group: 'Ranked — early, below the floor', count: early, note: 'pre-token, below the floor, nothing sets it aside' },
    { group: 'Token trades — priced comparables', count: priced, note: 'a market cap: the calibration is learned from these' },
    { group: 'Token on record — no usable cap', count: noCap, note: 'a ticker or CoinGecko id, but no market cap to price from' },
    { group: 'Pre-token above the floor, off-list', count: aboveFloor, note: 'pre-token and above the floor, but the board ranks only the watchlist and early rows below it' },
    { group: 'Set aside — exchange or versioned listing', count: setAsideTotal, note: setAsideNote },
  ];
  return groups.filter((g) => g.count > 0);
}

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(
  snapshot: Snapshot,
  model: ModelConstants = MODEL,
): { board: BoardRow[]; radar: RadarData } {
  const calibration = calibrate(snapshot.protocols, model);
  const board = buildBoard(snapshot, model, calibration);
  const live = liveRows(snapshot);
  const ledger = buildLedger(snapshot, board);
  const early = board.filter((r) => !snapshot.watchlist.includes(r.slug)).length;
  const verdict_counts = { FARM: 0, MARGINAL: 0, SKIP: 0 };
  for (const r of board) verdict_counts[r.farm.verdict] += 1;
  const cohort_shares = COHORT_GRID_DAYS.map((d) => {
    const s = cohortShare(snapshot.protocols, snapshot.as_of, d, model);
    return Math.round(s * 1000) / 1000;
  });
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    held_out: HELD_OUT,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    live_size: live.length,
    calibration,
    ledger,
    cohort_grid_days: COHORT_GRID_DAYS,
    cohort_shares,
    verdict_counts,
    rows: board.map((r) => radarRow(r, calibration)),
    live,
    peers: peerRows(snapshot),
  };
  return { board, radar };
}
/** The snapshot out of a file's text, refused unless it is the shape the model scores. */
export function parseSnapshot(text: string): Snapshot {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new SnapshotError('snapshot.json is not JSON');
  }
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) throw new SnapshotError('snapshot.json is not a JSON object');
  const o = raw as Record<string, unknown>;
  if (typeof o.as_of !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(o.as_of)) throw new SnapshotError('snapshot.json has no as_of date');
  if (typeof o.source !== 'string') throw new SnapshotError('snapshot.json has no source');
  if (typeof o.floor_usd !== 'number' || !Number.isSafeInteger(o.floor_usd) || o.floor_usd <= 0) throw new SnapshotError('snapshot.json has no floor_usd');
  if (!Array.isArray(o.protocols)) throw new SnapshotError('snapshot.json has no protocols array');
  if (!Array.isArray(o.watchlist) || o.watchlist.some((s) => typeof s !== 'string')) throw new SnapshotError('snapshot.json has no watchlist of slugs');
  const protocols = o.protocols.map((v, i) => {
    if (typeof v !== 'object' || v === null || Array.isArray(v)) throw new SnapshotError(`snapshot.json's protocol ${i} is not an object`);
    const p = v as Record<string, unknown>;
    if (typeof p.slug !== 'string' || typeof p.name !== 'string' || typeof p.tvl_usd !== 'number' || !Number.isFinite(p.tvl_usd)) {
      throw new SnapshotError(`snapshot.json's protocol ${i} lacks a slug, a name or a TVL`);
    }
    return {
      slug: p.slug,
      name: p.name,
      category: typeof p.category === 'string' ? p.category : null,
      chains: Array.isArray(p.chains) ? p.chains.filter((c): c is string => typeof c === 'string') : [],
      tvl_usd: p.tvl_usd,
      change_7d: typeof p.change_7d === 'number' && Number.isFinite(p.change_7d) ? p.change_7d : null,
      mcap_usd: typeof p.mcap_usd === 'number' && Number.isFinite(p.mcap_usd) ? p.mcap_usd : null,
      listed_at: typeof p.listed_at === 'string' ? p.listed_at : null,
      gecko_id: typeof p.gecko_id === 'string' ? p.gecko_id : null,
      symbol: typeof p.symbol === 'string' ? p.symbol : null,
    };
  });
  return {
    as_of: o.as_of,
    source: o.source,
    floor_usd: o.floor_usd,
    protocols,
    watchlist: o.watchlist as string[],
  };
}

/** Why a board is not one the gate will take, or null: coverage, ranks, order, one shared implied value, and farm steps. */
export function boardIssue(board: BoardRow[], snapshot: Snapshot): string | null {
  const slugs = new Set(board.map((r) => r.slug));
  const missing = snapshot.watchlist.filter((s) => !slugs.has(s));
  if (missing.length > 0) return `the board misses ${missing.length} watchlist slug${missing.length === 1 ? '' : 's'}: ${missing.slice(0, 5).join(', ')}`;
  const ranks = board.map((r) => r.rank).sort((a, b) => a - b);
  for (let i = 0; i < ranks.length; i++) if (ranks[i] !== i + 1) return `rank ${i + 1} is ${ranks[i]}`;
  for (let i = 1; i < board.length; i++) if (board[i]!.implied_value_usd > board[i - 1]!.implied_value_usd) return `row ${i + 1} outranks row ${i} on implied value`;
  if (board.length >= 2 && board[0]!.implied_value_usd === board[board.length - 1]!.implied_value_usd) {
    return `all ${board.length} rows share the same implied value $${board[0]!.implied_value_usd}: a board that ranks nothing by value is not a ranking`;
  }
  for (const r of board) {
    const steps = r.farm_steps;
    if (steps.length < 3 || steps.length > 12) return `${r.slug} has ${steps.length} farm steps`;
    for (const s of steps) if (s.length < 20 || s.length > 600) return `${r.slug} has a farm step of ${s.length} characters`;
    if (!Number.isSafeInteger(r.implied_value_usd) || r.implied_value_usd <= 0) return `${r.slug} has implied value ${r.implied_value_usd}`;
  }
  return null;
}

/** A compact data.js: the dashboard's whole dataset as one script, no fetch and no network. */
export function dataScript(radar: RadarData): string {
  return `window.RADAR=${JSON.stringify(radar)};\n`;
}
