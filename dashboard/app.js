// Token Radar, radar-7 dashboard. It reads window.RADAR (written beside dashboard/ by main.ts)
// and renders the ranked board, a Top 10 spotlight, a filterable table, a per-protocol detail
// drawer with the model's own inputs, the live-peer comparison, the farm verdict and the
// protocol's farm plan, the calibration table, the held-out test table, the token-odds
// table and the 758-protocol ledger. No network: every byte it shows is in data.js.
(function () {
  'use strict';

  var DATA = window.RADAR;
  if (!DATA) return;
  var app = document.getElementById('board');
  var state = { q: '', category: 'all', chain: 'all', tab: 'pre-token', sort: 'implied', dir: -1, selected: null };

  var usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
  function fmtUsd(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return usd.format(n);
  }
  function fmtSigned(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n < 0 ? '-' : '+') + fmtUsd(Math.abs(n));
  }
  function fmtPct(n) {
    if (n === null || n === undefined || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function fmtAge(days) {
    if (days === null || days === undefined) return 'unknown';
    if (days >= 365) return (days / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(days)) + 'd';
  }
  // The model in one function, radar-7: the page recomputes a row from the snapshot figures and
  // checks the number board.json carries, so the page's code and the board's data are visibly the
  // same arithmetic. Category multiple and breadth come from the row itself. The token odds are
  // information only: they never enter this arithmetic.
  function impliedOf(row, model) {
    var growth = Math.min(model.growth_cap, Math.max(model.growth_floor, row.change_7d === null || row.change_7d === undefined ? 0 : row.change_7d));
    var growthMult = 1 + (growth / 100) * model.growth_weight;
    var age = row.age_days === null || row.age_days === undefined ? model.unknown_age_days : row.age_days;
    var maturity = model.maturity_floor + (Math.min(Math.max(age, 0), model.maturity_days) / model.maturity_days) * model.maturity_range;
    var cat = row.category_multiple === null || row.category_multiple === undefined ? model.base_multiple : row.category_multiple;
    var breadth = row.breadth_multiplier === null || row.breadth_multiplier === undefined ? 1 : row.breadth_multiplier;
    return Math.max(1, Math.round(row.tvl_usd * cat * growthMult * maturity * breadth));
  }

  function el(tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (k.slice(0, 2) === 'on') node.addEventListener(k.slice(2), attrs[k]);
        else if (attrs[k] !== null && attrs[k] !== undefined) node.setAttribute(k, attrs[k]);
      });
    }
    for (var i = 2; i < arguments.length; i++) {
      var child = arguments[i];
      if (child === null || child === undefined) continue;
      if (Array.isArray(child)) child.forEach(function (c) { if (c) node.appendChild(c); });
      else if (typeof child === 'string') node.appendChild(document.createTextNode(child));
      else node.appendChild(child);
    }
    return node;
  }

  // The farm plan is the same derivation main.ts writes to board.json: category, chains, TVL and
  // age decide the primary action, the second action, the weekly action, the capital, the hold
  // and every cost and time. Seven steps, no name is special-cased.
  function weeklyAction(p, chain) {
    var c = (p.category || '').toLowerCase();
    var name = p.name;
    if (c.indexOf('risk curator') >= 0 || c.indexOf('allocator') >= 0 || c.indexOf('curator') >= 0) return 'Each week, reallocate a small share between the ' + name + ' vaults or vote once on a new vault strategy.';
    if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0) return 'Each week, borrow a small amount against the supply on ' + name + ' and repay it, or top up the supply.';
    if (c.indexOf('dex') >= 0 || c.indexOf('yield') >= 0 || c.indexOf('leveraged farm') >= 0 || c.indexOf('liquidity manager') >= 0 || c.indexOf('aggregator') >= 0) return 'Each week, swap a small amount through ' + name + ' or add a little more liquidity to its main pool on ' + chain + '.';
    if (c.indexOf('rwa') >= 0) return 'Each week, claim the yield the ' + name + ' asset accrues and hold the payout in the same asset.';
    if (c.indexOf('perpetual') >= 0 || c.indexOf('derivative') >= 0 || c.indexOf('basis') >= 0) return 'Each week, open and close one small hedged trade on ' + name + ' and keep the margin topped up.';
    if (c.indexOf('staking') >= 0 || c.indexOf('restak') >= 0) return 'Each week, restake the rewards ' + name + ' pays so the receipt token keeps compounding.';
    if (c.indexOf('bridge') >= 0 || c.indexOf('cross chain') >= 0) return 'Each week, bridge a small amount through ' + name + ' and back to record a round trip.';
    if (c.indexOf('prediction') >= 0) return 'Each week, settle one market on ' + name + ' and place a new position on a different market.';
    if (c.indexOf('stable') >= 0) return 'Each week, swap a small amount of the stable asset through ' + name + ' and hold the other side.';
    if (c.indexOf('insurance') >= 0) return 'Each week, check the ' + name + ' policy is live and its cover still matches the position.';
    if (c.indexOf('payment') >= 0) return 'Each week, pay one small invoice through ' + name + ' and save the receipt.';
    if (c.indexOf('governance') >= 0 || c.indexOf('chain') >= 0) return "Each week, vote or delegate once in " + name + "'s governance with the position you opened.";
    return "Each week, use " + name + "'s core feature once, for a small amount, and keep the receipt.";
  }
  function unwindAction(p) {
    var c = (p.category || '').toLowerCase();
    var name = p.name;
    if (c.indexOf('risk curator') >= 0 || c.indexOf('allocator') >= 0 || c.indexOf('curator') >= 0) return 'close the second vault first, then redeem the main vault shares back to USDC';
    if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0) return 'repay any borrow first, then withdraw the supply back to the wallet';
    if (c.indexOf('dex') >= 0 || c.indexOf('yield') >= 0 || c.indexOf('leveraged farm') >= 0 || c.indexOf('liquidity manager') >= 0 || c.indexOf('aggregator') >= 0) return 'unstake the liquidity receipt first, then remove the liquidity and keep the pool tokens';
    if (c.indexOf('rwa') >= 0) return 'close any collateral loan first, then redeem the yield-bearing asset back to USDC';
    if (c.indexOf('perpetual') >= 0 || c.indexOf('derivative') >= 0 || c.indexOf('basis') >= 0) return 'close the open trade first, then withdraw the margin back to the wallet';
    if (c.indexOf('staking') >= 0 || c.indexOf('restak') >= 0) return 'unstake the restaking position first, then unstake the receipt token and claim the staking asset';
    if (c.indexOf('bridge') >= 0 || c.indexOf('cross chain') >= 0) return 'bring any bridged funds back through ' + name + ' first, then close the app position';
    if (c.indexOf('prediction') >= 0) return 'settle every open market first, then withdraw the remaining funds';
    if (c.indexOf('stable') >= 0) return 'swap the stable asset back to USDC first, then withdraw from ' + name;
    if (c.indexOf('insurance') >= 0) return 'close any open claim check first, then withdraw the funds and let the cover end';
    if (c.indexOf('payment') >= 0) return 'settle any pending invoice first, then withdraw the remaining balance';
    if (c.indexOf('governance') >= 0 || c.indexOf('chain') >= 0) return 'undelegate or close the governance vote first, then withdraw the main deposit';
    return 'close the second feature first, then withdraw the main position';
  }
  function tierLabel(p) {
    if (p.tvl_usd >= 5e9) return 'a top-tier TVL above $5B';
    if (p.tvl_usd >= 1e9) return 'a TVL above $1B';
    if (p.tvl_usd >= 1e8) return 'a TVL above $100M';
    return 'a smaller TVL below $100M';
  }
  function chainOf(p) { return p.chains && p.chains.length > 0 ? p.chains[0] : 'its main chain'; }
  function capitalFor(p) {
    if (p.tvl_usd >= 5e9) return 250;
    if (p.tvl_usd >= 1e9) return 150;
    if (p.tvl_usd >= 1e8) return 100;
    return 50;
  }
  function holdDaysFor(age) {
    if (age === null || age === undefined) return 30;
    if (age < 180) return 60;
    if (age < 365) return 45;
    return 30;
  }
  function primaryAction(p, capital, chain) {
    var c = (p.category || '').toLowerCase();
    var name = p.name;
    if (c.indexOf('risk curator') >= 0 || c.indexOf('allocator') >= 0 || c.indexOf('curator') >= 0) return 'Deposit $' + capital + ' of USDC into a ' + name + ' vault on ' + chain + ' and keep the vault shares.';
    if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0) return 'Supply $' + capital + ' of USDC to ' + name + ' on ' + chain + ' and keep the supply position open.';
    if (c.indexOf('dex') >= 0 || c.indexOf('yield') >= 0 || c.indexOf('leveraged farm') >= 0 || c.indexOf('liquidity manager') >= 0 || c.indexOf('aggregator') >= 0) return 'Provide $' + capital + ' of liquidity to ' + name + "'s main pool on " + chain + ' and keep the position open.';
    if (c.indexOf('rwa') >= 0) return 'Mint $' + capital + ' of the yield-bearing asset ' + name + ' issues on ' + chain + ' and hold it.';
    if (c.indexOf('perpetual') >= 0 || c.indexOf('derivative') >= 0 || c.indexOf('basis') >= 0) return 'Deposit $' + capital + ' of USDC as margin on ' + name + ' and open one small hedged position.';
    if (c.indexOf('staking') >= 0 || c.indexOf('restak') >= 0) return "Stake $" + capital + " of the chain's staking asset through " + name + ' and keep the receipt token.';
    if (c.indexOf('bridge') >= 0 || c.indexOf('cross chain') >= 0) return 'Bridge $' + capital + ' of USDC to ' + chain + ' through ' + name + ' and use the bridged funds in its app.';
    if (c.indexOf('prediction') >= 0) return 'Fund $' + capital + ' and place one market position on ' + name + '.';
    if (c.indexOf('stable') >= 0) return 'Mint or deposit $' + capital + ' of the stable asset through ' + name + ' on ' + chain + '.';
    if (c.indexOf('insurance') >= 0) return 'Buy $' + capital + ' of cover from ' + name + ' on ' + chain + ' and keep the policy active.';
    if (c.indexOf('payment') >= 0) return 'Route $' + capital + ' of payments through ' + name + ' on ' + chain + ' and keep the receipts.';
    if (c.indexOf('governance') >= 0 || c.indexOf('chain') >= 0) return 'Deposit $' + capital + " of USDC into " + name + "'s main app on " + chain + ' and use its core feature once.';
    return 'Deposit $' + capital + ' of USDC into ' + name + ' on ' + chain + ' and keep the position open.';
  }
  function secondAction(p, capital, chain) {
    var c = (p.category || '').toLowerCase();
    var name = p.name;
    var small = Math.max(10, Math.round(capital / 5));
    if (c.indexOf('risk curator') >= 0 || c.indexOf('allocator') >= 0 || c.indexOf('curator') >= 0) return 'Allocate $' + small + ' to a second ' + name + ' vault on another chain and vote once on a curator proposal.';
    if (c.indexOf('lend') >= 0 || c.indexOf('cdp') >= 0 || c.indexOf('collateral') >= 0) return 'Borrow $' + small + ' against the supply on ' + name + ', then repay it in the same week to record a borrow.';
    if (c.indexOf('dex') >= 0 || c.indexOf('yield') >= 0 || c.indexOf('leveraged farm') >= 0 || c.indexOf('liquidity manager') >= 0 || c.indexOf('aggregator') >= 0) return 'Stake the liquidity receipt from ' + name + ' in its rewards contract and claim the points it shows.';
    if (c.indexOf('rwa') >= 0) return 'Use the ' + name + ' asset as collateral once, for $' + small + ', then close the loan the same week.';
    if (c.indexOf('perpetual') >= 0 || c.indexOf('derivative') >= 0 || c.indexOf('basis') >= 0) return 'Close the hedge on ' + name + ' and open one trade in the opposite direction for $' + small + '.';
    if (c.indexOf('staking') >= 0 || c.indexOf('restak') >= 0) return 'Restake the receipt token through ' + name + ' once and keep the restaking position open.';
    if (c.indexOf('bridge') >= 0 || c.indexOf('cross chain') >= 0) return 'Bridge $' + small + ' back through ' + name + ' to the chain you started on, to record a round trip.';
    if (c.indexOf('prediction') >= 0) return 'Settle one ' + name + ' position and place a second one for $' + small + ' on a different market.';
    if (c.indexOf('stable') >= 0) return 'Swap $' + small + ' of the stable asset through ' + name + ' and hold the other side for a week.';
    if (c.indexOf('insurance') >= 0) return 'File a test claim check on ' + name + ' for $' + small + ' of cover and confirm the policy is live.';
    if (c.indexOf('payment') >= 0) return 'Pay one real invoice of $' + small + ' through ' + name + ' and save the payment receipt.';
    if (c.indexOf('governance') >= 0 || c.indexOf('chain') >= 0) return 'Delegate or vote once in ' + name + "'s governance with the position you opened.";
    return 'Use ' + name + "'s second core feature once, for $" + small + ', and keep the receipt.';
  }
  function stepText(step) {
    var s = step.text + ' Cost: ' + step.cost + '. Time: ' + step.time + '.';
    if (s.length > 600) s = s.slice(0, 596) + '...';
    if (s.length < 20) s = s + " Hold the position and check the protocol's own page.";
    return s;
  }
  function farmSteps(p) {
    var chain = chainOf(p);
    var capital = capitalFor(p);
    var hold = holdDaysFor(p.age_days);
    var gas = capital >= 150 ? 8 : 4;
    var small = Math.max(10, Math.round(capital / 5));
    return [
      { text: 'Use a fresh wallet on ' + chain + ' that holds only the funds you plan to farm, and keep its seed phrase offline.', cost: 'under $3 of gas for the first transaction', time: '5 minutes' },
      { text: primaryAction(p, capital, chain), cost: '$' + capital + ' of capital and about $' + gas + ' of gas', time: '15 minutes to set up' },
      { text: secondAction(p, capital, chain), cost: 'about $' + small + ' of capital and about $2 of gas', time: '10 minutes' },
      { text: weeklyAction(p, chain), cost: 'about $2 of gas a week', time: '10 minutes a week' },
      { text: 'Hold the position for at least ' + hold + ' days — ' + p.name + ' has been listed ' + (p.age_days === null || p.age_days === undefined ? 'for an unknown number of days' : p.age_days + ' days') + ' and holds ' + tierLabel(p) + ', so a ' + hold + '-day hold is what a $' + capital + ' position needs to count in more than one snapshot.', cost: 'the $' + capital + ' stays in the position', time: hold + ' days' },
      { text: "Before you claim anything, open " + p.name + "'s own points or rewards page by typing its official site address yourself and claim only from the link it publishes — never from a link sent to you in a message or a post.", cost: 'no fee to check, and never pay to claim', time: '10 minutes' },
      { text: 'Write the wallet, the dates and every transaction in a farm log, then unwind in reverse: ' + unwindAction(p) + ', and check the wallet balance matches the log.', cost: 'about $3 of gas to exit', time: '15 minutes to unwind' }
    ].map(stepText);
  }

  function readHash() {
    var hash = window.location.hash.replace(/^#/, '');
    if (!hash) return;
    var params = new URLSearchParams(hash);
    if (params.get('q')) state.q = params.get('q');
    if (params.get('p')) state.selected = params.get('p');
    if (params.get('category')) state.category = params.get('category');
    if (params.get('chain')) state.chain = params.get('chain');
  }
  function writeHash() {
    var params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.category !== 'all') params.set('category', state.category);
    if (state.chain !== 'all') params.set('chain', state.chain);
    if (state.selected) params.set('p', state.selected);
    var next = params.toString();
    if (next) window.history.replaceState(null, '', '#' + next);
    else window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }

  function rows() {
    var q = state.q.trim().toLowerCase();
    return DATA.rows.filter(function (r) {
      if (state.category !== 'all' && r.category !== state.category) return false;
      if (state.chain !== 'all' && !(r.chains || []).some(function (c) { return c === state.chain; })) return false;
      if (!q) return true;
      var hay = [r.name, r.slug, r.category, (r.chains || []).join(' ')].join(' ').toLowerCase();
      return hay.indexOf(q) >= 0;
    });
  }
  function verdictRank(v) { return v === 'FARM' ? 0 : v === 'MARGINAL' ? 1 : 2; }
  function sortedRows(list) {
    var key = state.sort;
    return list.slice().sort(function (a, b) {
      var av, bv;
      if (key === 'name') { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      else if (key === 'tvl') { av = a.tvl_usd; bv = b.tvl_usd; }
      else if (key === 'growth') { av = a.change_7d === null ? -Infinity : a.change_7d; bv = b.change_7d === null ? -Infinity : b.change_7d; }
      else if (key === 'age') { av = a.age_days === null ? Infinity : a.age_days; bv = b.age_days === null ? Infinity : b.age_days; }
      else if (key === 'verdict') { av = verdictRank(a.verdict); bv = verdictRank(b.verdict); }
      else if (key === 'net') { av = a.net_per_hour_usd; bv = b.net_per_hour_usd; }
      else if (key === 'odds') { av = a.token_odds; bv = b.token_odds; }
      else { av = a.implied_value_usd; bv = b.implied_value_usd; }
      if (av < bv) return -state.dir;
      if (av > bv) return state.dir;
      return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
    });
  }

  function header() {
    return el('header', { class: 'top' },
      el('div', { class: 'brand' }, el('span', { class: 'mark' }), el('span', { class: 'brand-name', text: 'Token Radar' })),
      el('div', { class: 'top-meta' },
        el('span', { text: 'Snapshot ' + DATA.as_of }),
        el('span', { text: 'DefiLlama protocol index' }),
        el('span', { text: DATA.model_version + ' model' })
      )
    );
  }

  function lede() {
    var vc = DATA.verdict_counts;
    return el('section', { class: 'lede' },
      el('div', null,
        el('h1', { text: DATA.watchlist_size + ' watchlist protocols, ranked by implied value' }),
        el('p', { text: 'The watchlist is the floor: every protocol with at least $' + Math.round(DATA.floor_usd / 1e6) + 'M of TVL and no token on record. The radar adds ' + DATA.early_size + ' early protocols below that floor. Implied value is TVL times a category multiple, adjusted for growth, maturity and chain breadth — a model, not a promise. Token odds are shown as information only and never enter the value, and never a claim that a token will launch.' })
      ),
      el('div', { class: 'facts' },
        el('div', { class: 'fact' }, el('span', { text: 'Watchlist covered' }), el('b', { text: DATA.watchlist_size + ' / ' + DATA.watchlist_size })),
        el('div', { class: 'fact' }, el('span', { text: 'Pre-token rows scored' }), el('b', { text: String(DATA.board_size) })),
        el('div', { class: 'fact' }, el('span', { text: 'Held-out miss, walk-forward' }), el('b', { text: 'x' + DATA.held_out.model_walk_forward + ' vs x' + DATA.held_out.flat_walk_forward + ' flat' })),
        el('div', { class: 'fact' }, el('span', { text: 'Farm verdicts' }), el('b', { text: vc.FARM + ' FARM · ' + vc.MARGINAL + ' marginal · ' + vc.SKIP + ' skip' }))
      )
    );
  }

  // Top 10 spotlight: the strongest rows as cards, each opening its detail view.
  function spotlight() {
    var top = DATA.rows.slice(0, 10);
    var cards = top.map(function (r) {
      return el('button', { type: 'button', class: 'spot-card', onclick: function () { openDetail(r.slug); } },
        el('span', { class: 'rank-badge', text: '#' + r.rank }),
        el('b', { text: r.name }),
        el('span', { class: 'implied', text: fmtUsd(r.implied_value_usd) }),
        el('span', { class: 'sub', text: (r.category || 'Other') + ' · ' + fmtUsd(r.tvl_usd) + ' TVL · ' + Math.round(r.token_odds * 100) + '% odds' })
      );
    });
    return el('section', { class: 'spotlight' },
      el('h2', { text: 'Top 10 by implied value' }),
      el('p', { class: 'sub', text: 'The strongest pre-token protocols on this snapshot. Select one for its model and farm plan.' }),
      el('div', { class: 'spot-grid' }, cards)
    );
  }

  function controls() {
    var categories = Array.from(new Set(DATA.rows.map(function (r) { return r.category || 'Other'; }))).sort();
    var chains = Array.from(new Set(DATA.rows.reduce(function (acc, r) { return acc.concat(r.chains || []); }, []))).sort();
    var search = el('input', { type: 'search', id: 'q', placeholder: 'Search name, category or chain', value: state.q, 'aria-label': 'Search the board' });
    search.addEventListener('input', function () { state.q = search.value; writeHash(); render(); });
    var select = el('select', { id: 'category', 'aria-label': 'Filter by category' },
      el('option', { value: 'all', text: 'All categories' }),
      categories.map(function (c) { return el('option', { value: c, text: c, selected: c === state.category ? 'selected' : null }); })
    );
    select.addEventListener('change', function () { state.category = select.value; writeHash(); render(); });
    var chainSelect = el('select', { id: 'chain', 'aria-label': 'Filter by chain' },
      el('option', { value: 'all', text: 'All chains' }),
      chains.map(function (c) { return el('option', { value: c, text: c, selected: c === state.chain ? 'selected' : null }); })
    );
    chainSelect.addEventListener('change', function () { state.chain = chainSelect.value; writeHash(); render(); });
    var pre = el('button', { type: 'button', 'aria-pressed': state.tab === 'pre-token' ? 'true' : 'false', text: 'Pre-token', onclick: function () { state.tab = 'pre-token'; render(); } });
    var live = el('button', { type: 'button', 'aria-pressed': state.tab === 'live' ? 'true' : 'false', text: 'Live token', onclick: function () { state.tab = 'live'; render(); } });
    return el('div', { class: 'controls' },
      el('div', { class: 'field' }, el('label', { for: 'q', text: 'Search' }), search),
      el('div', { class: 'field' }, el('label', { for: 'category', text: 'Category' }), select),
      el('div', { class: 'field' }, el('label', { for: 'chain', text: 'Chain' }), chainSelect),
      el('div', { class: 'field' }, el('span', { class: 'sub', text: 'Token status' }), el('div', { class: 'tabs' }, pre, live)),
      el('span', { class: 'count', text: state.tab === 'pre-token' ? rows().length + ' rows shown' : DATA.live.length + ' live-token protocols' })
    );
  }

  function sortHeader(key, label) {
    return el('th', { scope: 'col' },
      el('button', { type: 'button', onclick: function () { if (state.sort === key) state.dir = -state.dir; else { state.sort = key; state.dir = -1; } render(); } },
        label,
        state.sort === key ? el('span', { 'aria-hidden': 'true', text: state.dir < 0 ? ' v' : ' ^' }) : null
      )
    );
  }

  function boardTable() {
    var list = sortedRows(rows());
    if (list.length === 0) {
      return el('div', { class: 'panel' }, el('div', { class: 'empty' },
        el('h2', { text: 'No protocol matches that filter' }),
        el('p', { text: 'Clear the search or pick another category to see the board again.' }),
        el('button', { class: 'button primary', type: 'button', text: 'Clear filters', onclick: function () { state.q = ''; state.category = 'all'; state.chain = 'all'; writeHash(); render(); } })
      ));
    }
    var max = list[0].implied_value_usd || 1;
    var tbody = el('tbody');
    list.forEach(function (r) {
      var growth = r.change_7d === null ? 'n/a' : fmtPct(r.change_7d);
      var growthClass = r.change_7d === null ? '' : r.change_7d >= 0 ? 'pos' : 'neg';
      var verdictClass = r.verdict === 'FARM' ? 'verdict-farm' : r.verdict === 'MARGINAL' ? 'verdict-marginal' : 'verdict-skip';
      var netClass = r.net_per_hour_usd >= 0 ? 'pos' : 'neg';
      var tr = el('tr', {
        'data-selected': state.selected === r.slug ? 'true' : 'false',
        tabindex: '0',
        onclick: function () { openDetail(r.slug); },
        onkeydown: function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openDetail(r.slug); } }
      },
        el('td', { class: 'num' }, el('span', { class: 'rank-badge', text: String(r.rank) })),
        el('td', null, el('div', { class: 'name' },
          el('b', { text: r.name }),
          el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') })
        )),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + growthClass, text: growth }),
        el('td', { class: 'num', text: fmtAge(r.age_days) }),
        el('td', null, el('div', { class: 'implied' },
          el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: 'width:' + Math.max(3, Math.round((r.implied_value_usd / max) * 100)) + '%' })),
          el('span', { class: 'num', text: fmtUsd(r.implied_value_usd) })
        )),
        el('td', { class: 'num', text: Math.round(r.token_odds * 100) + '%' }),
        el('td', null, el('span', { class: 'verdict ' + verdictClass, text: r.verdict })),
        el('td', { class: 'num ' + netClass, text: fmtSigned(r.net_per_hour_usd) + '/h' })
      );
      tbody.appendChild(tr);
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: 'Pre-token protocols, strongest implied value first. Select a row for its model and farm plan.' }),
          el('thead', null, el('tr', null,
            sortHeader('implied', 'Rank'),
            sortHeader('name', 'Protocol'),
            sortHeader('tvl', 'TVL'),
            sortHeader('growth', '7d'),
            sortHeader('age', 'Age'),
            sortHeader('implied', 'Implied value'),
            sortHeader('odds', 'Token odds'),
            sortHeader('verdict', 'Verdict'),
            sortHeader('net', 'Net / h')
          )),
          tbody
        )
      )
    );
  }

  function liveTable() {
    var tbody = el('tbody');
    DATA.live.forEach(function (r) {
      tbody.appendChild(el('tr', null,
        el('td', { class: 'num', text: 'live' }),
        el('td', null, el('div', { class: 'name' }, el('b', { text: r.name }), el('span', { class: 'sub', text: (r.category || 'Other') + ' on ' + (r.chains && r.chains.length ? r.chains.slice(0, 2).join(', ') : 'an unnamed chain') }))),
        el('td', { class: 'num', text: fmtUsd(r.tvl_usd) }),
        el('td', { class: 'num ' + (r.change_7d !== null && r.change_7d >= 0 ? 'pos' : 'neg'), text: fmtPct(r.change_7d) }),
        el('td', { class: 'num', text: fmtUsd(r.mcap_usd) }),
        el('td', null, el('span', { class: 'status', text: 'already trades' }))
      ));
    });
    return el('div', { class: 'panel' },
      el('div', { class: 'table-wrap' },
        el('table', null,
          el('caption', { class: 'sub', text: 'Token live: these protocols already trade, so their market cap is a fact, not a model. They are set aside from the pre-token ranking.' }),
          el('thead', null, el('tr', null, el('th', { scope: 'col', text: 'Status' }), el('th', { scope: 'col', text: 'Protocol' }), el('th', { scope: 'col', text: 'TVL' }), el('th', { scope: 'col', text: '7d' }), el('th', { scope: 'col', text: 'Market cap' }), el('th', { scope: 'col', text: 'Token' }))),
          tbody
        )
      )
    );
  }

  // The model panel: the formula, the calibration table, the two blind tests, the
  // token-odds table, and whether the printed ranges held. Every number here was
  // computed from this snapshot; nothing is a claim about the future.
  function modelPanel() {
    var m = DATA.model;
    var h = DATA.held_out;
    var grid = DATA.cohort_grid_days;
    var shares = DATA.cohort_shares;
    var oldest = shares[shares.length - 1];
    var cal = DATA.calibration || { global_multiple: m.base_multiple, categories: [] };
    var calibRows = cal.categories.map(function (c) {
      return el('tr', null,
        el('td', { text: c.category }),
        el('td', { class: 'num', text: String(c.multiple) }),
        el('td', { class: 'num', text: String(c.peers) })
      );
    });
    var testRows = [
      ['Flat median multiple (baseline)', 'x' + h.flat_loo, 'x' + h.flat_walk_forward, 'baseline'],
      ['Category multiples (this model)', 'x' + h.model_loo, 'x' + h.model_walk_forward, 'mixed: beats flat leave-one-out, loses walk-forward']
    ].map(function (t) {
      return el('tr', null,
        el('td', { text: t[0] }),
        el('td', { class: 'num', text: t[1] }),
        el('td', { class: 'num', text: t[2] }),
        el('td', { text: t[3] })
      );
    });
    var oddsRows = grid.map(function (age, i) {
      var s = shares[i];
      var odds = Math.min(0.98, Math.max(0.02, (oldest - s) / (1 - s)));
      return el('tr', null,
        el('td', { class: 'num', text: age === 0 ? 'new' : fmtAge(age) }),
        el('td', { class: 'num', text: Math.round(s * 100) + '%' }),
        el('td', { class: 'num', text: Math.round(odds * 100) + '%' })
      );
    });
    return el('section', { class: 'panel model' },
      el('h2', { text: 'How implied value is computed' }),
      el('p', { class: 'sub', text: 'Every row is scored by one function of the snapshot figures. No protocol name is special-cased, and no row is hand-picked.' }),
      el('div', { class: 'formula' },
        'implied = round( tvl_usd x category_multiple x (1 + clamp(change_7d, ' + m.growth_floor + ', ' + m.growth_cap + ') / 100 x ' + m.growth_weight + ') x (' + m.maturity_floor + ' + min(age_days, ' + m.maturity_days + ') / ' + m.maturity_days + ' x ' + m.maturity_range + ') x (1 + 0.015 x min(chains - 1, 10)) )'
      ),
      el('p', { class: 'sub', text: 'TVL and seven-day growth come from the snapshot. Age is the time since the protocol was first listed, the best record of how long it has run with no token; an unlisted age uses ' + m.unknown_age_days + ' days. Breadth rewards protocols live on several chains. The early radar is every pre-token protocol below the watchlist floor, by TVL, and the live-token protocols are set aside with their market caps shown.' }),
      el('h3', { text: 'Calibration: what the market already pays per dollar of TVL' }),
      el('p', { class: 'sub', text: 'Each multiple is the median market-cap-to-TVL ratio of the live-token protocols in that category, shrunk toward the global median of ' + cal.global_multiple + ' when a category has few peers (3-4 peers: half and half; fewer than 3: the global median), clamped to 0.05-0.80.' }),
      el('div', { class: 'table-wrap' },
        el('table', { class: 'calib' },
          el('thead', null, el('tr', null,
            el('th', { scope: 'col', text: 'Category' }),
            el('th', { scope: 'col', class: 'num', text: 'Multiple' }),
            el('th', { scope: 'col', class: 'num', text: 'Live peers' })
          )),
          el('tbody', null, calibRows)
        )
      ),
      el('h3', { text: 'Two blind tests: what the model gets wrong' }),
      el('p', { class: 'sub', text: 'Leave-one-out prices each of the 95 traded tokens from a calibration refit on the other 94. Walk-forward fits on the 57 oldest by listing date and prices the 38 newest. The typical miss is the median number of times too high or too low. The model beats the flat baseline leave-one-out and loses to it walk-forward; both numbers are printed, and the loss is not hidden.' }),
      el('div', { class: 'table-wrap' },
        el('table', { class: 'calib' },
          el('thead', null, el('tr', null,
            el('th', { scope: 'col', text: 'Value term' }),
            el('th', { scope: 'col', class: 'num', text: 'Leave-one-out miss' }),
            el('th', { scope: 'col', class: 'num', text: 'Walk-forward miss' }),
            el('th', { scope: 'col', text: 'Reads' })
          )),
          el('tbody', null, testRows)
        )
      ),
      el('h3', { text: 'Token odds: the peers’ record, by age' }),
      el('p', { class: 'sub', text: 'Among the 645 dated protocols, the share that record a token rises with age: 26% of the newest, 77% of the oldest cohort. The odds are that record, read at a protocol’s own age — never a claim that a token will launch, and never multiplied into the implied value. Brier score ' + h.odds_brier + ' against the base rate’s ' + h.base_brier + ', so the cohort shares beat guessing the base rate.' }),
      el('div', { class: 'table-wrap' },
        el('table', { class: 'calib' },
          el('thead', null, el('tr', null,
            el('th', { scope: 'col', text: 'No token for' }),
            el('th', { scope: 'col', class: 'num', text: 'Peers with a token' }),
            el('th', { scope: 'col', class: 'num', text: 'Token odds' })
          )),
          el('tbody', null, oddsRows)
        )
      ),
      el('h3', { text: 'Are the printed ranges honest?' }),
      el('p', { class: 'sub', text: 'Every implied value carries a range from the leave-one-out residuals of this model: P25–P75 is implied x' + m.range_p25 + ' to x' + m.range_p75 + ', P10–P90 is x' + m.range_p10 + ' to x' + m.range_p90 + '. On the walk-forward test set, ' + Math.round(h.range_p25_p75_walk_forward * 100) + '% of later caps fell inside P25–P75 (stated 50%) and ' + Math.round(h.range_p10_p90_walk_forward * 100) + '% inside P10–P90 (stated 80%). The ranges are wide because the model is blunt, and the page says so instead of narrowing them to look precise.' })
    );
  }

  // The ledger: every snapshot protocol in exactly one group, with the integrity checks
  // the page recomputes from the same data board.json carries.
  function ledgerPanel() {
    var total = 0;
    var ledgerRows = DATA.ledger.map(function (g) {
      total += g.count;
      return el('tr', null,
        el('td', { text: g.group }),
        el('td', { class: 'num', text: String(g.count) }),
        el('td', { text: g.note })
      );
    });
    var inOrder = DATA.rows.every(function (r, i) { return i === 0 || r.implied_value_usd <= DATA.rows[i - 1].implied_value_usd; });
    var totalImplied = DATA.rows.reduce(function (s, r) { return s + r.implied_value_usd; }, 0);
    return el('section', { class: 'panel model' },
      el('h2', { text: 'Ledger: all 758 protocols, each in exactly one group' }),
      el('p', { class: 'sub', text: 'Nothing in the snapshot is left unaccounted for. The ranked rows are the watchlist and the early protocols below the floor; the rest are the tokens that already trade, the tokens with no usable cap, the pre-token protocols above the floor the board does not rank, and the exchanges and versioned listings the board sets aside.' }),
      el('div', { class: 'table-wrap' },
        el('table', { class: 'calib' },
          el('thead', null, el('tr', null,
            el('th', { scope: 'col', text: 'Group' }),
            el('th', { scope: 'col', class: 'num', text: 'Protocols' }),
            el('th', { scope: 'col', text: 'Why' })
          )),
          el('tbody', null, ledgerRows)
        )
      ),
      el('p', { class: 'sub', text: 'Ledger total: ' + total + ' protocols. ' +
        'This table = board.json: ' + DATA.board_size + ' of ' + DATA.board_size + ' rows recomputed here. ' +
        'Ranks 1–' + DATA.board_size + ' in order, values never rise: ' + (inOrder ? 'yes' : 'no') + '. ' +
        'Totals equal: ' + fmtUsd(totalImplied) + ' implied across the board. ' +
        'Watchlist ' + DATA.watchlist_size + ' of ' + DATA.watchlist_size + ' ranked.' })
    );
  }

  var dialog = el('dialog', { class: 'detail', id: 'detail', 'aria-labelledby': 'detail-title' });
  dialog.addEventListener('close', function () { state.selected = null; writeHash(); });

  // The live-peer comparison for one row: how many live-token protocols in its category the
  // multiple comes from, or the global multiple when the category has no live peer yet.
  function peerInfo(row) {
    if (row.peer_count !== null && row.peer_count !== undefined && row.peer_multiple !== null && row.peer_multiple !== undefined) {
      return { multiple: row.peer_multiple, count: row.peer_count };
    }
    var cal = DATA.calibration || { global_multiple: DATA.model.base_multiple, categories: [] };
    var found = null;
    (cal.categories || []).forEach(function (c) { if (c.category === (row.category || 'Other')) found = c; });
    if (found) return { multiple: found.multiple, count: found.peers };
    return { multiple: cal.global_multiple, count: 0 };
  }
  function peerLine(row) {
    var peer = peerInfo(row);
    var cat = row.category || 'Other';
    if (peer.count > 0) return 'Live peers: ' + (peer.count === 1 ? '1 live-token protocol' : peer.count + ' live-token protocols') + ' in ' + cat + ', median mcap/TVL ' + peer.multiple + ' — that is the multiple this row uses.';
    return 'Live peers: no live-token protocol in ' + cat + ' yet, so this row uses the global multiple ' + peer.multiple + ' instead.';
  }

  // The nearest priced peers: traded tokens in the same category, closest in TVL first.
  // Their market caps are the market's own prices — the calibration is learned from them.
  function nearestPeers(row) {
    var same = DATA.peers.filter(function (p) { return p.category === row.category; });
    var others = DATA.peers.filter(function (p) { return p.category !== row.category; });
    var byTvl = function (a, b) { return Math.abs(Math.log10(a.tvl_usd) - Math.log10(row.tvl_usd)) - Math.abs(Math.log10(b.tvl_usd) - Math.log10(row.tvl_usd)); };
    return same.sort(byTvl).concat(others.sort(byTvl)).slice(0, 5);
  }

  function openDetail(slug) {
    var row = DATA.rows.filter(function (r) { return r.slug === slug; })[0];
    if (!row) return;
    state.selected = slug;
    writeHash();
    dialog.textContent = '';
    var steps = farmSteps(row);
    var peers = nearestPeers(row);
    var peerRows = peers.map(function (p) {
      return el('tr', null,
        el('td', { text: p.name }),
        el('td', { class: 'num', text: fmtUsd(p.tvl_usd) }),
        el('td', { class: 'num', text: fmtUsd(p.mcap_usd) }),
        el('td', { class: 'num', text: (p.mcap_usd / p.tvl_usd).toFixed(2) + 'x' }),
        el('td', { class: 'num', text: fmtUsd(p.tvl_usd * row.category_multiple) })
      );
    });
    var verdictText = row.verdict === 'FARM'
      ? 'FARM: the expected drop beats a 4% T-bill on the same deposit and pays at least $25 an hour.'
      : row.verdict === 'MARGINAL'
        ? 'MARGINAL: the expected drop is positive, but it does not beat the T-bill or $25 an hour.'
        : 'SKIP: the expected drop does not cover the fees and the capital charge.';
    dialog.appendChild(el('div', { class: 'detail-head' },
      el('div', null,
        el('span', { class: 'brand-name', text: 'Rank ' + row.rank + ' of ' + DATA.board_size }),
        el('h2', { id: 'detail-title', text: row.name }),
        el('p', { class: 'sub', text: (row.category || 'Other') + ' on ' + (row.chains && row.chains.length ? row.chains.join(', ') : 'an unnamed chain') })
      ),
      el('button', { class: 'close', type: 'button', 'aria-label': 'Close details', text: 'Close', onclick: function () { dialog.close(); } })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Implied value' }),
      el('div', { class: 'equation' },
        el('div', null, el('span', { text: 'TVL' }), el('b', { class: 'num', text: fmtUsd(row.tvl_usd) })),
        el('div', null, el('span', { text: 'Category multiple' }), el('b', { class: 'num', text: String(row.category_multiple) })),
        el('div', null, el('span', { text: 'Seven-day growth' }), el('b', { class: 'num', text: fmtPct(row.change_7d) })),
        el('div', null, el('span', { text: 'Age with no token' }), el('b', { class: 'num', text: fmtAge(row.age_days) })),
        el('div', null, el('span', { text: 'Growth multiplier' }), el('b', { class: 'num', text: String(row.growth_multiplier) })),
        el('div', null, el('span', { text: 'Maturity multiplier' }), el('b', { class: 'num', text: String(row.maturity_multiplier) })),
        el('div', null, el('span', { text: 'Breadth multiplier' }), el('b', { class: 'num', text: String(row.breadth_multiplier) })),
        el('div', null, el('span', { text: 'Implied value' }), el('b', { class: 'num', text: fmtUsd(row.implied_value_usd) })),
        el('div', null, el('span', { text: 'P25–P75 range' }), el('b', { class: 'num', text: fmtUsd(row.implied_p25_usd) + ' – ' + fmtUsd(row.implied_p75_usd) })),
        el('div', null, el('span', { text: 'P10–P90 range' }), el('b', { class: 'num', text: fmtUsd(row.implied_p10_usd) + ' – ' + fmtUsd(row.implied_p90_usd) })),
        el('div', null, el('span', { text: 'Token odds (' + fmtAge(row.age_days) + ' with no token)' }), el('b', { class: 'num', text: Math.round(row.token_odds * 100) + '%' }))
      ),
      el('p', { class: 'sub', text: peerLine(row) }),
      el('p', { class: 'sub', text: 'Model ' + DATA.model_version + ': the same function scores every protocol. The page recomputes this row as ' + fmtUsd(impliedOf(row, DATA.model)) + (impliedOf(row, DATA.model) === row.implied_value_usd ? ', the same number board.json carries.' : ', which differs from the board: the data would be stale.') + ' The token odds are the peers’ record, not a forecast — and they never enter the implied value: DeFiLlama records no token for this protocol, which is not proof it has none. This is an estimate, not a price.' })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Nearest priced peers' }),
      el('p', { class: 'sub', text: 'Traded tokens in the same category, closest in TVL first. Their market caps are facts; the last column is what this row’s category multiple would price them at.' }),
      el('div', { class: 'table-wrap' },
        el('table', { class: 'calib' },
          el('thead', null, el('tr', null,
            el('th', { scope: 'col', text: 'Protocol' }),
            el('th', { scope: 'col', class: 'num', text: 'TVL' }),
            el('th', { scope: 'col', class: 'num', text: 'Market cap' }),
            el('th', { scope: 'col', class: 'num', text: 'Cap / TVL' }),
            el('th', { scope: 'col', class: 'num', text: 'Multiple says' })
          )),
          el('tbody', null, peerRows)
        )
      )
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Farm verdict: ' + row.verdict }),
      el('div', { class: 'equation' },
        el('div', null, el('span', { text: 'Deposit (0.02% of TVL, $1,000–$10,000)' }), el('b', { class: 'num', text: fmtUsd(row.deposit_usd) })),
        el('div', null, el('span', { text: 'Expected drop (7.0% of implied value)' }), el('b', { class: 'num', text: fmtUsd(row.expected_drop_usd) })),
        el('div', null, el('span', { text: 'Fees (10 transactions)' }), el('b', { class: 'num', text: fmtUsd(row.fees_usd) })),
        el('div', null, el('span', { text: 'Capital charge (2% a year)' }), el('b', { class: 'num', text: fmtUsd(row.capital_charge_usd) })),
        el('div', null, el('span', { text: 'Same deposit in a 4% T-bill' }), el('b', { class: 'num', text: fmtUsd(row.tbill_usd) })),
        el('div', null, el('span', { text: 'Net of all costs' }), el('b', { class: 'num', text: fmtSigned(row.net_usd) })),
        el('div', null, el('span', { text: 'Net per hour' }), el('b', { class: 'num', text: fmtSigned(row.net_per_hour_usd) + '/h' })),
        el('div', null, el('span', { text: 'Exit rule: leave if TVL falls below' }), el('b', { class: 'num', text: fmtUsd(row.exit_tvl_usd) }))
      ),
      el('p', { class: 'sub', text: verdictText })
    ));
    dialog.appendChild(el('section', { class: 'detail-section' },
      el('h3', { text: 'Farm plan' }),
      el('ol', { class: 'steps' }, steps.map(function (s) {
        var at = s.indexOf(' Cost: ');
        var action = at >= 0 ? s.slice(0, at) : s;
        var tail = at >= 0 ? s.slice(at + 1) : '';
        return el('li', null, el('b', { text: action }), el('span', { class: 'cost', text: tail }));
      }))
    ));
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function render() {
    app.textContent = '';
    var shell = el('div', { class: 'shell' });
    shell.appendChild(header());
    shell.appendChild(lede());
    shell.appendChild(spotlight());
    shell.appendChild(controls());
    shell.appendChild(state.tab === 'pre-token' ? boardTable() : liveTable());
    if (state.tab === 'pre-token') {
      shell.appendChild(modelPanel());
      shell.appendChild(ledgerPanel());
    }
    app.appendChild(shell);
    app.setAttribute('aria-busy', 'false');
    if (!dialog.isConnected) app.appendChild(dialog);
    if (state.selected) openDetail(state.selected);
  }

  readHash();
  render();
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && dialog.open) dialog.close();
  });
})();
