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
  const READ_ONLY = 'This is a read-only demo with sample data. Nothing you do here is saved.';

  // The clock: the time of the export, moving on from there.
  const RealDate = Date;
  const offset = frozen - RealDate.now();
  class DemoDate extends RealDate {
    constructor(...args) { if (args.length) super(...args); else super(RealDate.now() + offset); }
    static now() { return RealDate.now() + offset; }
  }
  window.Date = DemoDate;

  const bundle = fetch(prefix + 'api.json').then((r) => r.json());
  const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
  const realFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' ? input : input.url, location.href);
    const method = (init.method || (typeof input === 'object' && input.method) || 'GET').toUpperCase();
    if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return realFetch(input, init);
    if (method !== 'GET') { notice(READ_ONLY); return json(403, { detail: READ_ONLY }); }
    const answers = await bundle;
    const key = url.pathname + url.search;
    if (!(key in answers)) return json(404, { detail: 'Not part of the demo.' });
    const answer = answers[key];
    return answer && answer.__status ? json(answer.__status, answer.body) : json(200, answer);
  };

  // Links to the pages the demo has go to their copy; the rest stay closed.
  document.addEventListener('click', (e) => {
    const a = e.target.closest && e.target.closest('a[href^="/"]');
    if (!a || a.getAttribute('href').startsWith(prefix)) return;
    const url = new URL(a.href);
    e.preventDefault();
    if (url.pathname in pages) location.href = prefix + pages[url.pathname] + url.hash;
    else notice('That page is not part of the demo. Install CashPilotClub to use it.');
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
    bar.innerHTML = '<strong>Demo, sample data.</strong> <span>Every box, balance and payout here is invented. Nothing you do is saved.</span> <a href="/download/">Get CashPilotClub</a>';
    document.body.prepend(bar);
  });
})();
