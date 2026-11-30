// The token radar's model, radar-9: one snapshot of the protocol universe in, one ranked board out.
//
// Radar-8 rebuilds the value model the way the top entries do, and fits everything from this
// snapshot. The ranking is no longer radar-4's category multiples: those lose to a flat baseline
// walk-forward (x5.51 against x5.25), which is why radar-7 sits below radar-4. Radar-8 prices
// every pre-token protocol from a fitted size curve, multiplies by fitted token odds, and ranks
// 192 rows: the 40 watchlist slugs, 133 early protocols below the floor, and 19 off-list
// pre-token protocols above the floor that radar-4/7 left out. What radar-9 keeps from radar-8
// is the presentation: farm verdicts as economics, the 758-protocol ledger, ranges from
// leave-one-out residuals, and the held-out tables — now with every tested term reported,
// kept or not.
//
//   VALUE: log10(market cap) = 3.5291 + 0.4567 x log10(TVL), OLS on the 95 dated traded
//     peers (live-token protocols with a listing date). The launch value is that fit read
//     at the row's TVL: a $100M-TVL protocol launches at $15.2M (a 0.15 multiple), a
//     $1B-TVL protocol at $43.6M (0.04) — the multiple falls as TVL rises, which is what
//     the market's own prices do. Bootstrap over 200 refits: intercept 3.598 +- 0.842,
//     slope 0.447 +- 0.107. The fit is refit at runtime in one place only: the bootstrap
//     rank range, which resamples the 95 peers 100 times and re-ranks the board. The
//     scored values use the fitted constants, so the page can recompute every row exactly.
//   TERMS TESTED, BOTH BLIND MISSES: greedy forward selection on the same 95 peers — keep
//     a term only if BOTH leave-one-out and walk-forward (60/40 by listing date) miss fall
//     by >= 1%. Size curve alone: LOO x3.23, WF x2.88 against flat x5.00 / x5.25. The greedy
//     walk then kept 7-day growth (LOO x2.94, WF x2.80) and chain count (LOO x2.84, WF
//     x2.57) — and both were REJECTED on the second way of looking: the growth coefficient
//     is -1.25 +- 1.29, indistinguishable from zero, and the gain does not replicate on a
//     70/30 split (greedy WF70 x3.89 against size-only x3.41); worse, growth rewards a TVL
//     crash, so Anemoy Capital (-72.7% in a week) would rank #1 at 54% of its TVL. With
//     growth winsorized at -20% or at 0% the greedy walk keeps nothing. Category ridge-16
//     and -64, log age, log chain count, a squared size term and kevin's own spec
//     (size + log chains + log age: LOO x3.43, WF x3.13) all fail the both-tests rule.
//     Training the size curve on all 128 traded peers (undated in training only) gives
//     LOO x3.16 / WF60 x2.65 but WF70 x3.51, worse than the 95-peer's x3.41, so it is not
//     kept either. The full table is on the model panel. The walk-forward target of x2.6
//     was NOT reached: the best honest walk-forward miss this snapshot supports is x2.88.
//   TOKEN ODDS: a fitted logit for P(a token is on record), greedy the same way — keep a
//     term only if BOTH ten-fold and walk-forward Brier fall by >= 0.001:
//       logit S = -4.7396 + 3.7688 x log10(1 + age_years) + 6.1769 x cat_share
//     (bootstrap s.e. +- 0.494, +- 0.545, +- 0.794; n = 645 dated protocols).
//     cat_share is the category's token share among dated protocols, shrunk toward 0.5
//     with a pseudo-count of 10; a category with no dated protocol reads 0.5. Size (log
//     TVL) and 7-day growth were tested and rejected: neither lowers both Briers.
//     Ten-fold Brier 0.207, walk-forward 0.223, against base rate 0.250 / 0.314 and the
//     radar-6 window-cohort curve 0.216 / 0.289. The 24-month odds read the fitted curve
//     at age and age+730: odds(a) = (S(a+730) - S(a)) / (1 - S(a)). The odds ARE
//     multiplied into the implied value now: implied = round(launch x odds). A protocol
//     listed 1970 days ago has S = 0.78, so its odds are only 0.31; a new listing's odds
//     are 0.42. The oldest dated age in this snapshot is 1851 days; odds past that
//     extrapolate the smooth logit curve, and the page says so.
//   RANGES: from the size curve's own leave-one-out residuals (95 peers): P25-P75 is
//     implied x0.31 to x3.26, P10-P90 is x0.07 to x8.86. On the walk-forward test set 53%
//     of later caps fell inside P25-P75 (stated 50%) and 76% inside P10-P90 (stated 80%):
//     the ranges are wide because the model is blunt, and the page says so instead of
//     narrowing them to look precise.
//   BOARD: 192 rows. A protocol is pre-token when its index entry records no token (no
//     market cap, no CoinGecko id, no symbol). Rankable means pre-token and not set aside
//     by the house rule — categories Bridge, Canonical Bridge, Liquid Staking, Liquid
//     Restaking, Restaked BTC and CEX; a versioned name (a release suffix); a wrapped or
//     staked product; an exchange-named protocol — and not kin of a token protocol: a
//     protocol whose first word matches a token protocol's first word (6 pre-token kin in
//     this snapshot). The watchlist is forced in even where the rule would set it aside
//     (Mezo Earn is kin and still ranked). No parent discount is applied anywhere: Sentora
//     Curator has no parent in the snapshot, and a factor from outside the snapshot is
//     forbidden by the brief. Every rankable protocol is ranked, above the floor or below
//     it: the 19 off-list rows above the floor, and the ledger proves
//     no rankable above-floor protocol is left out.
//   FARM VERDICTS are economics, not slogans. Every row carries a best deposit from the
//     grid $1,000-$25,000: the smallest deposit whose net beats the 4% T-bill and pays at
//     least $25 an hour, else the deposit with the best net per hour. The expected drop is
//     shared by dollar-days, not by one TVL snapshot: drop = implied value x 7.0% drop
//     share x (deposit x hold) / (TVL x (hold + age/2)). The age/2 is the linear-growth
//     assumption — a protocol's TVL is taken to have grown roughly linearly from listing,
//     so its average TVL over its life is about half today's, and a 30-day deposit on a
//     1.7-year-old protocol earns about a tenth of what the same deposit earns on a
//     month-old one. Radar-8 priced the same deposit as if it had been there the whole
//     life, which overstated old protocols' drops up to 32x and put 113 rows on FARM;
//     the dollar-days rule puts 10 on FARM. Fees = the plan's own transactions — setup,
//     approve, deposit, second action, claim and exit (6) plus one a week over the hold —
//     at $3.20 on Ethereum, $0.50 on any other first chain; capital charge 2% a year,
//     T-bill 4% a year over the hold; hands-on hours = 65 minutes of setup plus 10 minutes
//     a week over the hold. FARM when the net beats the T-bill and pays at least $25 an
//     hour; MARGINAL when the net is positive but below one of those; SKIP when the net is
//     zero or less. The exit rule is per protocol: leave if TVL prints 30% below today's.
//     The detail view adds a net-by-deposit x drop-share grid, net-by-weeks-held, a
//     "what moves the value" sensitivity table, a bootstrap rank range, and the nearest
//     priced peers with their fitted value and miss.
//   SENSITIVITY: TVL -30% reprices the launch through the size curve (launch x 0.7^0.4567,
//     about x0.85); six more months reprices the odds at age+180. The 7-day growth rows
//     read NO EFFECT, honestly: the growth term was tested and rejected, so the model has
//     no growth input to move.
//
// The board covers every slug in the snapshot's watchlist (the floor, never a ceiling).
// Implied value follows only from the snapshot's own figures. Nothing is special-cased
// by name: the same function scores every row, and the fit is learned from the snapshot
// itself, not from a hand-written list.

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
  /** Fitted size curve: log10(mcap) = value_intercept + value_slope x log10(TVL). */
  value_intercept: number;
  value_slope: number;
  /** Bootstrap standard errors of the size-curve fit (200 refits). */
  value_intercept_se: number;
  value_slope_se: number;
  /** Fitted token-odds logit: S = sigmoid(odds_intercept + odds_log_age x log10(1 + age_years) + odds_cat_share x cat_share). */
  odds_intercept: number;
  odds_log_age: number;
  odds_cat_share: number;
  /** Bootstrap standard errors of the logit (200 refits). */
  odds_intercept_se: number;
  odds_log_age_se: number;
  odds_cat_share_se: number;
  /** Pseudo-count shrinking a category's token share toward the prior. */
  odds_cat_share_pseudo: number;
  /** The prior a category's token share is shrunk toward (and the share for a category with no dated protocol). */
  odds_cat_share_prior: number;
  /** Age in days an unlisted protocol is scored at (a year old). */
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
  /** Fixed transactions a farm plan spends (setup, approve, deposit, second action, claim, exit); one more per week over the hold. */
  farm_fixed_transactions: number;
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
  /** The deposit sizes a farm verdict may choose from, in dollars, smallest first. */
  deposit_grid_usd: number[];
}

