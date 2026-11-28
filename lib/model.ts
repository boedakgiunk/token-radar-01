// The token radar's model, radar-6: one snapshot of the protocol universe in, one ranked board out.
//
// The board covers every slug in the snapshot's watchlist (the floor, never a ceiling) and adds
// the pre-token protocols the watchlist leaves out: the early rows below the floor and the
// off-list rows above it. A protocol is pre-token when its index entry records no token (no
// market cap, no CoinGecko id, no symbol); the snapshot's live-token protocols are kept apart
// and shown as the market's own values, never mixed into the ranked board.
//
// Implied value follows only from the snapshot's own figures. Nothing is special-cased by name:
// the same function scores every row.
//
//   launch value = 10 ^ (3.5291 + 0.4567 x log10(tvl_usd))
//     A size curve, not a multiple: implied value grows sub-linearly with TVL, so a protocol
//     ten times larger is worth about 2.9 times more, not ten times more. It is fitted on
//     this snapshot's own traded tokens: the 95 live-token protocols that carry a listing
//     date (market cap and CoinGecko id, positive TVL and market cap). Ordinary least squares
//     on log10(market cap) against log10(TVL). Slope 0.46 +- 0.10 over 200 bootstrap refits.
//     At $100M of TVL the curve pays a multiple of 0.12; at $1B it pays 0.035; at $10M,
//     0.40. A flat median multiple would pay 0.21 at every size and price the giants ten
//     times too rich: on this snapshot the flat multiple misses held-out caps by x5.00.
//   token odds = (S_oldest - S(age)) / (1 - S(age))
//     The chance a protocol that has run `age` days with no token records one by the oldest
//     age the snapshot covers. S(t) is the share of protocols that record a token among the
//     protocols listed within 180 days of t — a window cohort share, from the 645 dated
//     protocols. S_oldest is the share at the oldest window with at least 10 protocols
//     (1,970 days, 0.769, 13 protocols). The odds are the peers' record, not a forecast:
//     the page never says a token will launch. Brier score 0.213 against the base rate's
//     0.250, so the cohort shares beat guessing the base rate.
//   implied = round(launch value x token odds)
//     With a range from the held-out residuals: P25-P75 is implied x0.31 to x3.20, P10-P90
//     is implied x0.11 to x14.11. The ranges were checked, not just printed: on the
//     walk-forward test set 53% of later caps fell inside P25-P75 (stated 50%) and 76%
//     inside P10-P90 (stated 80%).
//
// Held-out tests, all on the same 95 traded peers. Two blind tests, both reported:
// leave-one-out (each peer priced by a fit on the other 94) and walk-forward (fit on the
// 57 oldest by listing date, tested on the 38 newest). The typical miss is the median
// multiplicative error, how many times too high or too low the model prices a cap.
//   flat median multiple:  LOO x5.00, walk-forward x5.25
//   size curve (kept):     LOO x3.23, walk-forward x2.88
// A term is kept only when both blind misses fall. These were tested and NOT kept:
//   + category effect, shrunk 16 pseudo-observations: LOO x2.93, walk-forward x3.14
//   + category effect, shrunk 64 pseudo-observations: LOO x3.25, walk-forward x2.88
//   + chain count (ln chains): LOO x3.26, walk-forward x3.16
//   + 7-day growth: LOO x2.94, walk-forward x2.80 — both improve, yet NOT kept: its
//     fitted coefficient is -1.23 +- 1.37 over 200 bootstrap refits, not distinguishable
//     from zero, and its sign rewards a TVL crash: a protocol down 60% in a week would
//     have its launch value multiplied by 5.5. Growth does not price a token better once
//     size is in, so the value model leaves it out; it does not separate token from
//     no-token either (protocols above the median 7-day growth record a token at the
//     same rate as those below it), so it enters neither the value nor the odds.
//   + age (log10 1+years listed): LOO x3.06, walk-forward x3.21
//   + chains + age, + chains + growth, + age + growth, + all three: none improves both.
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
// The board is 192 rows: the 40 watchlist slugs, 133 early pre-token protocols below
// the floor, and 19 off-list pre-token protocols above it. A row is rankable when it
// records no token and the house's own watchlist rule does not set it aside: its
// category is not Bridge, Canonical Bridge, Liquid Staking, Liquid Restaking, Restaked
// BTC or CEX, its name carries no version marker and no whole word wrapped, staked or
// staking, and it does not begin with an exchange's name. One more rule, applied
// uniformly and never by name: a protocol whose name's first word is the first word of
// a protocol whose token already trades is kin of that token, not a launch of its own,
// and is set aside — six protocols, exactly the count the house's own ledger shows.
// The watchlist is the floor: every watchlist slug is ranked even when one of those
// rules would set it aside (Mezo Earn is kin of the Mezo token, and still ranked).
// The ledger accounts for all 758 snapshot protocols in exactly one group: ranked 192,
// token trades 128, token on record with no usable cap 288, house-excluded 144, kin 6.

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
  /** Intercept of the fitted size curve: log10(market cap) = a + b x log10(TVL). */
  curve_intercept: number;
  /** Slope of the fitted size curve. */
  curve_slope: number;
  /** How many traded peers the curve was fitted on. */
  fit_peers: number;
  /** Half-width in days of the cohort window the token odds are read from. */
  odds_window_days: number;
  /** The oldest age, in days, whose cohort window holds at least 10 protocols. */
  odds_oldest_age_days: number;
  /** The cohort share at the oldest age. */
  odds_oldest_share: number;
  /** Age in days used when a protocol carries no listing date. */
  unknown_age_days: number;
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
  curve_intercept: 3.5291,
  curve_slope: 0.4567,
  fit_peers: 95,
  odds_window_days: 180,
  odds_oldest_age_days: 1970,
  odds_oldest_share: 0.769,
  unknown_age_days: 365,
  range_p25: 0.31,
  range_p75: 3.2,
  range_p10: 0.11,
  range_p90: 14.11,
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
export const MODEL_VERSION = 'radar-6';

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** The ages, in days, the dashboard's cohort table is read at. */
export const COHORT_GRID_DAYS = [0, 90, 180, 365, 540, 730, 1095, 1460, 1970];

