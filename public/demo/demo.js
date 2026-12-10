// Demo of the CashPilotClub dashboard, with invented sample data.
// Made by scripts/ui_demo_export.mjs in GeiserX/CashPilot. It answers the
// app's API calls from api.json, refuses every write, and keeps the clock at
// the time of the export so the sample data does not age.
(() => {
  'use strict';
  const me = document.currentScript;
  const prefix = me.dataset.prefix;
  const frozen = Number(me.dataset.now);
  const pages = { '/': '', '/fleet': 'fleet/', '/catalog': 'catalog/' };
  const READ_ONLY = 'This is a read-only demo with sample data. Changes to the sample data are not saved.';

  // The clock: the time of the export, moving on from there.
  const RealDate = Date;
  const offset = frozen - RealDate.now();
  class DemoDate extends RealDate {
    constructor(...args) { if (args.length) super(...args); else super(RealDate.now() + offset); }
    static now() { return RealDate.now() + offset; }
  }
  window.Date = DemoDate;

  // One shared read of the bundle; a failed one is forgotten so the next call retries.
  let bundle = null;
  const answers = () => bundle || (bundle = fetch(prefix + 'api.json')
    .then((r) => { if (!r.ok) throw new Error('api.json: HTTP ' + r.status); return r.json(); })
    .catch((e) => { bundle = null; throw e; }));
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    const method = (init.method || (typeof input === 'object' && input.method) || 'GET').toUpperCase();
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return realFetch(input, init);
    if (method !== 'GET') { notice(READ_ONLY); return json(403, { detail: READ_ONLY }); }
    let all;
    try { all = await answers(); } catch { return json(503, { detail: 'The demo data did not load. Try again.' }); }
    let key = url.pathname + url.search;
    // A usage view asked for before a box is picked shows the box the 7-day view starts on.
    if (!(key in all) && url.pathname === '/api/usage' && !url.searchParams.has('worker_id')) {
      const start = all['/api/usage?days=7'];
      if (start && start.worker_id != null) { url.searchParams.set('worker_id', start.worker_id); key = url.pathname + url.search; }
    }
    if (!(key in all)) return json(404, { detail: 'Not part of the demo.' });
    const answer = all[key];
    return answer && answer.__status ? json(answer.__status, answer.body) : json(200, answer);
  };

  // The app's own pages: the three the demo has go to their copy, the rest
  // stay closed. Any other link (the site's own pages) works as usual.
  const closed = ['/setup', '/payouts', '/activity', '/settings', '/import', '/login', '/logout', '/onboarding', '/register'];
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="/"]');
    if (!a || a.getAttribute('href').startsWith(prefix)) return;
    const url = new URL(a.href);
    if (url.pathname in pages) { e.preventDefault(); location.href = prefix + pages[url.pathname] + url.hash; }
    else if (closed.some((p) => url.pathname === p || url.pathname.startsWith(p + '/'))) {
      e.preventDefault();
      notice('That page is not part of the demo. Install CashPilotClub to use it.');
    }
  }, true);
  document.addEventListener('submit', (e) => { e.preventDefault(); notice(READ_ONLY); }, true);

  let timer;
  function notice(text) {
    let el = document.getElementById('demo-notice');
    if (!el) {
      el = document.createElement('div');
      el.id = 'demo-notice';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => el.classList.remove('show'), 4000);
  }

  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div');
    bar.id = 'demo-bar';
    bar.innerHTML = '<strong>Demo, sample data.</strong> <span>Every box, balance and payout here is invented. Changes to the sample data are not saved.</span> <a href="/download/">Get CashPilotClub</a>';
    document.body.prepend(bar);
  });
})();