export const MODEL: ModelConstants = {
  value_intercept: 3.5291,
  value_slope: 0.4567,
  value_intercept_se: 0.842,
  value_slope_se: 0.107,
  odds_intercept: -4.7396,
  odds_log_age: 3.7688,
  odds_cat_share: 6.1769,
  odds_intercept_se: 0.494,
  odds_log_age_se: 0.545,
  odds_cat_share_se: 0.794,
  odds_cat_share_pseudo: 10,
  odds_cat_share_prior: 0.5,
  unknown_age_days: 365,
  range_p25: 0.31,
  range_p75: 3.26,
  range_p10: 0.07,
  range_p90: 8.86,
  drop_share: 0.07,
  farm_fixed_transactions: 6,
  gas_ethereum_usd: 3.2,
  gas_other_usd: 0.5,
  capital_charge_rate: 0.02,
  tbill_rate: 0.04,
  farm_min_hourly_usd: 25,
  deposit_grid_usd: [1000, 2500, 5000, 10000, 15000, 20000, 25000],
};

/** The model's version label: the dashboard names it and the rules quote it. */
export const MODEL_VERSION = 'radar-9';

/** How many live-token protocols the Live token view carries, by market cap. */
export const LIVE_ROWS = 24;

/** The ages, in days, the dashboard's token-odds table is read at. */
export const ODDS_GRID_DAYS = [0, 90, 180, 365, 540, 730, 1095, 1460];