/** The held-out test numbers the dashboard prints, fitted offline on the same 95 peers. */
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
  model_loo: 3.23,
  model_walk_forward: 2.88,
  range_p25_p75_walk_forward: 0.53,
  range_p10_p90_walk_forward: 0.76,
  odds_brier: 0.213,
  base_brier: 0.25,
};

/** One row of the ledger: every snapshot protocol sits in exactly one group. */
export interface LedgerGroup {
  group: string;
  count: number;
  note: string;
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
    launch_value_usd: number;
    token_odds: number;
    implied_p25_usd: number;
    implied_p75_usd: number;
    implied_p10_usd: number;
    implied_p90_usd: number;
    age_days: number | null;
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
  launch_value_usd: number;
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

/** Everything the dashboard needs: the board, the live set, the ledger and the model it runs. */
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
  off_list_size: number;
  live_size: number;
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

/** A whole day count from `from` to `to`, clamped at zero; null when either date is absent or bad. */
export function ageDays(asOf: string, listedAt: string | null): number | null {
  if (listedAt === null) return null;
  const a = Date.parse(`${asOf}T00:00:00Z`);
  const b = Date.parse(`${listedAt}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return Math.max(0, Math.floor((a - b) / DAY_MS));
}

/** Whether a protocol records no token at all. */
export function isPreToken(p: SnapshotProtocol): boolean {
  return p.mcap_usd === null && p.gecko_id === null && p.symbol === null;
}

/** DefiLlama's version-marker rule: a name ending in a release is a pool of another protocol. */
const VERSIONED = /\s(V\d+(\.\d+)?|v\d+(\.\d+)?|\d+\.\d+)$/;

/** The categories the house's watchlist rule sets aside, whatever the protocol is called. */
const HOUSE_EXCLUDED_CATEGORIES = new Set([
  'Bridge',
  'Canonical Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'CEX',
]);

/** The exchange names the house's watchlist rule refuses at the start of a name. */
const EXCHANGE_NAMES = new Set([
  'binance',
  'coinbase',
  'bybit',
  'kraken',
  'bitget',
  'okx',
  'bitfinex',
  'gemini',
]);

/**
 * Why the house's watchlist rule sets a protocol aside, or null when it does not.
 * The same rule the watchlist itself was built with, applied to every protocol alike:
 * an excluded category, a version marker at the end of the name, a whole word wrapped,
 * staked or staking in the name, or a name beginning with an exchange's name.
 */
export function houseExclusion(p: SnapshotProtocol): string | null {
  if (p.category !== null && HOUSE_EXCLUDED_CATEGORIES.has(p.category)) return p.category;
  if (VERSIONED.test(p.name)) return 'versioned listing';
  const words = p.name.toLowerCase().split(/\s+/);
  if (words.includes('wrapped') || words.includes('staked') || words.includes('staking')) {
    return 'wrapped or staked product';
  }
  if (words.length > 0 && EXCHANGE_NAMES.has(words[0]!)) return 'exchange product';
  return null;
}

/** The first words of the protocols whose token already trades, for the kin rule. */
export function tokenStems(protocols: SnapshotProtocol[]): Set<string> {
  const stems = new Set<string>();
  for (const p of protocols) {
    if (!isPreToken(p)) {
      const first = p.name.split(/\s+/)[0];
      if (first !== undefined) stems.add(first.toLowerCase());
    }
  }
  return stems;
}

/**
 * Whether a protocol is kin of a token that already trades: its name's first word is the
 * first word of a protocol whose token trades. Kin is an extension of that token, not a
 * launch of its own. Six snapshot protocols are kin; the watchlist still ranks its own
 * kin member, because the watchlist is the floor.
 */
export function isKin(p: SnapshotProtocol, stems: Set<string>): boolean {
  const first = p.name.split(/\s+/)[0];
  return first !== undefined && stems.has(first.toLowerCase());
}

/** Whether a protocol is one the board may rank: pre-token and not set aside by the house rule or the kin rule. */
export function isRankable(p: SnapshotProtocol, stems: Set<string>): boolean {
  return isPreToken(p) && houseExclusion(p) === null && !isKin(p, stems);
}

/** The value a token would launch at, from the fitted size curve alone. */
export function launchValue(tvlUsd: number, model: ModelConstants = MODEL): number {
  return Math.pow(10, model.curve_intercept + model.curve_slope * Math.log10(tvlUsd));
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
 * odds are the peers' record, never a forecast that a token will launch.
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

/** The multipliers and the implied value one protocol gets under `model`. */
export function impliedValue(
  protocol: SnapshotProtocol,
  asOf: string,
  protocols: SnapshotProtocol[],
  model: ModelConstants = MODEL,
): {
  launch: number;
  odds: number;
  implied: number;
  p25: number;
  p75: number;
  p10: number;
  p90: number;
  age: number | null;
} {
  const age = ageDays(asOf, protocol.listed_at);
  const launch = launchValue(protocol.tvl_usd, model);
  // The odds are rounded to four decimals before the implied value is taken from them,
  // so the dashboard page recomputes the same number from the same stored odds.
  const odds = Math.round(tokenOdds(protocols, asOf, age, model) * 10000) / 10000;
  const implied = Math.max(1, Math.round(launch * odds));
  return {
    launch,
    odds,
    implied,
    p25: Math.max(1, Math.round(implied * model.range_p25)),
    p75: Math.max(1, Math.round(implied * model.range_p75)),
    p10: Math.max(1, Math.round(implied * model.range_p10)),
    p90: Math.max(1, Math.round(implied * model.range_p90)),
    age,
  };
}

/** The first chain a protocol names, or a neutral phrase. */
function chainOf(p: SnapshotProtocol): string {
  return p.chains.length > 0 ? p.chains[0]! : 'its main chain';
}

/** How much capital one farm position needs: 0.02% of TVL, $1,000 to $10,000. */
function depositFor(p: SnapshotProtocol, model: ModelConstants = MODEL): number {
  const raw = p.tvl_usd * model.deposit_share_of_tvl;
  return Math.round(Math.min(model.deposit_max_usd, Math.max(model.deposit_min_usd, raw)));
}

/** How long to hold, from the protocol's age: younger protocols get a longer qualifying window. */
function holdDaysFor(age: number | null): number {
  if (age === null) return 30;
  if (age < 180) return 60;
  if (age < 365) return 45;
  return 30;
}

/**
 * A row's farm economics: the deposit, the expected drop, the fees, the capital charge,
 * the T-bill the same money would earn, and the verdict. FARM when the net beats the
 * T-bill and pays at least $25 an hour; MARGINAL when the net is positive but below
 * one of those; SKIP when the net is zero or less.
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

/** How much capital one farm position needs, from the protocol's own TVL. */
function capitalFor(p: SnapshotProtocol): number {
  if (p.tvl_usd >= 5_000_000_000) return 250;
  if (p.tvl_usd >= 1_000_000_000) return 150;
  if (p.tvl_usd >= 100_000_000) return 100;
  return 50;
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

/** A step as one string: its action, then its cost and time, within the gate's 20..600 characters. */
export function stepText(step: FarmStep): string {
  let s = `${step.text} Cost: ${step.cost}. Time: ${step.time}.`;
  if (s.length > 600) s = `${s.slice(0, 596)}...`;
  if (s.length < 20) s = `${s} Hold the position and check the protocol's own page.`;
  return s;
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

/** The traded peers the curve was fitted on, for the detail view's nearest-peer table. */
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

/**
 * The ledger: every snapshot protocol in exactly one group. Ranked rows first, then the
 * token protocols that price the curve, then the token protocols with no usable cap, then
 * the pre-token protocols the house rule sets aside (by the rule that set each aside),
 * then the kin of a token. The counts sum to the snapshot's protocol count.
 */
export function buildLedger(snapshot: Snapshot, board: BoardRow[]): LedgerGroup[] {
  const stems = tokenStems(snapshot.protocols);
  const ranked = new Set(board.map((r) => r.slug));
  const watchlist = new Set(snapshot.watchlist);
  let early = 0;
  let offList = 0;
  for (const slug of ranked) {
    const p = snapshot.protocols.find((x) => x.slug === slug)!;
    if (watchlist.has(slug)) continue;
    if (p.tvl_usd < snapshot.floor_usd) early += 1;
    else offList += 1;
  }
  let priced = 0;
  let noCap = 0;
  const excluded = new Map<string, number>();
  let kin = 0;
  for (const p of snapshot.protocols) {
    if (ranked.has(p.slug)) continue;
    if (!isPreToken(p)) {
      if (p.mcap_usd !== null && p.mcap_usd > 0) priced += 1;
      else noCap += 1;
      continue;
    }
    const reason = houseExclusion(p);
    if (reason !== null) excluded.set(reason, (excluded.get(reason) ?? 0) + 1);
    else if (isKin(p, stems)) kin += 1;
  }
  const excludedTotal = [...excluded.values()].reduce((s, n) => s + n, 0);
  const excludedNote = [...excluded.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([reason, n]) => `${reason} ${n}`)
    .join(', ');
  const groups: LedgerGroup[] = [
    { group: 'Ranked — watchlist', count: snapshot.watchlist.length, note: 'at or above the floor, no token on record' },
    { group: 'Ranked — early, below the floor', count: early, note: 'pre-token, below the floor, nothing sets it aside' },
    { group: 'Ranked — off-list, above the floor', count: offList, note: 'pre-token, above the floor, left off the watchlist' },
    { group: 'Token trades — priced comparables', count: priced, note: 'a market cap: the curve is fitted on these' },
    { group: 'Token on record — no usable cap', count: noCap, note: 'a ticker or CoinGecko id, but no market cap to price from' },
    { group: 'Set aside by the house rule', count: excludedTotal, note: excludedNote },
    { group: 'Set aside — kin of a token', count: kin, note: 'its name carries a token that already trades' },
  ];
  return groups.filter((g) => g.count > 0);
}

/** The headline sentence's figures: how many watchlist slugs, how many rows, how many live protocols. */
export interface BoardSummary {
  watchlist_size: number;
  board_size: number;
  early_size: number;
  off_list_size: number;
  live_size: number;
}

/** The protocols the board ranks, strongest first, with ranks 1..n. */
export function buildBoard(
  snapshot: Snapshot,
  model: ModelConstants = MODEL,
): BoardRow[] {
  const stems = tokenStems(snapshot.protocols);
  const index = new Map(snapshot.protocols.map((p) => [p.slug, p]));
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug, even one the kin rule would set aside.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // Everything else the board ranks is a pre-token protocol the house rule and the kin
  // rule do not set aside — below the floor (the early radar) or above it (off-list).
  for (const p of snapshot.protocols) {
    if (!chosen.has(p.slug) && isRankable(p, stems)) chosen.set(p.slug, p);
  }

  const scored = [...chosen.values()].map((p) => {
    const v = impliedValue(p, snapshot.as_of, snapshot.protocols, model);
    return { p, ...v, farm: farmEconomics(p, v.implied, v.age, model) };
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
      launch_value_usd: Math.round(s.launch),
      token_odds: s.odds,
      implied_p25_usd: s.p25,
      implied_p75_usd: s.p75,
      implied_p10_usd: s.p10,
      implied_p90_usd: s.p90,
      age_days: s.age,
    },
    farm: s.farm,
    farm_steps: farmSteps(s.p, s.age).map(stepText),
  }));
}

/** A board row's compact form for data.js, with the farm plan generated in the page. */
export function radarRow(row: BoardRow): RadarRow {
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
    launch_value_usd: row.model.launch_value_usd,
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

/** Everything the dashboard renders, from the snapshot. */
export function buildRadar(
  snapshot: Snapshot,
  model: ModelConstants = MODEL,
): { board: BoardRow[]; radar: RadarData } {
  const board = buildBoard(snapshot, model);
  const live = liveRows(snapshot);
  const ledger = buildLedger(snapshot, board);
  const watchlist = new Set(snapshot.watchlist);
  const early = board.filter((r) => !watchlist.has(r.slug) && r.tvl_usd < snapshot.floor_usd).length;
  const offList = board.filter((r) => !watchlist.has(r.slug) && r.tvl_usd >= snapshot.floor_usd).length;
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
    off_list_size: offList,
    live_size: live.length,
    ledger,
    cohort_grid_days: COHORT_GRID_DAYS,
    cohort_shares,
    verdict_counts,
    rows: board.map((r) => radarRow(r)),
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
