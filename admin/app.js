/* Admin panel (web): dashboard, bookings, schedule board, flights, inbox, chauffeurs, prices, partners, money, reviews.
   Works on the shared live store, so a booking made on the website is here the same second. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, h, useState, useEffect, useRef } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const OF = window.OF;
  const G = TX.GOLDEN;

  EM.seed('partners', [
    { id: 'marina', name: 'Marina Grove Hotel', kind: 'Hotel', model: 'net', rate: 15, month: 38, value: 5240, contact: 'Concierge desk, Grace Ng' },
    { id: 'palm', name: 'Sentosa Palm Resort', kind: 'Hotel', model: 'net', rate: 15, month: 24, value: 6120, contact: 'Front office, Dinesh Kumar' },
    { id: 'harbour', name: 'Harbour View Suites', kind: 'Hotel', model: 'commission', rate: 12, month: 19, value: 3310, contact: 'Guest relations, Amy Koh' },
    { id: 'orchard', name: 'Orchard Lane Hotel', kind: 'Hotel', model: 'commission', rate: 12, month: 11, value: 1480, contact: 'Reservations' },
    { id: 'satay', name: 'Lantern Street Kitchen', kind: 'Restaurant', model: 'referral', rate: 8, month: 14, value: 960, contact: 'Manager, Peter Goh' },
    { id: 'gardens', name: 'Attraction tickets', kind: 'Tickets', model: 'margin', rate: 10, month: 62, value: 3286, contact: 'Ticket desk' },
  ]);

  /* ---------------------------------------------------------------- shell */
  function Shell({ active, children, bleed }) {
    const s = EM.useStore();
    const al = TX.myAlerts(s, 'office');
    const nav = [
      { id: 'dashboard', label: 'Dashboard', icon: 'layout-dashboard', href: '/dashboard' },
      { id: 'bookings', label: 'Bookings', icon: 'calendar-check', href: '/bookings' },
      { id: 'dispatch', label: 'Schedule', icon: 'gantt-chart', href: '/dispatch', badge: OF.open(s).length || null, hot: true },
      { id: 'flights', label: 'Flights', icon: 'plane-landing', href: '/flights' },
      { id: 'inbox', label: 'Inbox', icon: 'message-circle', href: '/inbox', badge: s.inbox.filter((c) => c.unread).length || null },
      { id: 'chauffeurs', label: 'Chauffeurs and cars', icon: 'id-card', href: '/chauffeurs' },
      { id: 'prices', label: 'Prices and tours', icon: 'tag', href: '/prices' },
      { id: 'partners', label: 'Partners', icon: 'handshake', href: '/partners' },
      { id: 'money', label: 'Money', icon: 'wallet', href: '/money' },
      { id: 'reviews', label: 'Reviews', icon: 'star', href: '/reviews' },
    ];
    return h(EM.WebShell, { theme: 'dark', nav, active, logoHref: '/dashboard', bleed, user: { name: 'Sarah Lim', role: 'Operations lead', email: 'sarah@easymove.example', tone: 'ink' },
      searchPlaceholder: 'Guest, booking, flight or plate', onSearch: (q) => EM.go('/bookings?q=' + encodeURIComponent(q)),
      notifications: al.slice(0, 8).map((n) => ({ title: n.title, sub: n.body, time: n.time, href: n.href, icon: n.icon, read: !n.unread })),
      topRight: html`<button type="button" class="btn btn-primary btn-sm" onClick=${() => EM.modal({ title: 'New booking', size: 'lg', render: (close) => h(NewBooking, { close }) })}>${EM.icon('plus', 16)}New booking</button>`,
      sideFooter: html`<div class="col gap-2" style="padding:6px 4px;color:#fff"><span class="small strong">EasyMove Singapore</span><span class="tiny" style="opacity:.64">${fmt.date(EM.TODAY)} · ${EM.nowHM()}</span></div>` }, children);
  }
  const Card = ({ title, right, children, flush, style }) => html`<section class=${'card ' + (flush ? 'flush' : '')} style=${style || ''}>${title && html`<div class=${'card-hd ' + (flush ? 'pad' : '')}><h2 class="section-t">${title}</h2>${right}</div>`}${children}</section>`;
  const link = (href, label) => html`<a class="btn btn-link btn-sm" href=${'#' + href} style="color:var(--red-deep)">${label}</a>`;

  /* ---------------------------------------------------------------- make a booking by phone */
  function NewBooking({ close }) {
    const [f, setF] = useState({ name: '', phone: '', kind: 'transfer', from: 'Orchard Lane Hotel', to: 'Changi Airport T3', date: EM.TODAY, time: '19:30', pax: 2, bags: 2, vehicle: 'sedan', tier: 'classic', lang: 'English', hours: 4 });
    const up = (k) => (e) => setF(Object.assign({}, f, { [k]: e.target.value }));
    const P = ['Orchard Lane Hotel', 'Marina Grove Hotel', 'Harbour View Suites', 'Sentosa Palm Resort', 'Changi Airport T1', 'Changi Airport T2', 'Changi Airport T3', 'Clarke Quay', 'Gardens by the Bay', 'Singapore Zoo'];
    const kind = f.kind === 'hourly' ? 'hourly' : /Changi/.test(f.to) ? 'drop' : /Changi/.test(f.from) ? 'airport' : 'transfer';
    const q = TX.quote({ kind, vehicle: f.vehicle, tier: f.tier, hours: Number(f.hours), addons: {} });
    const save = () => { const id = 'EM-' + (570600 + EM.state().bookings.length); TX.act.create({ id, kind, title: { hourly: 'Chauffeur by the hour', drop: 'Airport drop-off', airport: 'Airport pickup', transfer: 'Point to point' }[kind], date: f.date, time: f.time, hours: kind === 'hourly' ? Number(f.hours) : undefined, guest: { name: f.name, country: 'Phone booking' }, lang: f.lang, adults: Number(f.pax), children: 0, bags: Number(f.bags), from: { name: f.from, sub: '' }, to: { name: kind === 'hourly' ? f.from : f.to, sub: '' }, tier: f.tier, vehicle: f.vehicle, addons: {}, chauffeur: null, stage: 'confirmed', paid: 'Payment link', bookedOn: EM.TODAY }, 'Phone'); close(); EM.go('/bookings/' + id); EM.toast('Booked, payment link sent', { tone: 'success', sub: f.phone || 'By WhatsApp' }); };
    const sel = (k, opts) => html`<select class="select" value=${String(f[k])} onChange=${up(k)}>${opts.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return html`<option key=${v} value=${String(v)}>${l}</option>`; })}</select>`;
    return html`<div class="modal-bd col gap-14"><div class="g-2"><${EM.Field} label="Guest name"><input class="input" value=${f.name} onInput=${up('name')} placeholder="Name on the sign" /></${EM.Field}><${EM.Field} label="WhatsApp number"><input class="input" value=${f.phone} onInput=${up('phone')} placeholder="+65" /></${EM.Field}>
        <${EM.Field} label="Ride">${sel('kind', [['transfer', 'One way'], ['hourly', 'By the hour']])}</${EM.Field}>${f.kind === 'hourly' ? html`<${EM.Field} label="Hours">${sel('hours', [3, 4, 5, 6, 8])}</${EM.Field}>` : html`<${EM.Field} label="Guest speaks">${sel('lang', ['English', 'Mandarin', 'Bahasa Indonesia', 'Hindi', 'Japanese', 'Korean'])}</${EM.Field}>`}
        <${EM.Field} label="From">${sel('from', P)}</${EM.Field}>${f.kind !== 'hourly' ? html`<${EM.Field} label="To">${sel('to', P)}</${EM.Field}>` : html`<${EM.Field} label="Guest speaks">${sel('lang', ['English', 'Mandarin', 'Bahasa Indonesia', 'Hindi', 'Japanese', 'Korean'])}</${EM.Field}>`}
        <${EM.Field} label="Day">${sel('date', [0, 1, 2, 3, 4, 5].map((n) => [TX.day(n), n ? fmt.dayShort(TX.day(n)) : 'Today']))}</${EM.Field}><${EM.Field} label="Time"><input class="input" type="time" value=${f.time} onInput=${up('time')} /></${EM.Field}>
        <${EM.Field} label="Car">${sel('vehicle', TX.VEHICLES.map((v) => [v.id, v.name + ', ' + v.pax + ' seats']))}</${EM.Field}><${EM.Field} label="Experience">${sel('tier', TX.TIERS.map((t) => [t.id, t.name]))}</${EM.Field}></div></div>
      <div class="modal-ft" style="align-items:center"><span class="grow row gap-8"><span class="small muted">All-in price</span><span class="price-lg">${fmt.money(q.total)}</span></span><button type="button" class="btn btn-secondary" onClick=${() => close()}>Cancel</button><button type="button" class="btn btn-primary" disabled=${!f.name.trim()} onClick=${save}>Book and send payment link</button></div>`;
  }

  /* ---------------------------------------------------------------- dashboard */
  function Dashboard() {
    const s = EM.useStore();
    const t = OF.today(s), live = OF.live(s), needs = OF.needs(s), cars = OF.cars(s);
    const chan = Object.entries(EM.groupBy(s.bookings.filter((b) => b.stage !== 'cancelled'), (b) => (/Hotel|Suites|Resort/.test(b.channel) ? 'Hotels' : b.channel))).map(([label, l]) => ({ label, value: Math.round(EM.sum(l, TX.totalOf)) })).sort((a, b) => b.value - a.value).slice(0, 5);
    const go = (n) => { if (n.run) n.run(); else if (n.chat) EM.go('/inbox?c=' + n.chat); else EM.go(n.cta === 'Assign' ? '/dispatch?b=' + n.to.id : '/bookings/' + n.to.id); };
    return html`<${Shell} active="dashboard">
      <${EM.PageHeader} title="Today" sub=${fmt.date(EM.TODAY) + ', ' + EM.nowHM() + '. ' + (needs.filter((n) => n.tone !== 'info').length ? needs.filter((n) => n.tone !== 'info').length + ' things need a person.' : 'Everything is covered.')} />
      <div class="g-4">
        <${EM.Kpi} label="Booked today" value=${fmt.money(OF.revenue(s), { dp: 0 })} sub=${fmt.plural(t.length, 'trip')} href="/money" />
        <${EM.Kpi} label="On the road" value=${live.length} sub=${live.map((b) => (b.chauffeur ? TX.chauffeur(b.chauffeur).first : '')).filter(Boolean).slice(0, 4).join(', ') || 'No cars out'} href="/dispatch" />
        <${EM.Kpi} label="Need a chauffeur" value=${OF.open(s).length} sub="Today and tomorrow" href="/dispatch" />
        <${EM.Kpi} label="Rating, last 30 days" value="4.8" sub="142 reviews" href="/reviews" />
      </div>
      <div style="display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:20px" class="ad-2">
        <${Card} title="Needs you" right=${html`<span class="small muted">${needs.length}</span>`} flush=${true}>
          <div class="col" style="max-height:392px;overflow:auto">${needs.length ? needs.map((n, i) => html`<div key=${(n.id || n.title) + i} class="row gap-12" style="padding:12px 20px;border-top:1px solid var(--line-soft)"><span style=${'width:36px;height:36px;border-radius:10px;flex:none;display:flex;align-items:center;justify-content:center;background:var(--' + n.tone + '-bg);color:var(--' + n.tone + ')'}>${EM.icon(n.icon, 18)}</span><span class="col gap-2 grow" style="min-width:0"><span class="small strong">${n.title}</span><span class="tiny muted ellipsis">${n.sub}</span></span><button type="button" class=${'btn btn-sm ' + (n.cta === 'Assign' ? 'btn-primary' : 'btn-secondary')} onClick=${() => go(n)}>${n.cta}</button></div>`) : html`<${EM.Empty} icon="circle-check" title="All clear" sub="Every trip has a chauffeur and every message has an answer." />`}</div></${Card}>
        <${Card} title="Live map" right=${link('/dispatch', 'Schedule')} flush=${true}><div style="height:392px"><${EM.Map} height=${392} fit=${[[1.37, 103.79], [1.25, 104.0]]} pad=${{ t: 40, b: 16, l: 16, r: 56 }} interactive=${true} pins=${cars.map((x) => ({ id: x.b.id, at: x.at, type: 'rider', icon: 'car', label: x.c.first, pulse: false, onClick: () => EM.go('/bookings/' + x.b.id) }))} /></div></${Card}>
      </div>
      <div style="display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:20px" class="ad-2">
        <${Card} title="Just happened" flush=${true}>${s.feed.length ? s.feed.slice(0, 7).map((f) => html`<a key=${f.id} href=${'#/bookings/' + f.bid} class="row gap-14" style="color:inherit;padding:10px 20px;border-top:1px solid var(--line-soft)"><span class="tiny muted tnum" style="width:40px;flex:none">${f.t}</span><span class="small strong ellipsis" style="flex:0 1 auto">${f.title}</span><span class="tiny muted ellipsis grow">${f.guest}${f.sub ? ' · ' + f.sub : ''}</span></a>`) : html`<div class="small muted" style="padding:16px 20px">Bookings, trips and reviews show here as they happen.</div>`}</${Card}>
        <${Card} title="Where bookings come from" right=${html`<span class="tiny muted">This week</span>`}><${EM.HBars} data=${chan} format=${(v) => fmt.money(v, { dp: 0 })} /></${Card}>
      </div></${Shell}>`;
  }
  EM.screen('/dashboard', Dashboard, { code: 'W01', title: 'Dashboard', flow: 'day' });

  /* ---------------------------------------------------------------- bookings */
  function Bookings({ query }) {
    const s = EM.useStore();
    const rows = s.bookings.slice().sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map((b) => Object.assign({ _name: TX.guestName(b), _flight: (b.flight || {}).no || '', _plate: b.chauffeur ? TX.chauffeur(b.chauffeur).car.plate : '', _when: b.date === EM.TODAY ? 'today' : 'later', _status: OF.pill(b)[1], _total: TX.totalOf(b) }, b));
    return html`<${Shell} active="bookings"><${EM.PageHeader} title="Bookings" sub="Every channel in one list. Nothing is typed twice." actions=${html`<button type="button" class="btn btn-secondary" onClick=${() => EM.toast('Downloading bookings.csv', { tone: 'success' })}>${EM.icon('download', 18)}Export</button>`} />
      <${EM.DataTable} rows=${rows} rowKey="id" key=${query.q || 'all'} initialQuery=${query.q || ''} search=${{ placeholder: 'Guest, booking, flight or plate', keys: ['id', '_name', '_flight', '_plate', 'channel'] }} pageSize=${10} onRowClick=${(r) => EM.go('/bookings/' + r.id)}
        tabs=${{ key: '_when', options: [{ value: 'all', label: 'All' }, { value: 'today', label: 'Today' }, { value: 'later', label: 'Next days' }] }}
        filters=${[{ key: 'channel', label: 'Channel', options: [...new Set(rows.map((r) => r.channel))] }, { key: 'lang', label: 'Language', options: [...new Set(rows.map((r) => r.lang))] }]}
        columns=${[
          { key: 'time', label: 'When', render: (r) => html`<span class="col"><span class="small strong nowrap">${TX.whenLabel(r)}</span><span class="tiny muted">${r.id}</span></span>`, sortValue: (r) => r.date + r.time },
          { key: '_name', label: 'Guest', render: (r) => html`<span class="col"><span class="small strong nowrap">${r._name}</span><span class="tiny muted nowrap">${r.guest.country} · ${r.adults + r.children} people</span></span>` },
          { key: 'title', label: 'Trip', render: (r) => html`<span class="col" style="max-width:200px"><span class="small nowrap">${r.title}${r.flight ? ' · ' + r.flight.no : ''}</span><span class="tiny muted ellipsis">${OF.route(r)}</span></span>` },
          { key: 'channel', label: 'Channel', render: (r) => html`<span style="display:block;max-width:124px"><${OF.Channel} c=${r.channel} /></span>` },
          { key: '_status', label: 'Chauffeur', render: (r) => html`<span class="col gap-4" style="align-items:flex-start"><${OF.Pill} b=${r} />${r.chauffeur && html`<span class="tiny muted nowrap">${r.partner || TX.chauffeur(r.chauffeur).name}</span>`}</span>` },
          { key: '_total', label: 'Paid', num: true, render: (r) => fmt.money(r._total) },
        ]} /></${Shell}>`;
  }
  EM.screen('/bookings', Bookings, { code: 'W02', title: 'Bookings', flow: 'day' });

  function Booking({ params }) {
    const s = EM.useStore();
    const b = s.bookings.find((x) => x.id === params.id);
    if (!b) return html`<${Shell} active="bookings"><${EM.Empty} icon="calendar-clock" title="Waiting for the booking" sub="It opens here the moment the guest pays." /></${Shell}>`;
    const c = b.chauffeur && TX.chauffeur(b.chauffeur), open = !c && ['confirmed', 'offered'].includes(b.stage), over = ['done', 'cancelled'].includes(b.stage);
    const pay = c ? TX.payOf(b) : 0;
    const refund = async () => { if (await EM.confirm({ title: 'Cancel and refund?', message: fmt.money(TX.totalOf(b)) + ' goes back to ' + b.paid + '. The guest and the chauffeur are told at once.', confirmLabel: 'Cancel and refund', danger: true })) TX.act.cancel(b.id); };
    return html`<${Shell} active="bookings">
      <${EM.PageHeader} eyebrow=${html`<${EM.Crumbs} items=${[['Bookings', '/bookings'], [b.id]]} />`} title=${TX.guestName(b)} sub=${b.title + ', ' + TX.whenLabel(b) + '. ' + OF.route(b)}
        actions=${html`<a class="btn btn-secondary" href="../website/index.html#/t/${b.id}" target="_blank">${EM.icon('link', 18)}Guest link</a>${!over && html`<${EM.Menu} label="More" btnClass="btn btn-secondary" items=${[{ label: 'Message the guest', icon: 'message-circle', onClick: () => EM.toast('WhatsApp opened with ' + TX.guestName(b), { tone: 'info' }) }, c && c.id !== 'partner' && { label: 'Change chauffeur', icon: 'repeat', onClick: () => EM.set((x) => { const y = x.bookings.find((z) => z.id === b.id); y.chauffeur = null; y.offerTo = null; y.stage = 'confirmed'; }) }, '-', { label: 'Cancel and refund', icon: 'circle-x', danger: true, onClick: refund }]} />`}`}><${OF.Pill} b=${b} /></${EM.PageHeader}>
      <div style="display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);gap:20px;align-items:start" class="ad-2">
        <div class="col gap-20">
          ${open && html`<${Card} title="Who should drive"><${OF.Suggest} b=${b} max=${4} /></${Card}>`}
          <${Card} title="The trip">
            <dl class="kv"><dt>Guests</dt><dd>${TX.paxLabel(b)}${b.bags ? ', ' + b.bags + ' bags' : ''} · ${b.guest.country}</dd><dt>Language</dt><dd>${b.lang}</dd>${b.flight && html`<dt>Flight</dt><dd>${b.flight.no}, ${b.flight.from ? 'from ' + b.flight.from + ', lands ' + b.flight.est : 'to ' + b.flight.to + ', departs ' + b.flight.sched} · ${b.flight.terminal}</dd>`}<dt>Car</dt><dd>${TX.tier(b.tier).name}, ${b.tier === 'prestige' && TX.vehicle(b.vehicle).prestige ? TX.vehicle(b.vehicle).prestige : TX.vehicle(b.vehicle).model}</dd>${b.stops && b.stops.length > 0 && html`<dt>Stops</dt><dd>${b.stops.map((x) => TX.stop(x).name).join(', ')}</dd>`}<dt>Booked on</dt><dd><${OF.Channel} c=${b.channel} /></dd>${b.note && html`<dt>Note</dt><dd>${b.note}</dd>`}</dl></${Card}>
          <${Card} title="What happened"><${EM.Timeline} items=${b.log.slice().reverse().map((l, i) => ({ time: l.t, title: l.title, sub: l.sub, state: i === 0 && !over ? 'current' : 'done' }))} /></${Card}>
        </div>
        <div class="col gap-20">
          ${c && html`<${Card} title="Chauffeur"><div class="col gap-14"><div class="row gap-12"><${EM.Avatar} name=${c.name} size=${48} tone="ink" /><span class="col gap-2 grow"><span class="h3">${b.partner || c.name}</span><span class="tiny muted">${c.langs.join(', ')} · ${c.rating} stars</span></span></div><div class="row between small"><span>${c.car.colour} ${c.car.model}</span><span class="ref">${c.car.plate}</span></div>${TX.isLive(b) && html`<div style="height:180px;border-radius:14px;overflow:hidden;border:1px solid var(--line)"><${TX.RouteMap} places=${[b.from.name, b.stops && b.stops.length ? TX.stop(b.stops[0]).place : b.to.name]} height=${180} progress=${0.35} live=${EM.geo.lerp(TX.path([b.from.name, b.stops && b.stops.length ? TX.stop(b.stops[0]).place : b.to.name]), 0.35)} /></div>`}</div></${Card}>`}
          ${b.review && html`<${Card} title="Review" right=${html`<${EM.Stars} value=${b.review.stars} size=${18} />`}><span class="small">${b.review.text || (b.review.tags || []).join(', ')}${b.review.tip ? '. Tipped ' + fmt.money(b.review.tip, { dp: 0 }) : ''}</span></${Card}>`}
          <${Card} title="Money" right=${html`<${EM.Pill} tone=${b.stage === 'cancelled' ? 'neutral' : 'ok'}>${b.stage === 'cancelled' ? 'Refunded' : 'Paid, ' + b.paid}</${EM.Pill}>`}><${EM.Summary} rows=${TX.linesOf(b).map((l) => [l[0], l[2] || fmt.money(l[1])]).concat([['Guest paid', fmt.money(TX.totalOf(b)), 'sub']], c ? [[(b.partner || c.first) + ' earns', '−' + fmt.money(pay)]] : [])} total=${[c ? 'You keep' : 'Before chauffeur pay', fmt.money(TX.totalOf(b) - pay)]} /></${Card}>
        </div></div></${Shell}>`;
  }
  EM.screen('/bookings/:id', Booking, { code: 'W03', title: 'One booking', flow: 'day', demo: '/bookings/' + G });

  /* ---------------------------------------------------------------- schedule board */
  function Dispatch({ query }) {
    const s = EM.useStore();
    const [day, setDay] = useState(query.b && (s.bookings.find((b) => b.id === query.b) || {}).date === TX.day(1) ? 1 : 0);
    const [sel, setSel] = useState(query.b || null);
    const open = OF.open(s);
    const b = open.find((x) => x.id === sel) || null;
    const H0 = 6, H1 = 24, pc = (m) => ((m / 60 - H0) / (H1 - H0)) * 100;
    const list = s.bookings.filter((x) => x.date === TX.day(day) && x.stage !== 'cancelled');
    const now = EM.nowMins();
    const sug = b && b.date === TX.day(day) ? TX.suggest(s, b) : null;
    const col = (x) => (x.stage === 'offered' ? 'background:#fff;border:1.5px dashed #212121;color:#212121' : x.stage === 'done' ? 'background:#ECECEC;color:#616161' : TX.isLive(x) ? 'background:var(--red);color:#fff' : 'background:#212121;color:#fff');
    return html`<${Shell} active="dispatch"><${EM.PageHeader} title="Schedule" sub="Every chauffeur, every hour. Pick a trip to see who fits." actions=${html`<${EM.Tabs} kind="seg" value=${String(day)} onChange=${(v) => setDay(Number(v))} tabs=${[{ id: '0', label: 'Today' }, { id: '1', label: 'Tomorrow' }]} />${open.filter((x) => x.stage === 'confirmed').length > 1 && html`<button type="button" class="btn btn-dark" onClick=${OF.autoAll}>${EM.icon('wand-sparkles', 18)}Assign all</button>`}`} />
      ${open.length > 0 ? html`<section class="col gap-12"><div class="row gap-10 scroll-x" style="padding:2px;scrollbar-width:none">${open.map((x) => { const on = b && b.id === x.id; return html`<button type="button" key=${x.id} aria-pressed=${on} class="col gap-4" style=${'text-align:left;flex:1 0 220px;max-width:330px;background:#fff;border-radius:14px;padding:12px 14px;border:' + (on ? '2px solid var(--ink)' : '1.5px solid var(--line)')} onClick=${() => { setSel(on ? null : x.id); setDay(x.date === EM.TODAY ? 0 : 1); }}><span class="row between gap-8" style="width:100%"><span class="small strong ellipsis">${TX.guestName(x)}</span><${EM.Pill} tone=${x.stage === 'offered' ? 'info' : 'warn'} dot=${false}>${x.stage === 'offered' ? 'Sent to ' + TX.chauffeur(x.offerTo).first : TX.whenLabel(x)}</${EM.Pill}></span><span class="tiny muted ellipsis">${x.title}${x.flight ? ' ' + x.flight.no : ''}, ${x.adults + x.children} people, ${x.lang}</span></button>`; })}</div>
        ${b && b.stage === 'confirmed' && (sug && sug[0].can ? html`<div class="row gap-12 wrap" style="background:#1A1A1A;color:#fff;border-radius:14px;padding:12px 16px"><span class="small strong">Best match for ${TX.guestName(b)}: ${sug[0].c.name}</span><span class="small grow" style="color:rgba(255,255,255,.74)">${sug[0].checks.filter((k) => k.ok).slice(0, 4).map((k) => k.label).join(', ')}</span><button type="button" class="btn btn-primary btn-sm" onClick=${() => { OF.send(b.id, sug[0].c.id); setSel(null); }}>Send job to ${sug[0].c.first}</button></div>` : sug ? html`<div class="card" style="max-width:560px"><${OF.Suggest} b=${b} /></div>` : null)}</section>`
        : html`<div class="note ok">${EM.icon('circle-check', 18)}<span>Every trip today and tomorrow has a chauffeur.</span></div>`}
        <section class="card flush" style="overflow:hidden"><div style="overflow-x:auto"><div style="min-width:760px">
          <div style="display:grid;grid-template-columns:178px 1fr;border-bottom:1px solid var(--line);height:38px;align-items:center"><span class="tiny muted" style="padding-left:18px">Chauffeur</span><span style="position:relative;height:100%">${[6, 8, 10, 12, 14, 16, 18, 20, 22].map((x) => html`<span key=${x} class="tiny muted tnum" style=${'position:absolute;top:11px;left:' + pc(x * 60) + '%'}>${String(x).padStart(2, '0')}</span>`)}</span></div>
          ${TX.CHAUFFEURS.map((c) => { const m = sug && sug.find((x) => x.c.id === c.id); const jobs = list.filter((x) => x.chauffeur === c.id || (x.stage === 'offered' && x.offerTo === c.id));
            return html`<div key=${c.id} style=${'display:grid;grid-template-columns:178px 1fr;height:62px;border-bottom:1px solid var(--line-soft);' + (m ? (m.can ? 'background:#F3FAF6' : 'opacity:.5') : '')}>
              <span class="row gap-10" style="padding-left:18px;min-width:0"><${EM.Avatar} name=${c.name} size=${32} /><span class="col" style="min-width:0"><span class="small strong ellipsis">${c.name}</span><span class="tiny muted ellipsis">${c.car.model.replace('Mercedes-Benz ', '').replace('Toyota ', '')} · ${c.langs.filter((l) => l !== 'English')[0] || 'English'}</span></span></span>
              <span style="position:relative;background-image:linear-gradient(90deg,var(--line-soft) 1px,transparent 1px);background-size:${100 / 9}% 100%">
                ${jobs.map((x) => { const st = fmt.toMins((x.kind === 'airport' && x.flight && x.flight.est) || x.time), w = Math.max(6.4, (TX.minsOf(x) / 60 / (H1 - H0)) * 100); return html`<a key=${x.id} href=${'#/bookings/' + x.id} title=${TX.guestName(x) + ', ' + x.title} style=${'position:absolute;top:10px;height:42px;border-radius:9px;padding:5px 9px;overflow:hidden;left:' + pc(st) + '%;width:' + Math.min(w, 100 - pc(st)) + '%;' + col(x)}><span class="tiny strong ellipsis" style="display:block">${TX.guestName(x)}</span><span class="micro ellipsis" style="display:block;opacity:.76">${fmt.hm(st)}${x.flight && x.kind === 'airport' ? ' ' + x.flight.no : ''}</span></a>`; })}
                ${m && m.can && html`<button type="button" onClick=${() => { OF.send(b.id, c.id); setSel(null); }} style=${'position:absolute;top:10px;height:42px;border-radius:9px;border:2px dashed var(--ok);background:#fff;color:var(--ok);font-weight:600;font-size:12px;padding:0 6px;left:' + pc(fmt.toMins(b.time)) + '%;width:' + Math.min(Math.max(9, (TX.minsOf(b) / 60 / (H1 - H0)) * 100), 100 - pc(fmt.toMins(b.time))) + '%'}>Send</button>`}
                ${day === 0 && now > H0 * 60 && html`<span style=${'position:absolute;top:0;bottom:0;width:2px;background:var(--red);left:' + pc(now) + '%'}></span>`}</span></div>`; })}</div></div>
          <div class="row gap-16 wrap" style="padding:12px 18px">${[['var(--red)', 'On the road'], ['#212121', 'Assigned'], ['#ECECEC', 'Completed']].map(([c, l]) => html`<span key=${l} class="row gap-6 tiny muted"><span style=${'width:12px;height:12px;border-radius:4px;background:' + c}></span>${l}</span>`)}<span class="row gap-6 tiny muted"><span style="width:12px;height:12px;border-radius:4px;border:1.5px dashed #212121"></span>Waiting for an answer</span></div></section>
      </${Shell}>`;
  }
  EM.screen('/dispatch', Dispatch, { code: 'W04', title: 'Schedule, assign chauffeurs', flow: 'day' });

  /* ---------------------------------------------------------------- flights */
  function Flights() {
    const s = EM.useStore();
    const now = EM.nowHM();
    const l = s.bookings.filter((b) => b.kind === 'airport' && b.date === EM.TODAY && b.stage !== 'cancelled').sort((a, b) => a.flight.est.localeCompare(b.flight.est));
    const S = (f) => { const d = fmt.toMins(f.est) - fmt.toMins(f.sched); return f.est <= now ? ['neutral', 'Landed ' + f.est] : d >= 10 ? ['warn', d + ' min late'] : d <= -10 ? ['info', -d + ' min early'] : ['ok', 'On time']; };
    return html`<${Shell} active="flights"><${EM.PageHeader} title="Flights" sub="We watch every arrival. When a flight moves, the pickup and the chauffeur's clock move with it." />
      <section class="card flush"><div class="table-wrap"><table class="table"><thead><tr><th>Flight</th><th>Guest</th><th>Scheduled</th><th>Now expected</th><th>Status</th><th>Chauffeur at the gate</th><th></th></tr></thead><tbody>
        ${l.map((b) => { const [t, x] = S(b.flight); const ready = fmt.hm(fmt.toMins(b.flight.est) - 5); return html`<tr key=${b.id} class="click" onClick=${() => EM.go('/bookings/' + b.id)}><td><span class="col"><span class="ref">${b.flight.no}</span><span class="tiny muted nowrap">${b.flight.from}</span></span></td><td><span class="col"><span class="small strong nowrap">${TX.guestName(b)}</span><span class="tiny muted">${b.adults + b.children} people, ${b.bags} bags</span></span></td><td class="tnum">${b.flight.sched}</td><td class="tnum strong">${b.flight.est}</td><td><${EM.Pill} tone=${t}>${x}</${EM.Pill}></td><td>${b.chauffeur ? html`<span class="col"><span class="small">${b.partner || TX.chauffeur(b.chauffeur).name}</span><span class="tiny muted">${b.flight.est <= now ? OF.pill(b)[1] : 'From ' + ready + ', ' + b.flight.terminal}</span></span>` : html`<a class="btn btn-primary btn-xs" href=${'#/dispatch?b=' + b.id} onClick=${(e) => e.stopPropagation()}>Assign</a>`}</td><td><${OF.Pill} b=${b} /></td></tr>`; })}</tbody></table></div></section></${Shell}>`;
  }
  EM.screen('/flights', Flights, { code: 'W05', title: 'Flight board', flow: 'day' });

  /* ---------------------------------------------------------------- inbox */
  function Inbox({ query }) {
    const s = EM.useStore();
    const [id, setId] = useState(query.c || s.inbox[0].id);
    const c = s.inbox.find((x) => x.id === id) || s.inbox[0];
    const [text, setText] = useState('');
    const ref = useRef(); useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [id, c.msgs.length]);
    const send = (e) => { e.preventDefault(); if (text.trim()) { OF.reply(c.id, text.trim()); setText(''); } };
    return html`<${Shell} active="inbox" bleed=${true}><div style="display:grid;grid-template-columns:300px minmax(0,1fr) 290px;height:calc(100vh - 64px);background:#fff" class="ad-3">
      <div class="col" style="border-right:1px solid var(--line);overflow:auto"><div class="col gap-4" style="padding:18px 18px 14px"><h1 class="h2">Inbox</h1><span class="tiny muted">The assistant answers first, in the guest's language, from your prices.</span></div>
        ${s.inbox.map((x) => html`<button type="button" key=${x.id} onClick=${() => { setId(x.id); EM.set((st) => { st.inbox.find((y) => y.id === x.id).unread = 0; }); }} class="row gap-12" style=${'text-align:left;border:0;border-top:1px solid var(--line-soft);padding:14px 18px;background:' + (x.id === c.id ? 'var(--paper-alt)' : '#fff')}><${EM.Avatar} name=${x.name} size=${38} tone=${x.status === 'Needs a person' ? 'red' : ''} /><span class="col gap-2 grow" style="min-width:0"><span class="row between gap-8"><span class="small strong ellipsis">${x.name}</span><span class="micro muted">${x.t}</span></span><span class="tiny muted ellipsis">${x.msgs[x.msgs.length - 1].en}</span><span class="micro strong" style=${'color:' + (x.status === 'Needs a person' ? 'var(--warn)' : x.status === 'Booked' ? 'var(--ok)' : 'var(--ink-soft)')}>${x.status}</span></span></button>`)}</div>
      <div class="col" style="min-width:0;background:#F6F6F6"><div class="row between gap-12" style="padding:12px 20px;background:#fff;border-bottom:1px solid var(--line)"><span class="col"><span class="h3">${c.name}</span><span class="tiny muted">${c.phone} · writes in ${c.lang}</span></span><button type="button" class="btn btn-secondary btn-sm" onClick=${() => OF.takeOver(c.id, c.mode === 'ai')}>${c.mode === 'ai' ? 'Take over' : 'Hand back to the assistant'}</button></div>
        <div ref=${ref} style="flex:1;overflow:auto;padding:20px"><${OF.Bubbles} c=${c} /></div>
        <form class="row gap-8" style="padding:12px 20px;background:#fff;border-top:1px solid var(--line)" onSubmit=${send}><input class="input grow" value=${text} onInput=${(e) => setText(e.target.value)} placeholder=${c.mode === 'ai' ? 'The assistant is answering. Type to take over' : 'Reply in English, the guest reads ' + c.lang} aria-label="Reply" /><button type="submit" class="btn btn-primary" disabled=${!text.trim()}>Send</button></form></div>
      <div class="col gap-16" style="border-left:1px solid var(--line);padding:18px;overflow:auto"><h2 class="section-t">What the assistant understood</h2>
        ${c.id === 'w1' ? html`<dl class="kv" style="grid-template-columns:84px 1fr"><dt>Trip</dt><dd>Family day on Sentosa, 6 hours</dd><dt>When</dt><dd>${fmt.dayShort(TX.day(2))}, 10:00</dd><dt>People</dt><dd>6</dd><dt>Car</dt><dd>Toyota Alphard</dd><dt>Speaks</dt><dd>Mandarin</dd><dt>Price</dt><dd class="strong">${fmt.money(480)}</dd></dl>${c.status === 'Booked' ? html`<div class="note ok">${EM.icon('circle-check', 18)}<span>Booked. It is on the schedule.</span></div>` : html`<button type="button" class="btn btn-primary btn-block" onClick=${() => OF.bookFromChat(c)}>Mark paid and book</button><span class="tiny muted">In the live system this happens by itself when the payment link is paid.</span>`}`
          : html`<dl class="kv" style="grid-template-columns:84px 1fr"><dt>Topic</dt><dd>${{ w2: 'New airport pickup', w3: 'Lost item', w4: 'Trip to Johor Bahru' }[c.id]}</dd><dt>From</dt><dd>${c.country}</dd><dt>Status</dt><dd>${c.status}</dd></dl>${c.id === 'w4' && html`<div class="note neutral">${EM.icon('info', 18)}<span>The assistant knows private hire cars cannot cross the border, so it offers your Johor partner.</span></div>`}`}</div></div></${Shell}>`;
  }
  EM.screen('/inbox', Inbox, { code: 'W06', title: 'WhatsApp inbox with the assistant', flow: 'day' });

  /* ---------------------------------------------------------------- chauffeurs */
  function Profile({ c }) {
    const s = EM.useStore(); const jobs = s.bookings.filter((b) => b.chauffeur === c.id && b.stage !== 'cancelled').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    return html`<div class="modal-bd col gap-20"><div class="row gap-14"><${EM.Avatar} name=${c.name} size=${60} tone="ink" /><span class="col gap-4"><span class="h2">${c.name}</span><span class="small muted">${c.rating} stars, ${c.reviews} reviews, ${fmt.num(c.trips)} trips since ${c.since}</span><${TX.Langs} langs=${c.langs} max=${5} /></span></div>
      ${TX.carPhoto(c.car.vehicle) && html`<${TX.Photo} src=${TX.carPhoto(c.car.vehicle)} h=${150} />`}<div class="row between small"><span>${c.car.colour} ${c.car.model}</span><span class="ref">${c.car.plate}</span></div>
      <div class="col gap-8"><h3 class="section-t">Documents</h3>${TX.docsOf(c.id).map((d) => html`<div key=${d.name} class="row between gap-12"><span class="small">${d.name}</span><${EM.Pill} tone=${d.days < 30 ? 'warn' : 'ok'}>${d.days < 30 ? d.days + ' days left' : 'To ' + fmt.dateMed(d.date)}</${EM.Pill}></div>`)}<span class="tiny muted">When a document runs out, the system stops sending jobs that need it.</span></div>
      <div class="col gap-8"><h3 class="section-t">Coming up</h3>${jobs.filter((b) => b.stage !== 'done').map((b) => html`<div key=${b.id} class="row between gap-12 small"><span class="ellipsis">${TX.whenLabel(b)} · ${TX.guestName(b)}</span><span class="tnum">${fmt.money(TX.payOf(b), { dp: 0 })}</span></div>`)}</div></div>`;
  }
  function Chauffeurs() {
    const s = EM.useStore();
    const rows = TX.CHAUFFEURS.map((c) => { const jobs = OF.today(s).filter((b) => b.chauffeur === c.id); const live = jobs.find(TX.isLive); const worst = TX.docsOf(c.id).sort((a, b) => a.days - b.days)[0]; return Object.assign({ jobs: jobs.length, live, worst, earned: EM.sum(jobs, TX.payOf), guideT: c.guide ? 'Guide' : 'Chauffeur' }, c); });
    return html`<${Shell} active="chauffeurs"><${EM.PageHeader} title="Chauffeurs and cars" sub="Licences are checked every day, so nobody drives a job they are not allowed to." actions=${html`<button type="button" class="btn btn-primary" onClick=${() => { try { navigator.clipboard.writeText('https://easymove.example/drive'); } catch (e) { /* demo */ } EM.toast('Invite link copied', { tone: 'success', sub: 'They send photos of their licences from their phone' }); }}>${EM.icon('user-plus', 18)}Invite a chauffeur</button>`} />
      <${EM.DataTable} rows=${rows} rowKey="id" hideFooter=${true} search=${{ placeholder: 'Name, plate or language', keys: ['name', 'car.plate'] }} onRowClick=${(r) => EM.drawer({ title: 'Chauffeur', render: () => h(Profile, { c: TX.chauffeur(r.id) }) })} columns=${[
        { key: 'name', label: 'Chauffeur', render: (r) => html`<span class="row gap-10"><${EM.Avatar} name=${r.name} size=${34} /><span class="col"><span class="small strong nowrap">${r.name}</span><span class="tiny muted">${r.rating} stars${r.guide ? ' · licensed guide' : ''}</span></span></span>` },
        { key: 'langs', label: 'Speaks', sort: false, render: (r) => html`<span class="small">${r.langs.join(', ')}</span>` },
        { key: 'car', label: 'Car', sort: false, render: (r) => html`<span class="col"><span class="small nowrap">${r.car.model}</span><span class="tiny muted">${r.car.plate}</span></span>` },
        { key: 'live', label: 'Now', sort: false, render: (r) => (r.live ? html`<${OF.Pill} b=${r.live} />` : html`<span class="small muted">${r.jobs ? 'Between trips' : 'Free today'}</span>`) },
        { key: 'jobs', label: 'Trips today', num: true }, { key: 'earned', label: 'Earns today', num: true, render: (r) => fmt.money(r.earned, { dp: 0 }) },
        { key: 'worst', label: 'Documents', render: (r) => html`<${EM.Pill} tone=${r.worst.days < 30 ? 'warn' : 'ok'}>${r.worst.days < 30 ? r.worst.days + ' days left' : 'All valid'}</${EM.Pill}>`, sortValue: (r) => r.worst.days }]} /></${Shell}>`;
  }
  EM.screen('/chauffeurs', Chauffeurs, { code: 'W07', title: 'Chauffeurs, cars and licences', flow: 'biz' });

  /* ---------------------------------------------------------------- prices */
  const Num = ({ value, onChange, label }) => html`<span class="row gap-4" style="justify-content:flex-end"><span class="tiny muted">S$</span><input class="input sm tnum" style="width:78px;text-align:right" inputmode="numeric" aria-label=${label} value=${value} onInput=${(e) => { const n = Number(e.target.value.replace(/[^\d]/g, '')); if (!isNaN(n)) onChange(n); }} /></span>`;
  function Prices() {
    const s = EM.useStore(); const r = s.rates; const base = TX.baseRates;
    const up = (fn) => EM.set((x) => { fn(x.rates); });
    const ex = TX.quote({ kind: 'airport', vehicle: 'mpv', tier: 'signature', addons: { childseat: 1 } }).total;
    return html`<${Shell} active="prices"><${EM.PageHeader} title="Prices and tours" sub="Change a price here and the website, the app and the assistant quote it from the next second." actions=${html`<a class="btn btn-secondary" href="../website/index.html#/" target="_blank">${EM.icon('external-link', 18)}See it on the website</a>`} />
      <div style="display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:20px;align-items:start" class="ad-2">
        <${Card} title="Cars" right=${html`<span class="tiny muted">Classic price, all-in</span>`} flush=${true}><div class="table-wrap"><table class="table"><thead><tr><th>Car</th><th class="num">Airport</th><th class="num">One way</th><th class="num">Per hour</th></tr></thead><tbody>${TX.VEHICLES.map((v) => html`<tr key=${v.id}><td><span class="row gap-12"><${TX.VehicleArt} kind=${v.id} w=${70} /><span class="col"><span class="small strong nowrap">${v.name}</span><span class="tiny muted">${v.pax} seats, ${v.bags} bags</span></span></span></td>${['airport', 'trip', 'hour'].map((k) => html`<td key=${k} class="num"><${Num} label=${v.name + ' ' + k} value=${r.v[v.id][k]} onChange=${(n) => up((x) => { x.v[v.id][k] = n; })} /></td>`)}</tr>`)}</tbody></table></div></${Card}>
        <div class="col gap-20"><${Card} title="Experience, added on top"><div class="col gap-12">${TX.TIERS.filter((t) => t.id !== 'classic').map((t) => html`<div key=${t.id} class="row between gap-12"><span class="col gap-2"><span class="small strong">${t.name}</span><span class="tiny muted">${t.line}</span></span><${Num} label=${t.name + ' airport'} value=${r.t[t.id].airportAdd} onChange=${(n) => up((x) => { x.t[t.id].airportAdd = n; })} /></div>`)}<div class="row between gap-12"><span class="col gap-2"><span class="small strong">Licensed guide, per hour</span><span class="tiny muted">Chauffeur who can also guide</span></span><${Num} label="Guide per hour" value=${r.guide} onChange=${(n) => up((x) => { x.guide = n; })} /></div></div></${Card}>
          <section class="card dark col gap-8" style="background:#1A1A1A;color:#fff;border-color:#1A1A1A"><span class="small" style="color:rgba(255,255,255,.7)">What a family pays right now</span><span class="sora tnum" style="font-size:32px;line-height:38px;font-weight:700">${fmt.money(ex)}</span><span class="small" style="color:rgba(255,255,255,.7)">Changi to a hotel, Alphard, Signature. ${fmt.money(ex * 0.6, { dp: 0 })} to the chauffeur, ${fmt.money(ex * 0.4, { dp: 0 })} to you.</span></section>
          <button type="button" class="btn btn-ghost" style="align-self:flex-start" onClick=${() => { EM.set((x) => { x.rates = JSON.parse(BASE); }); EM.toast('Prices are back to the start', { tone: 'info' }); }}>Put all prices back</button></div></div>
      <${Card} title="Day tours" right=${html`<span class="tiny muted">Six-seat car with guide</span>`} flush=${true}><div class="g-3" style="padding:0 20px 20px">${TX.TOURS.map((t) => html`<div key=${t.id} class="row gap-12" style="border:1px solid var(--line);border-radius:14px;padding:10px"><span class="t-photo" style=${'width:72px;height:60px;border-radius:9px;flex:none;background-image:url(' + EM.asset('photos/' + t.photo) + ')'}></span><span class="col gap-2 grow" style="min-width:0"><span class="small strong ellipsis">${t.name}</span><span class="tiny muted ellipsis">${t.hours} hours, ${fmt.plural(t.stops.length, 'stop')}</span></span><span class="small strong tnum">${fmt.money(TX.tourFamily(t), { dp: 0 })}</span></div>`)}</div></${Card}></${Shell}>`;
  }
  const BASE = JSON.stringify(TX.baseRates());
  EM.screen('/prices', Prices, { code: 'W08', title: 'Prices, live on the website', flow: 'biz' });

  /* ---------------------------------------------------------------- partners */
  const MODEL = { net: 'They add their own margin', commission: 'We pay commission', referral: 'They pay us to send guests', margin: 'We keep a ticket margin' };
  function Partners() {
    const s = EM.useStore();
    const due = EM.sum(s.partners.filter((p) => p.model === 'commission'), (p) => (p.value * p.rate) / 100), in_ = EM.sum(s.partners.filter((p) => p.model === 'referral' || p.model === 'margin'), (p) => (p.value * p.rate) / 100);
    return html`<${Shell} active="partners"><${EM.PageHeader} title="Partners" sub="Hotels send you guests. Restaurants and attractions earn you more from each one." actions=${html`<button type="button" class="btn btn-primary" onClick=${async () => { const n = await EM.confirm({ title: 'Add a partner', input: { label: 'Hotel, restaurant or agent', placeholder: 'Name' }, confirmLabel: 'Add and create link' }); if (n) { EM.set((x) => { x.partners.push({ id: EM.uid('p'), name: n, kind: 'Hotel', model: 'commission', rate: 12, month: 0, value: 0, contact: 'Not set yet' }); }); EM.toast(n + ' added', { tone: 'success', sub: 'Their booking link and QR code are ready' }); } }}>${EM.icon('plus', 18)}Add a partner</button>`} />
      <div class="g-3"><${EM.Kpi} label="Partner bookings this month" value=${EM.sum(s.partners, (p) => p.month)} sub=${fmt.money(EM.sum(s.partners, (p) => p.value), { dp: 0 }) + ' of sales'} /><${EM.Kpi} label="Commission to pay" value=${fmt.money(due, { dp: 0 })} sub="Paid with one statement each month" /><${EM.Kpi} label="Partners pay you" value=${fmt.money(in_, { dp: 0 })} sub="Restaurants and tickets" /></div>
      <${EM.DataTable} rows=${s.partners} rowKey="id" hideFooter=${true} columns=${[
        { key: 'name', label: 'Partner', render: (r) => html`<span class="col"><span class="small strong nowrap">${r.name}</span><span class="tiny muted">${r.contact}</span></span>` }, { key: 'kind', label: 'Type' },
        { key: 'model', label: 'How it works', render: (r) => html`<span class="small">${MODEL[r.model]}${r.model === 'net' ? '' : ', ' + r.rate + '%'}</span>` }, { key: 'month', label: 'Bookings', num: true }, { key: 'value', label: 'Sales', num: true, render: (r) => fmt.money(r.value, { dp: 0 }) },
        { key: 'x', label: '', sort: false, render: (r) => html`<span class="row gap-6" style="justify-content:flex-end"><button type="button" class="btn btn-secondary btn-xs" onClick=${() => { try { navigator.clipboard.writeText('https://easymove.example/p/' + r.id); } catch (e) { /* demo */ } EM.toast('Booking link copied', { tone: 'success', sub: 'Guests who use it are counted for ' + r.name }); }}>Copy link</button><button type="button" class="btn btn-secondary btn-xs" onClick=${() => EM.toast('Downloading the statement for ' + r.name, { tone: 'success' })}>Statement</button></span>` }]} /></${Shell}>`;
  }
  EM.screen('/partners', Partners, { code: 'W09', title: 'Hotels, restaurants and tickets', flow: 'biz' });

  /* ---------------------------------------------------------------- money */
  const PAST = [1840, 2210, 1675, 2480, 2960, 3120];
  function Money() {
    const s = EM.useStore();
    const today = OF.revenue(s), wk = PAST.concat([today]);
    const byC = TX.CHAUFFEURS.map((c) => { const l = OF.today(s).filter((b) => b.chauffeur === c.id); return { id: c.id, name: c.name, trips: l.length, pay: EM.sum(l, TX.payOf), tips: EM.sum(l, (b) => (b.review && b.review.tip) || 0) }; }).filter((x) => x.trips);
    const pay = EM.sum(byC, (x) => x.pay), klook = EM.sum(OF.today(s).filter((b) => b.channel === 'Klook'), (b) => TX.totalOf(b) * 0.2), hotel = EM.sum(OF.today(s).filter((b) => /Suites|Orchard/.test(b.channel)), (b) => TX.totalOf(b) * 0.12);
    return html`<${Shell} active="money"><${EM.PageHeader} title="Money" sub="What came in today, who it goes to, and what you keep." actions=${html`<button type="button" class="btn btn-secondary" onClick=${() => EM.toast('Downloading the file for your accountant', { tone: 'success' })}>${EM.icon('download', 18)}For my accountant</button>`} />
      <div class="g-4"><${EM.Kpi} label="Guests paid today" value=${fmt.money(today, { dp: 0 })} sub=${fmt.plural(OF.today(s).length, 'trip') + ', all paid before the ride'} /><${EM.Kpi} label="Chauffeurs earn" value=${fmt.money(pay, { dp: 0 })} sub="60% of rides, plus tips" /><${EM.Kpi} label="Klook and hotel share" value=${fmt.money(klook + hotel, { dp: 0 })} sub="Direct bookings cost nothing" /><${EM.Kpi} label="You keep today" value=${fmt.money(today - pay - klook - hotel, { dp: 0 })} sub="Before fuel and running costs" /></div>
      <div style="display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:20px;align-items:start" class="ad-2">
        <${Card} title="Last seven days"><${EM.BarChart} data=${wk.map((v, i) => ({ label: i === 6 ? 'Today' : fmt.dow(TX.day(i - 6)), value: Math.round(v), color: i === 6 ? '#EB2127' : undefined }))} height=${220} format=${(v) => fmt.money(v, { dp: 0 })} valueLabel="last" /></${Card}>
        <${Card} title="Friday payout" right=${html`<button type="button" class="btn btn-dark btn-sm" onClick=${async () => { if (await EM.confirm({ title: 'Approve the payout?', message: fmt.plural(byC.length, 'chauffeur') + ' get ' + fmt.money(EM.sum(byC, (x) => x.pay + x.tips)) + ' by PayNow on Friday.', confirmLabel: 'Approve' })) EM.toast('Payout approved', { tone: 'success', sub: 'Everyone gets an earnings slip' }); }}>Approve</button>`} flush=${true}>${byC.map((x) => html`<div key=${x.id} class="row between gap-12" style="padding:10px 20px;border-top:1px solid var(--line-soft)"><span class="col"><span class="small strong">${x.name}</span><span class="tiny muted">${fmt.plural(x.trips, 'trip')}${x.tips ? ', ' + fmt.money(x.tips, { dp: 0 }) + ' tips' : ''}</span></span><span class="small strong tnum">${fmt.money(x.pay + x.tips)}</span></div>`)}</${Card}></div></${Shell}>`;
  }
  EM.screen('/money', Money, { code: 'W10', title: 'Money and payouts', flow: 'biz' });

  /* ---------------------------------------------------------------- reviews */
  const OLD = [{ n: 'Mei', c: 'China', d: 'daniel', s: 5, t: 'Daniel spoke Mandarin with my parents the whole way and told us where to eat chicken rice.', day: -8 }, { n: 'Andrew', c: 'Australia', d: 'daniel', s: 5, t: 'Our flight was 40 minutes late and he was still there with the sign. No extra charge.', day: -14 }, { n: 'Haruka', c: 'Japan', d: 'kenji', s: 5, t: 'Perfect Japanese, perfect timing. We will book again in spring.', day: -3 }, { n: 'Ben', c: 'United Kingdom', d: 'marcus', s: 3, t: 'Nice car but we waited ten minutes at the hotel.', day: -5 }];
  function Reviews() {
    const s = EM.useStore(); const [sent, setSent] = useState([]);
    const fresh = s.bookings.filter((b) => b.review).map((b) => ({ id: b.id, n: TX.guestName(b), c: b.guest.country, d: b.chauffeur, s: b.review.stars, t: b.review.text || (b.review.tags || []).join(', ') + '.', day: 0, tip: b.review.tip })).reverse();
    const all = fresh.concat(OLD.map((x, i) => Object.assign({ id: 'o' + i }, x)));
    return html`<${Shell} active="reviews"><${EM.PageHeader} title="Reviews" sub="Asked for after every trip. Happy guests are pointed to Google and Tripadvisor, unhappy ones to you." />
      <div style="display:grid;grid-template-columns:300px minmax(0,1fr);gap:20px;align-items:start" class="ad-2"><${Card} title="Last 30 days"><div class="col gap-14"><span class="row-b gap-8"><span class="sora" style="font-size:44px;line-height:48px;font-weight:700">4.8</span><span class="small muted">142 reviews</span></span>${[[5, 118], [4, 17], [3, 5], [2, 1], [1, 1]].map(([n, v]) => html`<div key=${n} class="row gap-10 small"><span class="tnum" style="width:10px">${n}</span><span class="grow"><${EM.Progress} value=${v} max=${142} /></span><span class="tnum muted" style="width:28px;text-align:right">${v}</span></div>`)}</div></${Card}>
        <div class="col gap-12">${all.map((r) => html`<div key=${r.id} class="card row-t gap-14" style="padding:16px 20px"><${EM.Avatar} name=${r.n} size=${40} /><span class="col gap-6 grow"><span class="row between gap-12"><span class="small strong">${r.n}, ${r.c}</span><span class="tiny muted">${r.day ? fmt.dateShort(TX.day(r.day)) : 'Today'}</span></span><${EM.Stars} value=${r.s} size=${16} /><span class="small">${r.t}</span><span class="tiny muted">${TX.chauffeur(r.d).name}${r.tip ? ' · ' + fmt.money(r.tip, { dp: 0 }) + ' tip' : ''}</span></span>
          ${sent.includes(r.id) ? html`<span class="tiny muted nowrap">Done</span>` : r.s >= 4 ? html`<button type="button" class="btn btn-secondary btn-xs" onClick=${() => { setSent(sent.concat([r.id])); EM.toast('Google link sent to ' + r.n, { tone: 'success' }); }}>Ask for Google</button>` : html`<button type="button" class="btn btn-primary btn-xs" onClick=${() => { setSent(sent.concat([r.id])); EM.toast('Sorry note and S$20 credit sent to ' + r.n, { tone: 'success' }); }}>Make it right</button>`}</div>`)}</div></div></${Shell}>`;
  }
  EM.screen('/reviews', Reviews, { code: 'W11', title: 'Reviews', flow: 'biz' });

  /* ---------------------------------------------------------------- start */
  const css = document.createElement('style');
  css.textContent = '@media (max-width:1040px){.ad-2,.ad-3{grid-template-columns:minmax(0,1fr)!important}.ad-3{height:auto!important}}@media (min-width:1001px){.content{padding:22px 28px 40px}}.kv dd{min-width:0}.card:not(.flush)>.card-hd{margin-bottom:14px}.table td{padding-left:14px;padding-right:14px}';
  document.head.appendChild(css);
  EM.demoAction({ label: 'A guest books on the website', sub: 'Watch it arrive and assign it', icon: 'calendar-plus', run: () => { const id = 'EM-' + (570500 + EM.state().bookings.length); TX.act.create({ id, kind: 'transfer', title: 'Point to point', date: EM.TODAY, time: '20:00', guest: { name: 'Maya Fernandez', country: 'Philippines' }, lang: 'English', adults: 2, children: 0, bags: 0, from: { name: 'Orchard Lane Hotel', sub: '' }, to: { name: 'Clarke Quay', sub: '' }, tier: 'classic', vehicle: 'sedan', addons: {}, chauffeur: null, stage: 'confirmed', paid: 'Visa', bookedOn: EM.TODAY }, 'Website'); EM.go('/dispatch?b=' + id); EM.toast('New booking from the website', { tone: 'success' }); } });
  EM.start({ id: 'tour-admin', version: 1, role: 'office', name: 'EasyMove Admin', tagline: 'The office. Sarah Lim runs every booking, chauffeur, price and partner.', layout: 'web', home: '/dashboard', flows: [{ id: 'day', label: 'Run the day' }, { id: 'biz', label: 'Run the business' }] });
})();