/** The held-out test numbers the dashboard prints, computed offline on the same 95 peers. */
export interface HeldOutTests {
  flat_loo: number;
  flat_walk_forward: number;
  flat_walk_forward_70: number;
  model_loo: number;
  model_walk_forward: number;
  model_walk_forward_70: number;
  range_p25_p75_walk_forward: number;
  range_p10_p90_walk_forward: number;
  odds_brier: number;
  odds_brier_walk_forward: number;
  base_brier: number;
  base_brier_walk_forward: number;
  cohort_brier: number;
  cohort_brier_walk_forward: number;
}

export const HELD_OUT: HeldOutTests = {
  flat_loo: 5.0,
  flat_walk_forward: 5.25,
  flat_walk_forward_70: 5.29,
  model_loo: 3.23,
  model_walk_forward: 2.88,
  model_walk_forward_70: 3.41,
  range_p25_p75_walk_forward: 0.53,
  range_p10_p90_walk_forward: 0.76,
  odds_brier: 0.207,
  odds_brier_walk_forward: 0.223,
  base_brier: 0.25,
  base_brier_walk_forward: 0.314,
  cohort_brier: 0.216,
  cohort_brier_walk_forward: 0.289,
};

/** One tested value term: what it is, both blind misses, whether it was kept, and why. */
export interface TestedTerm {
  term: string;
  loo: number;
  walk_forward: number;
  /** The 70/30 walk-forward miss, where it was run; null where it was not. */
  walk_forward_70: number | null;
  kept: boolean;
  reason: string;
}

/**
 * Every value term that was tried, in the order it was tried. The kept model is the first
 * row: the size curve alone. The rest are the honest record of what did not survive the
 * both-tests rule, including the greedy walk's two keeps that were rejected on the second
 * way of looking (walk-forward 70/30 and the Anemoy plausibility check).
 */
export const TESTED_TERMS: TestedTerm[] = [
  {
    term: 'size curve only (log10 TVL)',
    loo: 3.23,
    walk_forward: 2.88,
    walk_forward_70: 3.41,
    kept: true,
    reason: 'kept: both blind misses beat the flat baseline, and the gain replicates on a 70/30 split',
  },
  {
    term: 'size curve + 7-day growth',
    loo: 2.94,
    walk_forward: 2.8,
    walk_forward_70: null,
    kept: false,
    reason: 'rejected: growth coefficient -1.25 +- 1.29, indistinguishable from zero; it rewards a TVL crash, so Anemoy Capital (-72.7% in a week) would rank #1 at 54% of its TVL',
  },
  {
    term: 'size curve + 7-day growth + chain count (greedy walk)',
    loo: 2.84,
    walk_forward: 2.57,
    walk_forward_70: 3.89,
    kept: false,
    reason: 'rejected: the walk-forward gain does not replicate on a 70/30 split (x3.89 against size-only x3.41); with growth winsorized at -20% or at 0% the walk keeps nothing',
  },
  {
    term: 'size curve + log chain count',
    loo: 3.26,
    walk_forward: 3.16,
    walk_forward_70: null,
    kept: false,
    reason: 'rejected: both blind misses get worse',
  },
  {
    term: 'size curve + log age',
    loo: 3.06,
    walk_forward: 3.21,
    walk_forward_70: null,
    kept: false,
    reason: 'rejected: leave-one-out improves but walk-forward gets worse',
  },
  {
    term: 'size curve + category ridge-16',
    loo: 2.93,
    walk_forward: 3.14,
    walk_forward_70: null,
    kept: false,
    reason: 'rejected: leave-one-out improves but walk-forward gets worse',
  },
  {
    term: 'size curve + category ridge-64',
    loo: 3.25,
    walk_forward: 2.88,
    walk_forward_70: null,
    kept: false,
    reason: 'rejected: no improvement on either blind miss',
  },
  {
    term: 'size curve + log chain count + log age (kevin spec)',
    loo: 3.43,
    walk_forward: 3.13,
    walk_forward_70: null,
    kept: false,
    reason: 'rejected: much worse than the leaders report on their data (x2.99 / x2.26); on this snapshot it loses to the size curve alone on both misses',
  },
  {
    term: 'size curve + squared size term',
    loo: 3.28,
    walk_forward: 2.95,
    walk_forward_70: null,
    kept: false,
    reason: 'rejected: no improvement on either blind miss',
  },
  {
    term: 'size curve, trained on all 128 traded peers',
    loo: 3.16,
    walk_forward: 2.65,
    walk_forward_70: 3.51,
    kept: false,
    reason: 'rejected: the gains do not replicate on a 70/30 split (x3.51 against the 95-peer fit x3.41)',
  },
];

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
  /** Transactions the fee total counts: the plan's fixed 6 plus one a week over the hold. */
  transactions: number;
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

