/* Chauffeur app: today, job offer, the trip (one button, always the next step), name sign, extras, chat, earnings, documents.
   Follows Daniel Tan. Everything he taps changes the shared live store, so the guest and the office see it. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, h, useState, useEffect, useRef } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const ME = 'daniel';
  const me = TX.chauffeur(ME);
  const G = TX.GOLDEN;

  EM.seed('online', true);
  EM.seed('stopsDone', {});
  EM.seed('checks', {});
  EM.seed('langs', me.langs.slice());

  /* ---------------------------------------------------------------- helpers */
  const mine = (s) => s.bookings.filter((b) => b.chauffeur === ME && b.stage !== 'cancelled').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const offers = (s) => s.bookings.filter((b) => b.offerTo === ME && b.stage === 'offered');
  const LIVE = ['on_way', 'waiting', 'met', 'in_progress'];
  const place = (b) => (b.kind === 'airport' ? 'Changi ' + b.flight.terminal : b.from.name);
  const pickupAt = (b) => (b.kind === 'airport' && b.flight ? b.flight.est || b.time : b.time);
  const seats = (b) => Object.entries(b.addons || {}).filter(([k, n]) => n && /seat|booster/.test(k)).map(([k, n]) => n + ' ' + TX.addon(k).name.toLowerCase()).join(', ');
  const NOTES = {
    'Marina Grove Hotel': 'Use the main porch on Raffles Boulevard. The doorman takes the bags. Coaches go to the side bay.',
    'Orchard Lane Hotel': 'Low porch, 2.1 m. Vans stop on Orchard Link and walk the guests in.',
    'Harbour View Suites': 'Drop at Tower 2, not the mall entrance.',
    'Sentosa Palm Resort': 'Tell the island gate "hotel guest" so the entry fee is waived.',
  };
  const Head = ({ title, sub, right }) => html`<header class="scr-top" style="padding:12px 20px 14px;align-items:center"><span class="col gap-2 grow" style="min-width:0"><h1 class="sora" style="font-size:24px;line-height:30px;font-weight:700;letter-spacing:-0.02em">${title}</h1>${sub && html`<span class="small muted">${sub}</span>`}</span>${right}</header>`;
  const Row = ({ icon, title, sub, right, tone }) => html`<div class="row gap-12" style="padding:10px 0"><span style=${'width:36px;height:36px;border-radius:10px;flex:none;display:flex;align-items:center;justify-content:center;background:' + (tone === 'ok' ? 'var(--ok-bg)' : tone === 'warn' ? 'var(--warn-bg)' : 'var(--paper-alt)') + ';color:' + (tone === 'ok' ? 'var(--ok)' : tone === 'warn' ? 'var(--warn)' : 'var(--ink)')}>${EM.icon(icon, 18)}</span><span class="col gap-2 grow" style="min-width:0"><span class="small strong" style="font-size:14px">${title}</span>${sub && html`<span class="tiny muted">${sub}</span>`}</span>${right}</div>`;
  const nav = (b, to) => html`<div class="row gap-8"><button type="button" class="btn btn-secondary btn-sm grow" onClick=${() => EM.toast('Opening Google Maps to ' + to, { tone: 'info' })}>${EM.icon('navigation', 16)}Google Maps</button><button type="button" class="btn btn-secondary btn-sm grow" onClick=${() => EM.toast('Opening Waze to ' + to, { tone: 'info' })}>${EM.icon('navigation', 16)}Waze</button></div>`;

  /* ---------------------------------------------------------------- today */
  function JobLine({ b, last }) {
    const st = TX.stage(b);
    return html`<a href=${'#/trip/' + b.id} class="row gap-14" style="color:inherit;align-items:stretch">
      <span class="col" style="width:44px;flex:none;padding-top:14px"><span class="sora tnum" style="font-size:15px;font-weight:700">${pickupAt(b)}</span></span>
      <span class="col" style="align-items:center;width:12px;flex:none"><span style=${'width:11px;height:11px;border-radius:9px;margin-top:18px;flex:none;border:2.5px solid ' + (b.stage === 'done' ? '#BDBDBD' : LIVE.includes(b.stage) ? 'var(--red)' : 'var(--ink)') + ';background:' + (LIVE.includes(b.stage) ? 'var(--red)' : '#fff')}></span>${!last && html`<span class="grow" style="width:2px;background:var(--line);margin-top:4px"></span>`}</span>
      <span class="col gap-4 grow" style="min-width:0;padding:12px 0 16px"><span class="row between gap-8"><span class="small strong ellipsis" style=${'font-size:14px;' + (b.stage === 'done' ? 'color:var(--ink-soft)' : '')}>${b.title} · ${TX.guestName(b)}</span><span class="small strong tnum">${fmt.money(TX.payOf(b), { dp: 0 })}</span></span>
        <span class="tiny muted ellipsis">${b.kind === 'tour' ? b.stops.map((x) => TX.stop(x).name.replace(' and lunch', '')).join(', ') : place(b) + ' to ' + b.to.name}</span>
        ${b.stage === 'done' ? html`<span class="tiny" style="color:var(--ok);font-weight:600">Completed${b.review ? ' · ' + b.review.stars + ' stars' : ''}</span>` : LIVE.includes(b.stage) ? html`<span><${EM.Pill} tone=${st.tone} live=${true}>${b.stage === 'on_way' ? 'On the way' : b.stage === 'waiting' ? 'Waiting for guests' : 'Guests on board'}</${EM.Pill}></span>` : null}</span>
    </a>`;
  }
  const NEXT_LABEL = { assigned: 'Open trip', on_way: 'Continue trip', waiting: 'Show the name sign', met: 'Continue to the hotel', in_progress: 'Continue the day' };
  function Today() {
    const s = EM.useStore();
    const today = mine(s).filter((b) => b.date === EM.TODAY);
    const off = offers(s);
    const now = fmt.toMins(EM.nowHM());
    const next = today.find((b) => LIVE.includes(b.stage)) || today.find((b) => b.stage === 'assigned');
    const tomorrow = mine(s).filter((b) => b.date === TX.day(1));
    const earned = EM.sum(today.filter((b) => b.stage === 'done'), (b) => TX.payOf(b) + ((b.review && b.review.tip) || 0));
    return html`<${EM.Screen} header=${html`<${Head} title=${'Hello, ' + me.first} sub=${fmt.date(EM.TODAY)} right=${html`<button type="button" class="row gap-8" aria-pressed=${s.online} style=${'height:40px;padding:0 14px;border-radius:999px;border:1.5px solid ' + (s.online ? 'var(--ok)' : 'var(--line)') + ';background:' + (s.online ? 'var(--ok-bg)' : '#fff') + ';color:' + (s.online ? 'var(--ok)' : 'var(--ink-soft)') + ';font-weight:600;font-size:13px'} onClick=${() => { EM.set((x) => { x.online = !x.online; }); }}><span style=${'width:8px;height:8px;border-radius:9px;background:currentColor'}></span>${s.online ? 'Taking jobs' : 'Not taking jobs'}</button>`} />`} tab="today">
      <div class="col gap-20">
        ${off.map((b) => html`<a key=${b.id} href=${'#/offer/' + b.id} class="col gap-12" style="color:inherit;background:#fff;border:2px solid var(--red);border-radius:18px;padding:16px">
          <span class="row between"><${EM.Pill} tone="danger" live=${true}>New job for you</${EM.Pill}><span class="tiny muted">${TX.whenLabel(b)}</span></span>
          <span class="row between gap-12"><span class="col gap-2"><span class="h3">${b.title} · ${TX.guestName(b)}</span><span class="tiny muted">${place(b)} to ${b.to.name}</span></span><span class="price-lg">${fmt.money(TX.payOf(b), { dp: 0 })}</span></span>
          <span class="btn btn-primary btn-block">See the job</span></a>`)}
        ${next && html`<section class="col gap-14" style="background:#1A1A1A;color:#fff;border-radius:20px;padding:18px" aria-label="Your current job">
          <span class="row between small"><span style="color:rgba(255,255,255,.7)">${LIVE.includes(next.stage) ? 'Now' : 'Next, in ' + fmt.dur(Math.max(0, fmt.toMins(pickupAt(next)) - now))}</span>${next.flight && next.kind === 'airport' ? html`<span class="row gap-6" style="color:rgba(255,255,255,.86)">${EM.icon('plane-landing', 15)}${next.flight.no} · ${next.flight.est || next.flight.sched}</span>` : null}</span>
          <span class="col gap-4"><span class="sora" style="font-size:21px;line-height:27px;font-weight:700;letter-spacing:-0.02em">${TX.guestName(next)}, ${TX.paxLabel(next)}</span><span class="small" style="color:rgba(255,255,255,.76)">${place(next)} to ${next.to.name}</span></span>
          <a class="btn btn-primary btn-block" href=${'#/trip/' + next.id}>${NEXT_LABEL[next.stage]}</a></section>`}
        <section class="col gap-4"><div class="row-b between"><h2 class="section-t">Today</h2><span class="small muted">${fmt.money(earned)} earned</span></div>
          ${today.length ? html`<div class="col">${today.map((b, i) => html`<${JobLine} key=${b.id} b=${b} last=${i === today.length - 1} />`)}</div>` : html`<${EM.Empty} icon="calendar" title="No jobs today yet" sub="New jobs show here with your pay before you accept." />`}</section>
        ${tomorrow.length > 0 && html`<section class="col gap-4"><h2 class="section-t">Tomorrow</h2><div class="col">${tomorrow.map((b, i) => html`<${JobLine} key=${b.id} b=${b} last=${i === tomorrow.length - 1} />`)}</div></section>`}
      </div></${EM.Screen}>`;
  }
  EM.screen('/today', Today, { code: 'D01', title: 'Today', flow: 'jobs' });

  /* ---------------------------------------------------------------- job offer */
  function Offer({ params }) {
    const s = EM.useStore();
    const b = s.bookings.find((x) => x.id === params.id);
    const open = b && b.stage === 'offered' && b.offerTo === ME;
    useEffect(() => { if (b && b.chauffeur === ME && !EM.embed) EM.go('/trip/' + b.id, { replace: true }); }, []);
    if (!b) return html`<${EM.Screen} title="Job" back="/today"><${EM.Empty} icon="briefcase" title="No job here" sub="New jobs open on this screen." /></${EM.Screen}>`;
    const decline = async () => { const why = await EM.confirm({ title: 'Decline this job?', input: { label: 'Reason', type: 'select', options: ['I have another job then', 'My car is in service', 'I am unwell', 'Too far from me'] }, confirmLabel: 'Decline', cancelLabel: 'Keep it' }); if (why) { TX.act.decline(b.id, why); EM.go('/today'); EM.toast('Job declined', { tone: 'info', sub: 'The office picks someone else. It does not affect your rating.' }); } };
    const fits = [[me.langs.includes(b.lang), 'Speaks ' + b.lang], [!b.guide || me.guide, b.guide ? 'Needs a licensed guide' : null], [true, 'Your ' + me.car.model + ' fits ' + (b.adults + b.children) + (b.bags ? ' and ' + b.bags + ' bags' : '')], [!!seats(b), seats(b) ? 'Bring ' + seats(b) : null]].filter((x) => x[0] && x[1]);
    return html`<${EM.Screen} title="New job" sub=${b.id} back="/today"
      footer=${open ? html`<div class="row gap-10"><button type="button" class="btn btn-secondary btn-lg" onClick=${decline}>Decline</button><button type="button" class="btn btn-primary btn-lg grow" onClick=${() => { TX.act.accept(b.id); EM.go('/trip/' + b.id, { replace: true }); EM.toast('Job accepted', { tone: 'success', sub: 'The guest now has your name, photo and plate' }); }}>Accept job</button></div>` : html`<a class="btn btn-secondary btn-lg btn-block" href="#/today">Back to today</a>`}>
      <div class="col gap-16">
        <section class="row between gap-12"><span class="col gap-2"><span class="small muted">You earn</span><span class="sora tnum" style="font-size:38px;line-height:44px;font-weight:700;letter-spacing:-0.03em">${fmt.money(TX.payOf(b))}</span><span class="tiny muted">Plus tips, and extras the guest approves</span></span>${open ? html`<${EM.Pill} tone="warn">Reply in 10 min</${EM.Pill}>` : html`<${EM.Pill} tone="neutral">${b.chauffeur === ME ? 'Accepted' : 'No longer open'}</${EM.Pill}>`}</section>
        <section class="m-card col" style="padding:6px 16px">
          <${Row} icon="calendar" title=${TX.whenLabel(b)} sub=${b.kind === 'tour' || b.kind === 'hourly' ? b.hours + ' hours' : 'About ' + fmt.dur(TX.minsOf(b))} />
          ${b.flight && html`<${Row} icon="plane-landing" title=${b.flight.no + ' ' + (b.flight.from ? 'from ' + b.flight.from : 'to ' + b.flight.to)} sub=${'Lands ' + (b.flight.est || b.flight.sched) + ', ' + b.flight.terminal + '. The time moves with the flight.'} />`}
          <${Row} icon="users" title=${TX.guestName(b) + ', ' + TX.paxLabel(b)} sub=${(b.guest && b.guest.country) + (b.bags ? ' · ' + b.bags + ' bags' : '')} />
        </section>
        <section class="col gap-8"><h2 class="section-t">Why you</h2><div class="row gap-8 wrap">${fits.map(([, t]) => html`<span key=${t} class="tag" style="height:28px;padding:0 10px;background:var(--ok-bg);color:var(--ok)">${EM.icon('check', 14)}${t}</span>`)}</div></section>
        <div style="height:170px;border-radius:16px;overflow:hidden;border:1px solid var(--line)"><${TX.RouteMap} places=${[b.from.name].concat(b.kind === 'tour' ? b.stops.map((x) => TX.stop(x).place) : [b.to.name])} height=${170} pad=${34} /></div>
        ${b.note && html`<div class="note neutral" style="background:#fff;border:1px solid var(--line)">${EM.icon('sticky-note', 18)}<span>${b.note}</span></div>`}
      </div></${EM.Screen}>`;
  }
  EM.screen('/offer/:id', Offer, { code: 'D02', title: 'New job', flow: 'jobs', demo: '/offer/' + G });

  /* ---------------------------------------------------------------- name sign */
  const zhName = (b) => (b.guestId === 'chen' ? '陈伟先生' : null);
  function Sign({ b, close }) {
    const [dark, setDark] = useState(false);
    const zh = zhName(b);
    return html`<div style=${'position:absolute;inset:0;display:flex;flex-direction:column;background:' + (dark ? '#0B0B0B' : '#fff') + ';color:' + (dark ? '#fff' : '#111')}>
      <div class="row between" style="padding:calc(18px + env(safe-area-inset-top)) 20px 0"><${EM.Logo} white=${dark} height=${22} /><button type="button" class="icon-btn round" aria-label="Close the sign" style=${'color:inherit;background:' + (dark ? 'rgba(255,255,255,.12)' : 'var(--paper-alt)')} onClick=${close}>${EM.icon('x', 22)}</button></div>
      <div class="grow col gap-16" style="align-items:center;justify-content:center;text-align:center;padding:0 20px">
        ${zh && html`<span style="font-size:76px;line-height:88px;font-weight:700;white-space:nowrap">${zh}</span>`}
        <span class="sora" style=${'font-weight:800;letter-spacing:-0.01em;line-height:1.1;font-size:' + (zh ? 40 : 58) + 'px'}>${(zh ? 'MR ' : '') + TX.guestName(b).toUpperCase()}</span>
        <span style="width:56px;height:5px;border-radius:3px;background:var(--red)"></span>
        <span class="body" style="opacity:.7">${b.to.name}</span>
      </div>
      <div class="row gap-10" style="padding:0 20px calc(22px + env(safe-area-inset-bottom))"><button type="button" class="btn btn-lg grow" style=${'border:1.5px solid currentColor;background:transparent;color:inherit'} onClick=${() => setDark(!dark)}>${EM.icon(dark ? 'sun' : 'moon', 18)}${dark ? 'Light sign' : 'Dark sign'}</button></div>
    </div>`;
  }

  /* ---------------------------------------------------------------- the trip */
  function Extras({ b, close }) {
    const [pick, setPick] = useState(TX.EXTRAS[0].id);
    const x = TX.EXTRAS.find((e) => e.id === pick);
    return html`<div class="modal-bd col gap-12" style="padding-top:0"><span class="small muted">${TX.guestName(b)} sees the price and approves it on their phone. No cash.</span>
      <div class="col gap-8" role="radiogroup" aria-label="Extra">${TX.EXTRAS.map((e) => html`<button type="button" key=${e.id} role="radio" aria-checked=${pick === e.id} class=${'option-card ' + (pick === e.id ? 'on' : '')} style="padding:12px 14px" onClick=${() => setPick(e.id)}>${EM.icon(e.icon, 20)}<span class="grow small strong" style="font-size:14px">${e.label}</span><span class="small strong tnum">${fmt.money(e.amount, { dp: 0 })}</span></button>`)}</div>
      <button type="button" class="btn btn-primary btn-lg btn-block" onClick=${() => { TX.act.askExtra(b.id, { label: x.label, amount: x.amount }); close(); EM.toast('Sent to ' + TX.guestName(b), { tone: 'success', sub: 'You will see their answer here' }); }}>Send to guest, ${fmt.money(x.amount, { dp: 0 })}</button></div>`;
  }
  const GuestCard = ({ b }) => html`<section class="m-card col gap-4" style="padding:14px 16px 6px">
    <div class="row gap-12"><${EM.Avatar} name=${TX.guestName(b)} size=${44} tone="tint" /><span class="col gap-2 grow" style="min-width:0"><span class="h3">${TX.guestName(b)}</span><span class="tiny muted">${b.guest.country} · speaks ${b.lang}</span></span>
      <a class="icon-btn round" style="background:var(--paper-alt)" aria-label="Message the guest" href=${'#/chat/' + b.id}>${EM.icon('message-circle', 20)}</a><button type="button" class="icon-btn round" style="background:var(--paper-alt)" aria-label="Call the guest" onClick=${() => EM.toast('Calling through the app', { tone: 'info', sub: 'Your number stays private' })}>${EM.icon('phone', 20)}</button></div>
    <${Row} icon="users" title=${TX.paxLabel(b) + (b.bags ? ', ' + b.bags + ' bags' : '')} sub=${b.note || 'No special requests'} />
    ${NOTES[b.to.name] && html`<${Row} icon="hotel" title=${b.to.name} sub=${NOTES[b.to.name]} />`}</section>`;
  function Checks({ b, s }) {
    const list = [seats(b) && 'Fit ' + seats(b), 'Water, tissues and chargers', b.kind === 'airport' && 'Name sign ready: ' + TX.guestName(b)].filter(Boolean);
    const done = s.checks[b.id] || [];
    return html`<section class="m-card col gap-4"><h2 class="section-t" style="margin-bottom:4px">Before you leave</h2>${list.map((t, i) => html`<label key=${t} class="row gap-12" style="min-height:44px;cursor:pointer"><input type="checkbox" checked=${done.includes(i)} onChange=${() => EM.set((x) => { const d = x.checks[b.id] || []; x.checks[b.id] = d.includes(i) ? d.filter((n) => n !== i) : d.concat([i]); })} /><span class="small" style=${done.includes(i) ? 'color:var(--ink-soft);text-decoration:line-through' : 'font-weight:500'}>${t}</span></label>`)}</section>`;
  }
  function Trip({ params }) {
    const s = EM.useStore();
    EM.useNow(10000);
    const b = s.bookings.find((x) => x.id === params.id);
    const [p, setP] = useState(0.12);
    EM.useInterval(() => setP((x) => (x >= 0.9 ? x : x + 0.015)), 1500);
    if (!b || (b.chauffeur !== ME && b.stage !== 'done')) return html`<${EM.Screen} title="Trip" back="/today"><${EM.Empty} icon="car-front" title=${b && b.offerTo === ME ? 'This job is waiting for your answer' : 'No trip here'} action=${b && b.offerTo === ME && html`<a class="btn btn-primary" href=${'#/offer/' + b.id}>See the job</a>`} /></${EM.Screen}>`;
    const air = b.kind === 'airport', isDay = b.kind === 'tour' || b.kind === 'hourly', st = b.stage;
    const dest = air ? 'Changi' : b.from.name;
    const nDone = s.stopsDone[b.id] || 0;
    const stops = isDay ? (b.stops || []).map(TX.stop) : [];
    const act = {
      assigned: ['Leave for ' + dest, () => TX.act.setoff(b.id)],
      on_way: [air ? 'I am at Door 4' : 'I have arrived', () => TX.act.arrive(b.id)],
      waiting: ['Guests are with me', () => TX.act.board(b.id, 'driver')],
      met: ['Complete trip', () => TX.act.complete(b.id)],
      in_progress: stops.length && nDone < stops.length ? ['Leave ' + stops[nDone].name, () => EM.set((x) => { x.stopsDone[b.id] = nDone + 1; })] : ['Complete trip', () => TX.act.complete(b.id)],
    }[st];
    const pend = b.extra && b.extra.status === 'pending';
    const sign = () => EM.fullscreen({ render: (close) => h(Sign, { b, close }) });
    if (st === 'done') {
      const tip = (b.review && b.review.tip) || 0;
      const nx = mine(s).find((x) => x.stage === 'assigned');
      return html`<${EM.Screen} title="Trip completed" sub=${b.id} back="/today" footer=${html`<a class="btn btn-primary btn-lg btn-block" href="#/today">Back to today</a>`}><div class="col gap-16">
        <section class="col gap-6" style="align-items:center;text-align:center;padding:10px 0"><span style="width:60px;height:60px;border-radius:99px;background:var(--ok-bg);color:var(--ok);display:flex;align-items:center;justify-content:center">${EM.icon('check', 30)}</span><span class="small muted">You earned</span><span class="sora tnum" style="font-size:38px;line-height:44px;font-weight:700;letter-spacing:-0.03em">${fmt.money(TX.payOf(b) + tip)}</span></section>
        <${EM.Summary} rows=${[['Trip', fmt.money(TX.payOf(Object.assign({}, b, { extra: null })))], b.extra && b.extra.status === 'approved' && [b.extra.label, fmt.money(b.extra.amount * 0.6)], ['Tip', tip ? fmt.money(tip) : b.review ? 'No tip' : 'Not yet']].filter(Boolean)} total=${['In your next payout', fmt.money(TX.payOf(b) + tip)]} />
        ${b.review ? html`<section class="m-card col gap-8"><div class="row between"><span class="h3">${TX.guestName(b)}</span><${EM.Stars} value=${b.review.stars} size=${18} /></div><span class="small muted">${b.review.text || (b.review.tags || []).join(', ')}</span></section>` : html`<div class="note neutral" style="background:#fff;border:1px solid var(--line)">${EM.icon('star', 18)}<span>The guest has been asked for a rating.</span></div>`}
        ${nx && html`<section class="col gap-4"><h2 class="section-t">Next</h2><${JobLine} b=${nx} last=${true} /></section>`}</div></${EM.Screen}>`;
    }
    const mapRoute = st === 'on_way' ? ['Tai Seng', b.from.name] : [b.from.name, isDay && stops.length ? stops[Math.min(nDone, stops.length - 1)].place : b.to.name];
    const moving = st === 'on_way' || st === 'met' || st === 'in_progress';
    const path = TX.path(mapRoute);
    return html`<${EM.Screen} title=${{ assigned: b.title, on_way: 'To ' + dest, waiting: 'Waiting for ' + TX.guestName(b).split(' ').slice(0, 2).join(' '), met: 'To ' + b.to.name, in_progress: 'Your day with ' + TX.guestName(b) }[st]} sub=${b.id + ' · ' + TX.whenLabel(b)} back="/today" right=${html`<button type="button" class="btn btn-sm" style="background:var(--red-tint);color:var(--red-deep)" onClick=${() => EM.go('/sos')}>SOS</button>`}
      footer=${st === 'assigned' && b.date !== EM.TODAY ? html`<span class="small muted center-t" style="padding:12px 0">Starts ${TX.whenLabel(b).replace('Tomorrow', 'tomorrow')}. You can set off from here on the day.</span>` : html`<button type="button" class="btn btn-primary btn-lg btn-block" disabled=${pend} onClick=${act[1]}>${pend ? 'Waiting for the guest to answer' : act[0]}</button>`}>
      <div class="col gap-16">
        ${b.flight && ['assigned', 'on_way'].includes(st) && html`<section class="m-card row gap-12" style="padding:14px 16px"><span style="width:40px;height:40px;border-radius:12px;background:var(--paper-alt);display:flex;align-items:center;justify-content:center;flex:none">${EM.icon(air ? 'plane-landing' : 'plane-takeoff', 20)}</span><span class="col gap-2 grow"><span class="small strong" style="font-size:14px">${b.flight.no} ${air ? 'lands ' + b.flight.est : 'departs ' + b.flight.sched}</span><span class="tiny muted">${air && b.flight.est !== b.flight.sched ? fmt.toMins(b.flight.est) - fmt.toMins(b.flight.sched) + ' min late. Your pickup moved with it.' : b.flight.terminal + ', on time'}</span></span><${EM.Pill} tone=${air && b.flight.est > b.flight.sched ? 'warn' : 'ok'}>${air && b.flight.est > b.flight.sched ? 'Late' : 'On time'}</${EM.Pill}></section>`}
        ${st === 'waiting' && air && html`<button type="button" onClick=${sign} class="col gap-8" style="align-items:center;text-align:center;border:0;background:#1A1A1A;color:#fff;border-radius:20px;padding:22px 16px" aria-label="Open the name sign full screen">
            <span class="small" style="color:rgba(255,255,255,.7)">Your name sign</span>${zhName(b) && html`<span style="font-size:42px;line-height:50px;font-weight:700">${zhName(b)}</span>`}<span class="sora" style="font-size:21px;font-weight:700">${(zhName(b) ? 'MR ' : '') + TX.guestName(b).toUpperCase()}</span><span class="btn btn-white btn-sm" style="margin-top:6px">${EM.icon('maximize-2', 16)}Show full screen</span></button>`}
        ${st === 'waiting' && html`<section class="m-card col gap-8"><div class="row between"><span class="small muted">Free waiting until ${TX.freeUntil(b)}</span><span class="small strong tnum">${Math.max(0, fmt.toMins(TX.freeUntil(b)) - fmt.toMins(EM.nowHM()))} min left</span></div><${EM.Progress} value=${(air ? 60 : 15) - Math.max(0, fmt.toMins(TX.freeUntil(b)) - fmt.toMins(EM.nowHM()))} max=${air ? 60 : 15} /></section>`}
        ${moving && html`<div style="height:210px;border-radius:18px;overflow:hidden;border:1px solid var(--line)"><${EM.Map} height=${210} fit=${mapRoute} pad=${{ t: 40, r: 44, b: 30, l: 54 }} routes=${[{ pts: path, color: '#212121', progress: p }]} pins=${[{ at: mapRoute[1], type: 'drop' }, { at: EM.geo.lerp(path, p), type: 'rider', icon: 'car' }]} /></div>${nav(b, mapRoute[1])}`}
        ${pend && html`<div class="note warn">${EM.icon('hourglass', 18)}<span><b>${b.extra.label}, ${fmt.money(b.extra.amount, { dp: 0 })}.</b> ${TX.guestName(b)} is looking at it now.</span></div>`}
        ${b.extra && b.extra.status === 'approved' && html`<div class="note ok">${EM.icon('circle-check', 18)}<span><b>Approved:</b> ${b.extra.label}. ${fmt.money(b.extra.amount * 0.6, { dp: 0 })} of it is yours.</span></div>`}
        ${b.extra && b.extra.status === 'declined' && html`<div class="note neutral" style="background:#fff;border:1px solid var(--line)">${EM.icon('circle-x', 18)}<span>The guest said no to ${b.extra.label.toLowerCase()}.</span></div>`}
        ${(st === 'met' || st === 'in_progress') && !pend && html`<button type="button" class="btn btn-secondary btn-block" onClick=${() => EM.sheet({ title: 'Add an extra', render: (close) => h(Extras, { b, close }) })}>${EM.icon('circle-plus', 18)}Add an extra</button>`}
        ${isDay && stops.length > 0 && html`<section class="m-card col gap-10"><h2 class="section-t">Stops</h2><${EM.Timeline} items=${stops.map((x, i) => ({ title: x.name, sub: fmt.dur(x.mins) + ' · ' + x.desc, state: st === 'in_progress' && i < nDone ? 'done' : st === 'in_progress' && i === nDone ? 'current' : 'todo' }))} /></section>`}
        ${st === 'assigned' && html`<${Checks} b=${b} s=${s} />`}
        <${GuestCard} b=${b} />
        ${st === 'assigned' && html`<button type="button" class="btn btn-link" style="color:var(--ink-soft)" onClick=${async () => { const why = await EM.confirm({ title: 'Give this job back?', message: 'The office finds another chauffeur. Please do it early.', confirmLabel: 'Give back', danger: true }); if (why) { EM.set((x) => { const y = x.bookings.find((z) => z.id === b.id); y.offerTo = ME; TX.A.decline(x, b.id, 'Gave the job back'); y.chauffeur = null; }); EM.go('/today'); } }}>I cannot do this job</button>`}
      </div></${EM.Screen}>`;
  }
  EM.screen('/trip/:id', Trip, { code: 'D03', title: 'The trip, step by step', flow: 'jobs', demo: '/trip/' + G });
  EM.screen('/sign/:id', ({ params }) => { const b = EM.useStore().bookings.find((x) => x.id === params.id) || EM.state().bookings[0]; return html`<${EM.Screen} header=${null} pad=${false}><${Sign} b=${b} close=${() => EM.back('/trip/' + b.id)} /></${EM.Screen}>`; }, { code: 'D04', title: 'Name sign', flow: 'jobs', demo: '/sign/' + G });

  /* ---------------------------------------------------------------- chat */
  const SAY = [['我在4号门等您。', 'I am at Door 4.'], ['不着急，慢慢来。', 'No rush, take your time.'], ['我两分钟就到。', 'I will be there in two minutes.'], ['请带好随身物品。', 'Please check you have all your things.']];
  function Chat({ params }) {
    const s = EM.useStore();
    const b = s.bookings.find((x) => x.id === params.id) || s.bookings.find((x) => x.id === G) || s.bookings[0];
    const list = s.chat[b.id] || [];
    const zh = b.lang === 'Mandarin' || b.lang === 'Cantonese';
    const [text, setText] = useState('');
    const ref = useRef();
    useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [list.length]);
    const send = (z, e) => { TX.act.message(b.id, 'driver', zh ? z : e, e); setText(''); };
    return html`<${EM.Screen} title=${TX.guestName(b)} sub=${b.id + ' · speaks ' + b.lang} back=${'/trip/' + b.id} bodyRef=${ref} bodyStyle="background:#F3F3F3"
      footer=${html`<div class="col gap-8"><div class="row gap-6 scroll-x" style="scrollbar-width:none">${SAY.map(([z, e]) => html`<button type="button" key=${e} class="chip" onClick=${() => send(z, e)}>${e.replace(/\.$/, '')}</button>`)}</div>
        <form class="row gap-8" onSubmit=${(e) => { e.preventDefault(); if (text.trim()) send(text.trim(), text.trim()); }}><input class="input grow" value=${text} onInput=${(e) => setText(e.target.value)} placeholder="Write in English" aria-label="Message" /><button type="submit" class="btn btn-primary btn-icon" aria-label="Send" disabled=${!text.trim()}>${EM.icon('send', 18)}</button></form></div>`}>
      <div class="col gap-10"><span class="tiny muted center-t">${zh ? 'You write in English, the guest reads Chinese' : 'Messages are translated for both of you'}</span>
        ${list.map((m) => { const mine2 = m.from === 'driver'; return html`<div key=${m.id} class="col gap-4" style=${'max-width:82%;align-self:' + (mine2 ? 'flex-end' : 'flex-start')}><div style=${'padding:10px 12px;border-radius:16px;' + (mine2 ? 'background:#212121;color:#fff;border-bottom-right-radius:6px' : 'background:#fff;border-bottom-left-radius:6px')}><div style="font-size:14.5px;line-height:21px">${m.en}</div>${m.zh !== m.en && html`<div class="tiny" style=${'margin-top:6px;opacity:.7'}>${m.zh}</div>`}</div><span class="micro muted" style=${mine2 ? 'text-align:right' : ''}>${m.t}</span></div>`; })}</div></${EM.Screen}>`;
  }
  EM.screen('/chat/:id', Chat, { code: 'D05', title: 'Chat, translated', flow: 'jobs', demo: '/chat/' + G });

  /* ---------------------------------------------------------------- jobs ahead */
  function Jobs() {
    const s = EM.useStore();
    const [off, setOff] = useState([]);
    const days = [0, 1, 2, 3, 4, 5, 6].map((n) => TX.day(n));
    return html`<${EM.Screen} header=${html`<${Head} title="Jobs" sub="The next seven days" />`} tab="jobs"><div class="col gap-16">
      ${days.map((d) => { const l = mine(s).filter((b) => b.date === d); const isOff = off.includes(d); return html`<section key=${d} class="m-card col gap-2" style="padding:12px 16px">
        <div class="row between"><span class="h3">${d === EM.TODAY ? 'Today' : fmt.dayShort(d)}</span>${l.length ? html`<span class="small muted">${fmt.plural(l.length, 'job')} · ${fmt.money(EM.sum(l, TX.payOf), { dp: 0 })}</span>` : html`<button type="button" class="btn btn-ghost btn-sm" aria-pressed=${isOff} onClick=${() => { setOff(isOff ? off.filter((x) => x !== d) : off.concat([d])); EM.toast(isOff ? 'You are available again' : 'Day off saved', { tone: 'success', sub: isOff ? '' : 'The office will not send you jobs that day' }); }}>${isOff ? 'Day off · undo' : 'Take the day off'}</button>`}</div>
        ${l.map((b, i) => html`<${JobLine} key=${b.id} b=${b} last=${i === l.length - 1} />`)}</section>`; })}</div></${EM.Screen}>`;
  }
  EM.screen('/jobs', Jobs, { code: 'D06', title: 'Jobs ahead and days off', flow: 'jobs' });

  /* ---------------------------------------------------------------- earnings */
  const WEEK = [212, 268, 194, 305, 251, 322];
  function Earnings() {
    const s = EM.useStore();
    const done = mine(s).filter((b) => b.date === EM.TODAY && b.stage === 'done');
    const tips = EM.sum(done, (b) => (b.review && b.review.tip) || 0), today = EM.sum(done, TX.payOf) + tips;
    const vals = WEEK.map((v, i) => ({ label: fmt.dow(TX.day(i - 6)), value: v })).concat([{ label: 'Today', value: Math.round(today), color: '#EB2127' }]);
    const total = EM.sum(WEEK) + today;
    return html`<${EM.Screen} header=${html`<${Head} title="Earnings" />`} tab="earnings"><div class="col gap-16">
      <section class="m-card col gap-14"><span class="col gap-2"><span class="small muted">Last seven days, with tips</span><span class="sora tnum" style="font-size:34px;line-height:40px;font-weight:700;letter-spacing:-0.03em">${fmt.money(total)}</span></span>
        <${EM.BarChart} data=${vals} height=${150} format=${(v) => fmt.money(v, { dp: 0 })} valueLabel="last" /></section>
      <section class="m-card row between gap-12"><span class="col gap-2"><span class="small strong" style="font-size:14px">Next payout, Friday</span><span class="tiny muted">DBS account ending 4410, by PayNow</span></span><button type="button" class="btn btn-secondary btn-sm" onClick=${() => EM.toast(fmt.money(total) + ' sent to your account', { tone: 'success', sub: 'Arrives in a few minutes' })}>Cash out now</button></section>
      <section class="col gap-4"><h2 class="section-t">Today</h2>
        ${done.length ? html`<div class="m-card col" style="padding:4px 16px">${done.map((b) => html`<a key=${b.id} href=${'#/trip/' + b.id} style="color:inherit"><${Row} icon=${TX.kindIcon(b.kind)} title=${b.title + ' · ' + TX.guestName(b)} sub=${(b.review ? b.review.stars + ' stars' + (b.review.tip ? ', ' + fmt.money(b.review.tip, { dp: 0 }) + ' tip' : '') : 'No rating yet')} right=${html`<span class="small strong tnum">${fmt.money(TX.payOf(b) + ((b.review && b.review.tip) || 0))}</span>`} /></a>`)}</div>` : html`<div class="m-card small muted">Finished trips show here with your pay and tips.</div>`}</section>
      <div class="note neutral" style="background:#fff;border:1px solid var(--line)">${EM.icon('info', 18)}<span>You keep 60% of every ride and approved extra, and all of your tips.</span></div></div></${EM.Screen}>`;
  }
  EM.screen('/earnings', Earnings, { code: 'D07', title: 'Earnings and payout', flow: 'me' });

  /* ---------------------------------------------------------------- me */
  function Me() {
    const s = EM.useStore();
    const docs = TX.docsOf(ME);
    return html`<${EM.Screen} header=${html`<${Head} title="Me" />`} tab="me"><div class="col gap-16">
      <section class="m-card row gap-14"><${EM.Avatar} name=${me.name} size=${56} tone="ink" /><span class="col gap-4 grow"><span class="h3" style="font-size:17px">${me.name}</span><span class="row gap-6 small">${EM.icon('star', 14, { fill: '#212121' })}<b>${me.rating}</b><span class="muted">${me.reviews} reviews · ${fmt.num(me.trips)} trips</span></span></span></section>
      <section class="m-card col gap-4"><h2 class="section-t">My documents</h2>${docs.map((d) => html`<${Row} key=${d.name} icon=${d.days < 30 ? 'triangle-alert' : 'badge-check'} tone=${d.days < 30 ? 'warn' : 'ok'} title=${d.name} sub=${'Valid to ' + fmt.dateMed(d.date)} right=${html`<button type="button" class="btn btn-ghost btn-sm" onClick=${() => EM.camera({ title: d.name, hint: 'Fit the card in the frame', kind: 'licence', onCapture: () => EM.toast('Sent to the office', { tone: 'success', sub: 'They check it and update the date' }) })}>Renew</button>`} />`)}</section>
      <section class="m-card row gap-14"><span class="t-photo" style=${'width:96px;height:64px;border-radius:12px;flex:none;background-image:url(' + EM.asset('photos/' + TX.carPhoto(me.car.vehicle)) + ')'}></span><span class="col gap-2 grow"><span class="small strong" style="font-size:14px">${me.car.colour} ${me.car.model}</span><span class="tiny muted">Service due in 1,900 km</span></span><span class="ref" style="padding:4px 8px;border:1.5px solid var(--ink);border-radius:6px">${me.car.plate}</span></section>
      <section class="m-card col gap-10"><h2 class="section-t">Languages I drive in</h2><div class="row gap-8 wrap">${['English', 'Mandarin', 'Hokkien', 'Cantonese', 'Malay'].map((l) => html`<${EM.Chip} key=${l} on=${s.langs.includes(l)} onClick=${() => EM.set((x) => { x.langs = x.langs.includes(l) ? x.langs.filter((y) => y !== l) : x.langs.concat([l]); })}>${l}</${EM.Chip}>`)}</div></section>
      <a class="btn btn-secondary btn-lg btn-block" href="#/sos" style="color:var(--red-deep)">${EM.icon('shield-alert', 18)}Emergency help</a></div></${EM.Screen}>`;
  }
  EM.screen('/me', Me, { code: 'D08', title: 'Documents, car and languages', flow: 'me' });
  function Sos() {
    const [sent, setSent] = useState(false);
    return html`<${EM.Screen} title="Emergency help" back="/today"><div class="col gap-16">
      ${sent ? html`<div class="note ok">${EM.icon('circle-check', 18)}<span><b>The office has your location.</b> Sarah Lim is calling you now. Stay with your guests.</span></div>` : html`<span class="body muted">This sends your live location, your car and your guests' names to the office at once.</span>`}
      <button type="button" class="btn btn-danger-solid btn-lg btn-block" style="height:72px;font-size:18px" onClick=${() => { setSent(true); EM.set((x) => { x.alerts.unshift({ id: EM.uid('n'), to: 'office', icon: 'shield-alert', title: 'SOS from ' + me.name, body: 'Live location shared. Call him now.', href: '/today', date: EM.TODAY, time: EM.nowHM(), unread: true }); }); }}>${EM.icon('shield-alert', 22)}Alert the office</button>
      <div class="m-card col" style="padding:4px 16px">${[['Police', '999'], ['Ambulance and fire', '995'], ['EMAS vehicle recovery on expressways', '1800 2255 582']].map(([t, n]) => html`<${Row} key=${n} icon="phone" title=${t} sub=${n} right=${html`<button type="button" class="btn btn-secondary btn-sm" onClick=${() => EM.toast('Calling ' + n + ' (demo)', { tone: 'info' })}>Call</button>`} />`)}</div></div></${EM.Screen}>`;
  }
  EM.screen('/sos', Sos, { code: 'D09', title: 'Emergency help', flow: 'me' });

  /* ---------------------------------------------------------------- join */
  function Join() {
    const DOCS = [['id-card', 'Private hire licence (PDVL)', 'Issued by LTA', true], ['badge-check', 'Tourist guide licence', 'Issued by STB. Earn S$20 more an hour', false], ['car-front', 'Vehicle log card', 'Private hire car, under 5 years old', true], ['shield-check', 'Commercial insurance', 'Covers paid passengers', true]];
    const [got, setGot] = useState([]);
    const need = DOCS.filter((d) => d[3]).every((d) => got.includes(d[1]));
    const [sent, setSent] = useState(false);
    return html`<${EM.Screen} title="Drive with EasyMove" back="/today" footer=${!sent && html`<button type="button" class="btn btn-primary btn-lg btn-block" disabled=${!need} onClick=${() => setSent(true)}>Send for checking</button>`}>
      ${sent ? html`<${EM.Empty} icon="circle-check" title="Thank you, we are checking them" sub="The office reads your documents within one working day. You will get a message when you can take jobs." action=${html`<a class="btn btn-secondary" href="#/today">Done</a>`} />` : html`<div class="col gap-16"><span class="body muted">Take a photo of each document. We read the dates for you.</span>
        <div class="m-card col" style="padding:4px 16px">${DOCS.map(([ic, t, sub, must]) => html`<${Row} key=${t} icon=${got.includes(t) ? 'check' : ic} tone=${got.includes(t) ? 'ok' : ''} title=${t + (must ? '' : ' (optional)')} sub=${got.includes(t) ? 'Received' : sub} right=${!got.includes(t) && html`<button type="button" class="btn btn-secondary btn-sm" onClick=${() => EM.camera({ title: t, hint: 'Fit the document in the frame', kind: 'licence', onCapture: () => setGot((g) => g.concat([t])) })}>${EM.icon('camera', 16)}Photo</button>`} />`)}</div>
        <div class="m-card col gap-6"><span class="h3">What you earn</span><span class="small muted">60% of every ride, all of your tips, paid every Friday. An airport pickup in an Alphard pays about ${fmt.money(TX.airportFare('mpv', 'signature') * 0.6, { dp: 0 })}.</span></div></div>`}</${EM.Screen}>`;
  }
  EM.screen('/join', Join, { code: 'D10', title: 'Join as a chauffeur', flow: 'me' });

  /* ---------------------------------------------------------------- start */
  EM.demoAction({ label: 'Send Daniel a new job', sub: 'An evening tour with a family from India', icon: 'briefcase', run: () => { const b = EM.state().bookings.find((x) => x.id === 'EM-570330'); if (b && !b.chauffeur) { TX.act.offer('EM-570330', ME); EM.go('/offer/EM-570330'); } else EM.toast('He already has that job', { tone: 'info' }); } });
  EM.demoAction({ label: 'The guest approves the extra', sub: 'What Daniel sees when they say yes', icon: 'circle-check', run: () => { const b = EM.state().bookings.find((x) => x.id === G); if (b && b.extra && b.extra.status === 'pending') TX.act.answerExtra(G, true); else EM.toast('Send an extra first', { tone: 'info', sub: 'On the trip, tap Add an extra' }); } });
  EM.start({
    id: 'tour-driver', version: 1, role: 'driver', name: 'EasyMove Chauffeur', tagline: 'The chauffeur app. Daniel Tan gets the job, meets the family with their name, and sees his pay.',
    layout: 'phone', home: '/today',
    tabs: [{ id: 'today', label: 'Today', icon: 'house', href: '/today', badge: (s) => offers(s).length }, { id: 'jobs', label: 'Jobs', icon: 'calendar-check', href: '/jobs' }, { id: 'earnings', label: 'Earnings', icon: 'wallet', href: '/earnings' }, { id: 'me', label: 'Me', icon: 'circle-user', href: '/me' }],
    flows: [{ id: 'jobs', label: 'Jobs and trips' }, { id: 'me', label: 'Pay, documents and safety' }],
  });
})();