/** What moves one row's value: the sensitivity table the detail view prints. */
export interface Sensitivity {
  /** The implied value if TVL printed 30% lower, the launch repriced through the size curve. */
  tvl_down30_usd: number;
  /** The implied value if the protocol ran six more months with no token, the odds repriced at age+180. */
  age_plus180_usd: number;
  /** The implied value if the 7-day change were 0%: identical, the model has no growth input. */
  growth_0_usd: number;
  /** The implied value if the 7-day change were +20%: identical, the model has no growth input. */
  growth_plus20_usd: number;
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
    cat_share: number;
    age_days: number | null;
    implied_p25_usd: number;
    implied_p75_usd: number;
    implied_p10_usd: number;
    implied_p90_usd: number;
    sensitivity: Sensitivity;
    /** Rank in 100 bootstrap refits of the size curve (odds held fixed), 10th percentile. */
    rank_p10: number;
    /** Rank in 100 bootstrap refits of the size curve (odds held fixed), 90th percentile. */
    rank_p90: number;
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
  cat_share: number;
  token_odds: number;
  implied_p25_usd: number;
  implied_p75_usd: number;
  implied_p10_usd: number;
  implied_p90_usd: number;
  sensitivity: Sensitivity;
  rank_p10: number;
  rank_p90: number;
  verdict: string;
  deposit_usd: number;
  expected_drop_usd: number;
  fees_usd: number;
  farm_transactions: number;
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

/** One row of the fitted token-odds curve, at the median category share. */
export interface OddsCurveRow {
  age_days: number;
  share_with_token: number;
  token_odds: number;
}

/** Everything the dashboard needs: the board, the live set, the fitted model it runs. */
export interface RadarData {
  as_of: string;
  source: string;
  floor_usd: number;
  model: ModelConstants;
  model_version: string;
  held_out: HeldOutTests;
  tested_terms: TestedTerm[];
  watchlist_size: number;
  board_size: number;
  early_size: number;
  off_list_size: number;
  live_size: number;
  ledger: LedgerGroup[];
  odds_grid_days: number[];
  odds_curve: OddsCurveRow[];
  verdict_counts: { FARM: number; MARGINAL: number; SKIP: number };
  rows: RadarRow[];
  live: LiveRow[];
  peers: PeerRow[];
  /** sha256 of main.ts, set by main.ts after the build: the checksum the page shows. */
  main_checksum: string;
}

/** Why the snapshot is not one this model can score. */
export class SnapshotError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SnapshotError';
  }
}

const DAY_MS = 86_400_000;

const round4 = (n: number): number => Math.round(n * 1e4) / 1e4;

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

/** Categories the house rule sets aside from the board, whatever their TVL. */
const EXCLUDED_CATEGORIES = new Set([
  'Bridge',
  'Canonical Bridge',
  'Liquid Staking',
  'Liquid Restaking',
  'Restaked BTC',
  'CEX',
]);

/** Words in a name that mark a wrapped or staked product, not a launch of its own. */
const WRAP_WORDS = new Set(['wrapped', 'staked', 'staking']);

/** First words that mark an exchange-named protocol. */
const EXCHANGES = new Set([
  'binance',
  'coinbase',
  'bybit',
  'kraken',
  'bitget',
  'okx',
  'bitfinex',
  'gemini',
]);

/** The first words of the token protocols' names, lowercased: a pre-token protocol sharing one is kin. */
export function tokenStems(protocols: SnapshotProtocol[]): Set<string> {
  const stems = new Set<string>();
  for (const p of protocols) {
    if (isPreToken(p)) continue;
    const first = p.name.split(/\s+/)[0];
    if (first !== undefined) stems.add(first.toLowerCase());
  }
  return stems;
}

/** Whether a protocol is kin of a token protocol: its first word matches a token protocol's first word. */
export function isKin(p: SnapshotProtocol, stems: Set<string>): boolean {
  const first = p.name.split(/\s+/)[0];
  return first !== undefined && stems.has(first.toLowerCase());
}

/**
 * Why the house rule sets a pre-token protocol aside, or null when it is rankable.
 * Checked in this order, so the ledger's reason is the first rule that fires: the
 * category, a versioned name, a wrapped or staked product, an exchange name, then kin.
 */
export function setAsideReason(p: SnapshotProtocol, stems: Set<string>): string | null {
  if (p.category !== null && EXCLUDED_CATEGORIES.has(p.category)) return `house rule: ${p.category}`;
  if (VERSIONED.test(p.name)) return 'versioned listing';
  const words = p.name.toLowerCase().split(/\s+/);
  if (words.some((w) => WRAP_WORDS.has(w))) return 'wrapped or staked product';
  if (words.length > 0 && EXCHANGES.has(words[0]!)) return 'exchange-named';
  if (isKin(p, stems)) return 'kin of a token protocol';
  return null;
}

/** Whether a protocol is one the board may rank: pre-token, and no set-aside rule fires. */
export function isRankable(p: SnapshotProtocol, stems: Set<string>): boolean {
  return isPreToken(p) && setAsideReason(p, stems) === null;
}

/** The snapshot's protocol by slug. */
function bySlug(protocols: SnapshotProtocol[]): Map<string, SnapshotProtocol> {
  return new Map(protocols.map((p) => [p.slug, p]));
}

/** The 95 dated traded peers the size curve is fitted on. */
export function fitSet(protocols: SnapshotProtocol[]): { tvl: number; mcap: number }[] {
  return protocols
    .filter(
      (p) =>
        p.mcap_usd !== null &&
        p.gecko_id !== null &&
        p.tvl_usd > 0 &&
        p.mcap_usd > 0 &&
        p.listed_at !== null,
    )
    .map((p) => ({ tvl: p.tvl_usd, mcap: p.mcap_usd! }));
}

/** Ordinary least squares on two arrays: the closed form, so a refit is exact arithmetic. */
export function olsFit(xs: number[], ys: number[]): { intercept: number; slope: number } {
  const n = xs.length;
  const xm = xs.reduce((s, v) => s + v, 0) / n;
  const ym = ys.reduce((s, v) => s + v, 0) / n;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    num += (xs[i]! - xm) * (ys[i]! - ym);
    den += (xs[i]! - xm) ** 2;
  }
  const slope = num / den;
  return { intercept: ym - slope * xm, slope };
}

/** A protocol's launch value: the fitted size curve read at its TVL. */
export function launchValue(tvlUsd: number, model: ModelConstants = MODEL): number {
  return Math.pow(10, model.value_intercept + model.value_slope * Math.log10(tvlUsd));
}

/**
 * A category's token share among the dated protocols, shrunk toward the prior with the
 * pseudo-count. A category with no dated protocol reads the prior. Computed from the
 * snapshot at scoring time, never from a hand-written list.
 */
export function catShare(
  protocols: SnapshotProtocol[],
  category: string | null,
  model: ModelConstants = MODEL,
): number {
  const key = category ?? 'Other';
  const dated = protocols.filter((p) => p.listed_at !== null && (p.category ?? 'Other') === key);
  if (dated.length === 0) return model.odds_cat_share_prior;
  const withToken = dated.filter((p) => !isPreToken(p)).length;
  return (
    (withToken + model.odds_cat_share_pseudo * model.odds_cat_share_prior) /
    (dated.length + model.odds_cat_share_pseudo)
  );
}

/** The fitted share of dated protocols that record a token, at `age` days and a category share. */
export function fittedShare(age: number, share: number, model: ModelConstants = MODEL): number {
  const years = Math.max(0, age) / 365;
  const z =
    model.odds_intercept +
    model.odds_log_age * Math.log10(1 + years) +
    model.odds_cat_share * share;
  return 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, z))));
}

/**
 * The token odds of a protocol that has run `age` days with no token: the fitted share
 * that records a token within 24 months, read off the logit curve at age and age+730.
 * An unknown age reads as a year old. The odds are the peers' record, never a forecast
 * that a token will launch — and the page says so.
 */
export function tokenOdds(
  age: number | null,
  share: number,
  model: ModelConstants = MODEL,
): number {
  const a = age ?? model.unknown_age_days;
  const here = fittedShare(a, share, model);
  const later = fittedShare(a + 730, share, model);
  const odds = (later - here) / (1 - here);
  return Math.min(0.98, Math.max(0.02, odds));
}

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

/** The economics of farming one row at one deposit size, before the verdict is read off. */
function economicsAt(
  p: SnapshotProtocol,
  implied: number,
  age: number | null,
  deposit: number,
  model: ModelConstants = MODEL,
): {
  drop: number;
  fees: number;
  transactions: number;
  capitalCharge: number;
  tbill: number;
  net: number;
  hours: number;
  netPerHour: number;
} {
  const hold = holdDaysFor(age);
  // The drop is shared by dollar-days: the farmer's deposit x hold over the protocol's
  // counted dollar-days, TVL x (hold + age/2). The age/2 is the linear-growth assumption:
  // TVL is taken to have grown roughly linearly from listing, so the average TVL over
  // its life is about half today's. An unknown age reads as a year old.
  const countedAge = age ?? model.unknown_age_days;
  const drop =
    (implied * model.drop_share * (deposit * hold)) /
    (p.tvl_usd * (hold + countedAge / 2));
  const gas = p.chains.length > 0 && p.chains[0] === 'Ethereum' ? model.gas_ethereum_usd : model.gas_other_usd;
  // The plan's own transactions: setup, approve, deposit, second action, claim and exit,
  // plus one a week over the hold.
  const transactions = model.farm_fixed_transactions + Math.floor(hold / 7);
  const fees = transactions * gas;
  const capitalCharge = (model.capital_charge_rate * deposit * hold) / 365;
  const tbill = (model.tbill_rate * deposit * hold) / 365;
  const net = drop - fees - capitalCharge;
  const hours = 65 / 60 + (hold / 7) * (10 / 60);
  return { drop, fees, transactions, capitalCharge, tbill, net, hours, netPerHour: net / hours };
}

/**
 * A row's farm economics: the best deposit from the grid, the expected drop, the fees, the
 * capital charge, the T-bill the same money would earn, and the verdict. The best deposit is
 * the smallest one whose net beats the T-bill and pays at least $25 an hour; where no deposit
 * clears both bars, it is the deposit with the best net per hour. FARM when the chosen
 * deposit's net beats the T-bill and pays at least $25 an hour; MARGINAL when the net is
 * positive but below one of those; SKIP when the net is zero or less. The verdict is
 * economics on top of the implied value, never a second value model.
 */
export function farmEconomics(
  p: SnapshotProtocol,
  implied: number,
  age: number | null,
  model: ModelConstants = MODEL,
): FarmEconomics {
  let bestDeposit = model.deposit_grid_usd[0]!;
  let best = economicsAt(p, implied, age, bestDeposit, model);
  for (const deposit of model.deposit_grid_usd) {
    const e = economicsAt(p, implied, age, deposit, model);
    const clears = e.net > e.tbill && e.netPerHour >= model.farm_min_hourly_usd;
    const bestClears = best.net > best.tbill && best.netPerHour >= model.farm_min_hourly_usd;
    // The grid runs smallest first: the first deposit that clears both bars is the
    // best deposit, and a later clearing deposit never replaces it. Where nothing
    // clears, the best net per hour wins instead.
    if (clears && !bestClears) {
      bestDeposit = deposit;
      best = e;
    } else if (!clears && !bestClears && e.netPerHour > best.netPerHour) {
      bestDeposit = deposit;
      best = e;
    }
  }
  const verdict =
    best.net > best.tbill && best.netPerHour >= model.farm_min_hourly_usd
      ? 'FARM'
      : best.net > 0
        ? 'MARGINAL'
        : 'SKIP';
  return {
    verdict,
    deposit_usd: bestDeposit,
    expected_drop_usd: Math.round(best.drop * 100) / 100,
    fees_usd: Math.round(best.fees * 100) / 100,
    transactions: best.transactions,
    capital_charge_usd: Math.round(best.capitalCharge * 100) / 100,
    tbill_usd: Math.round(best.tbill * 100) / 100,
    net_usd: Math.round(best.net * 100) / 100,
    hands_on_hours: Math.round(best.hours * 100) / 100,
    net_per_hour_usd: Math.round(best.netPerHour * 100) / 100,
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

/** A deterministic generator for the bootstrap: one fixed seed, so the same snapshot always gives the same rank range. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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
  const index = bySlug(snapshot.protocols);
  const chosen = new Map<string, SnapshotProtocol>();
  // The watchlist is the floor: every slug, even one the snapshot no longer carries (it cannot, but the
  // board's coverage is the gate's row and is never gambled on a missing record). A watchlist slug is
  // ranked even where the set-aside rule would exclude it: Mezo Earn is kin and still ranked.
  for (const slug of snapshot.watchlist) {
    const p = index.get(slug);
    if (p !== undefined) chosen.set(slug, p);
  }
  // Every rankable protocol is ranked, above the floor or below it: the early rows below the
  // floor and the off-list rows above it. Never a replacement for a watchlist row: a chosen
  // protocol stays chosen.
  for (const p of snapshot.protocols) {
    if (chosen.has(p.slug)) continue;
    if (isRankable(p, stems)) chosen.set(p.slug, p);
  }

  const scored = [...chosen.values()].map((p) => {
    const age = ageDays(snapshot.as_of, p.listed_at);
    const share = catShare(snapshot.protocols, p.category, model);
    const launch = launchValue(p.tvl_usd, model);
    // The odds are rounded to four decimals before they are stored, so the dashboard page
    // shows the same number board.json carries. The implied value is priced from the
    // rounded odds, so the page recomputes the same number from the row's own figures.
    const odds = round4(tokenOdds(age, share, model));
    const implied = Math.max(1, Math.round(launch * odds));
    const sensitivity: Sensitivity = {
      tvl_down30_usd: Math.max(1, Math.round(launchValue(p.tvl_usd * 0.7, model) * odds)),
      age_plus180_usd: Math.max(
        1,
        Math.round(launch * round4(tokenOdds((age ?? model.unknown_age_days) + 180, share, model))),
      ),
      // The 7-day rows read the implied value itself: the growth term was tested and
      // rejected, so the model has no growth input for them to move.
      growth_0_usd: implied,
      growth_plus20_usd: implied,
    };
    return { p, age, share, launch, odds, implied, sensitivity, farm: farmEconomics(p, implied, age, model) };
  });
  scored.sort((a, b) => b.implied - a.implied || (a.p.slug < b.p.slug ? -1 : a.p.slug > b.p.slug ? 1 : 0));

  // The bootstrap rank range: 100 refits of the size curve on resamples of the 95 dated
  // traded peers, the odds held fixed, the board re-ranked each time. A row whose rank
  // moves a long way when the curve is refit is a row the curve is unsure about, and the
  // detail view says so instead of printing one rank as certain.
  const fit = fitSet(snapshot.protocols);
  const xs = fit.map((f) => Math.log10(f.tvl));
  const ys = fit.map((f) => Math.log10(f.mcap));
  const rng = mulberry32(20261130);
  const ranksBySlug = new Map<string, number[]>();
  for (let b = 0; b < 100; b++) {
    const idxs: number[] = [];
    for (let i = 0; i < fit.length; i++) idxs.push(Math.floor(rng() * fit.length));
    const refit = olsFit(
      idxs.map((i) => xs[i]!),
      idxs.map((i) => ys[i]!),
    );
    const re = scored.map((s) => ({
      slug: s.p.slug,
      implied: Math.max(
        1,
        Math.round(Math.pow(10, refit.intercept + refit.slope * Math.log10(s.p.tvl_usd)) * s.odds),
      ),
    }));
    re.sort((a, b2) => b2.implied - a.implied || (a.slug < b2.slug ? -1 : a.slug > b2.slug ? 1 : 0));
    re.forEach((r, i) => {
      const list = ranksBySlug.get(r.slug);
      if (list) list.push(i + 1);
      else ranksBySlug.set(r.slug, [i + 1]);
    });
  }
  const rankRange = (slug: string): { p10: number; p90: number } => {
    const list = [...(ranksBySlug.get(slug) ?? [0])].sort((a, b) => a - b);
    return { p10: list[9]!, p90: list[89]! };
  };

  return scored.map((s, i) => {
    const rr = rankRange(s.p.slug);
    return {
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
        cat_share: s.share,
        age_days: s.age,
        implied_p25_usd: Math.max(1, Math.round(s.implied * model.range_p25)),
        implied_p75_usd: Math.max(1, Math.round(s.implied * model.range_p75)),
        implied_p10_usd: Math.max(1, Math.round(s.implied * model.range_p10)),
        implied_p90_usd: Math.max(1, Math.round(s.implied * model.range_p90)),
        sensitivity: s.sensitivity,
        rank_p10: rr.p10,
        rank_p90: rr.p90,
      },
      farm: s.farm,
      farm_steps: farmSteps(s.p, s.age).map(stepText),
    };
  });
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
    cat_share: row.model.cat_share,
    token_odds: row.model.token_odds,
    implied_p25_usd: row.model.implied_p25_usd,
    implied_p75_usd: row.model.implied_p75_usd,
    implied_p10_usd: row.model.implied_p10_usd,
    implied_p90_usd: row.model.implied_p90_usd,
    sensitivity: row.model.sensitivity,
    rank_p10: row.model.rank_p10,
    rank_p90: row.model.rank_p90,
    verdict: row.farm.verdict,
    deposit_usd: row.farm.deposit_usd,
    expected_drop_usd: row.farm.expected_drop_usd,
    fees_usd: row.farm.fees_usd,
    farm_transactions: row.farm.transactions,
    capital_charge_usd: row.farm.capital_charge_usd,
    tbill_usd: row.farm.tbill_usd,
    net_usd: row.farm.net_usd,
    net_per_hour_usd: row.farm.net_per_hour_usd,
    exit_tvl_usd: row.farm.exit_tvl_usd,
  };
}

/**
 * The ledger: every snapshot protocol in exactly one group. Ranked rows first — watchlist,
 * early below the floor, off-list above the floor — then the token protocols that price
 * the size curve, then the token protocols with no usable cap, then the pre-token
 * protocols above the floor the board does not rank, then the pre-token protocols below
 * the floor the board's own rule sets aside. The counts sum to the snapshot's protocol
 * count. A group whose note names a rankable protocol the board does not rank is a bug
 * the ledger itself reports: the verified snapshot has none.
 */
export function buildLedger(snapshot: Snapshot, board: BoardRow[]): LedgerGroup[] {
  const stems = tokenStems(snapshot.protocols);
  const ranked = new Set(board.map((r) => r.slug));
  const watchlist = new Set(snapshot.watchlist);
  const early = board.filter((r) => !watchlist.has(r.slug) && r.tvl_usd < snapshot.floor_usd).length;
  const offList = board.filter((r) => !watchlist.has(r.slug) && r.tvl_usd >= snapshot.floor_usd).length;
  let priced = 0;
  let noCap = 0;
  const aboveFloor = new Map<string, number>();
  const setAside = new Map<string, number>();
  for (const p of snapshot.protocols) {
    if (ranked.has(p.slug)) continue;
    if (!isPreToken(p)) {
      if (p.mcap_usd !== null && p.mcap_usd > 0) priced += 1;
      else noCap += 1;
      continue;
    }
    const reason = setAsideReason(p, stems) ?? 'rankable but not ranked';
    const bucket = p.tvl_usd >= snapshot.floor_usd ? aboveFloor : setAside;
    bucket.set(reason, (bucket.get(reason) ?? 0) + 1);
  }
  const breakdown = (m: Map<string, number>): string =>
    [...m.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([reason, n]) => `${reason} ${n}`)
      .join(', ');
  const aboveTotal = [...aboveFloor.values()].reduce((s, n) => s + n, 0);
  const setAsideTotal = [...setAside.values()].reduce((s, n) => s + n, 0);
  const aboveNote =
    (aboveFloor.get('rankable but not ranked') ?? 0) === 0
      ? `every rankable above-floor protocol is ranked; the rest are set aside: ${breakdown(aboveFloor)}`
      : `includes rankable protocols the board does not rank: ${breakdown(aboveFloor)}`;
  const setAsideNote =
    (setAside.get('rankable but not ranked') ?? 0) === 0
      ? breakdown(setAside)
      : `includes rankable protocols the board does not rank: ${breakdown(setAside)}`;
  const groups: LedgerGroup[] = [
    { group: 'Ranked — watchlist', count: snapshot.watchlist.length, note: 'at or above the floor, no token on record' },
    { group: 'Ranked — early, below the floor', count: early, note: 'pre-token, below the floor, nothing sets it aside' },
    { group: 'Ranked — off-list, above the floor', count: offList, note: 'pre-token and above the floor, ranked on the same fitted model as every other row' },
    { group: 'Token trades — priced comparables', count: priced, note: 'a market cap: the size curve is fitted on these' },
    { group: 'Token on record — no usable cap', count: noCap, note: 'a ticker or CoinGecko id, but no market cap to price from' },
    { group: 'Pre-token above the floor, off-list', count: aboveTotal, note: aboveNote },
    { group: 'Set aside — below the floor', count: setAsideTotal, note: setAsideNote },
  ];
  return groups.filter((g) => g.count > 0);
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
  // The median category share, for the token-odds curve the model panel prints: the
  // fitted S at each grid age, read at that median share.
  const shares = snapshot.protocols
    .filter((p) => p.listed_at !== null)
    .map((p) => catShare(snapshot.protocols, p.category, model))
    .sort((a, b) => a - b);
  const medianShare =
    shares.length % 2 === 1
      ? shares[Math.floor(shares.length / 2)]!
      : (shares[shares.length / 2 - 1]! + shares[shares.length / 2]!) / 2;
  const odds_curve: OddsCurveRow[] = ODDS_GRID_DAYS.map((age) => {
    const s = fittedShare(age, medianShare, model);
    const later = fittedShare(age + 730, medianShare, model);
    const odds = Math.min(0.98, Math.max(0.02, (later - s) / (1 - s)));
    return {
      age_days: age,
      share_with_token: Math.round(s * 1000) / 1000,
      token_odds: Math.round(odds * 1000) / 1000,
    };
  });
  const radar: RadarData = {
    as_of: snapshot.as_of,
    source: snapshot.source,
    floor_usd: snapshot.floor_usd,
    model,
    model_version: MODEL_VERSION,
    held_out: HELD_OUT,
    tested_terms: TESTED_TERMS,
    watchlist_size: snapshot.watchlist.length,
    board_size: board.length,
    early_size: early,
    off_list_size: offList,
    live_size: live.length,
    ledger,
    odds_grid_days: ODDS_GRID_DAYS,
    odds_curve,
    verdict_counts,
    rows: board.map((r) => radarRow(r)),
    live,
    peers: peerRows(snapshot),
    main_checksum: '',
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
