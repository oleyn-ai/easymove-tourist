/* Admin app (phone): the owner or duty manager runs the day from anywhere. Today, bookings, live map, inbox. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, h, useState, useEffect, useRef } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const OF = window.OF;
  const G = TX.GOLDEN;

  const Head = ({ title, sub, right }) => html`<header class="scr-top" style="padding:12px 20px 14px;align-items:center"><span class="col gap-2 grow" style="min-width:0"><h1 class="sora" style="font-size:24px;line-height:30px;font-weight:700;letter-spacing:-0.02em">${title}</h1>${sub && html`<span class="small muted">${sub}</span>`}</span>${right}</header>`;
  const TONE = { danger: ['var(--danger-bg)', 'var(--danger)'], warn: ['var(--warn-bg)', 'var(--warn)'], info: ['var(--info-bg)', 'var(--info)'] };

  function Need({ n }) {
    const go = () => { if (n.run) n.run(); else if (n.chat) EM.go('/inbox/' + n.chat); else EM.go('/booking/' + n.to.id); };
    return html`<div class="row gap-12" style="padding:12px 0;border-top:1px solid var(--line-soft)"><span style=${'width:38px;height:38px;border-radius:11px;flex:none;display:flex;align-items:center;justify-content:center;background:' + TONE[n.tone][0] + ';color:' + TONE[n.tone][1]}>${EM.icon(n.icon, 19)}</span>
      <span class="col gap-2 grow" style="min-width:0"><span class="small strong" style="font-size:14px">${n.title}</span><span class="tiny muted" style="display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${n.sub}</span></span>
      <button type="button" class=${'btn btn-sm ' + (n.cta === 'Assign' ? 'btn-primary' : 'btn-secondary')} onClick=${go}>${n.cta}</button></div>`;
  }
  const Line = ({ b }) => html`<a href=${'#/booking/' + b.id} class="row gap-12" style="color:inherit;padding:12px 0;border-top:1px solid var(--line-soft)"><span class="sora tnum" style="width:44px;font-size:14px;font-weight:700;flex:none">${b.time}</span><span class="col gap-2 grow" style="min-width:0"><span class="small strong ellipsis" style="font-size:14px">${TX.guestName(b)}</span><span class="tiny muted ellipsis">${OF.route(b)}</span></span><${OF.Pill} b=${b} /></a>`;

  function Today() {
    const s = EM.useStore();
    const t = OF.today(s), live = OF.live(s), needs = OF.needs(s), feed = s.feed.slice(0, 5);
    return html`<${EM.Screen} header=${html`<${Head} title="Today" sub=${fmt.date(EM.TODAY) + ' · ' + EM.nowHM()} right=${html`<${EM.Avatar} name="Sarah Lim" size=${40} tone="ink" />`} />`} tab="today">
      <div class="col gap-20">
        <section class="row" style="background:#1A1A1A;color:#fff;border-radius:20px;padding:16px 4px">${[[fmt.money(OF.revenue(s), { dp: 0 }), 'booked today'], [String(t.length), 'trips'], [String(live.length), 'on the road']].map(([v, l], i) => html`<span key=${l} class="col gap-2 grow" style=${'padding:0 14px;' + (i ? 'border-left:1px solid rgba(255,255,255,.14)' : '')}><span class="sora tnum" style="font-size:22px;line-height:28px;font-weight:700;letter-spacing:-0.02em">${v}</span><span class="tiny" style="color:rgba(255,255,255,.66)">${l}</span></span>`)}</section>
        <section class="m-card col" style="padding:14px 16px 4px"><div class="row between" style="padding-bottom:10px"><h2 class="section-t">Needs you</h2><span class="small muted">${needs.length || 'All clear'}</span></div>
          ${needs.length ? needs.map((n, i) => html`<${Need} key=${(n.id || n.title) + i} n=${n} />`) : html`<span class="small muted" style="padding:4px 0 14px">Every trip has a chauffeur and every message has an answer.</span>`}</section>
        ${feed.length > 0 && html`<section class="m-card col" style="padding:14px 16px 4px"><h2 class="section-t" style="padding-bottom:10px">Just happened</h2>${feed.map((f) => html`<a key=${f.id} href=${'#/booking/' + f.bid} class="row gap-12" style="color:inherit;padding:10px 0;border-top:1px solid var(--line-soft)"><span class="tiny muted tnum" style="width:38px;flex:none">${f.t}</span><span class="col grow" style="min-width:0"><span class="small strong ellipsis">${f.title}</span><span class="tiny muted ellipsis">${f.guest}${f.sub ? ' · ' + f.sub : ''}</span></span></a>`)}</section>`}
        <section class="m-card col" style="padding:14px 16px 4px"><h2 class="section-t" style="padding-bottom:10px">On the road now</h2>${live.length ? live.map((b) => html`<${Line} key=${b.id} b=${b} />`) : html`<span class="small muted" style="padding-bottom:14px">No cars out right now.</span>`}</section>
      </div></${EM.Screen}>`;
  }
  EM.screen('/today', Today, { code: 'M01', title: 'Today, what needs you', flow: 'run' });

  function Bookings() {
    const s = EM.useStore();
    const [f, setF] = useState('today');
    const sets = { today: OF.today(s), next: s.bookings.filter((b) => b.date > EM.TODAY && b.stage !== 'cancelled').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)), open: OF.open(s) };
    return html`<${EM.Screen} header=${html`<${Head} title="Bookings" />`} tab="bookings"><div class="col gap-14">
      <${EM.Tabs} kind="seg" block=${true} value=${f} onChange=${setF} tabs=${[{ id: 'today', label: 'Today', count: sets.today.length }, { id: 'open', label: 'To assign', count: sets.open.length }, { id: 'next', label: 'Next days', count: sets.next.length }]} />
      ${f === 'open' && sets.open.length > 1 && html`<button type="button" class="btn btn-dark btn-block" onClick=${OF.autoAll}>${EM.icon('wand-sparkles', 18)}Assign all to the best match</button>`}
      <div class="m-card col" style="padding:4px 16px">${sets[f].length ? sets[f].map((b, i) => html`<div key=${b.id} style=${i ? '' : 'margin-top:-1px'}>${f === 'next' && (i === 0 || sets[f][i - 1].date !== b.date) && html`<div class="label muted" style="padding:12px 0 2px">${fmt.dayShort(b.date)}</div>`}<${Line} b=${b} /></div>`) : html`<span class="small muted" style="padding:14px 0">Nothing here. Every trip has a chauffeur.</span>`}</div></div></${EM.Screen}>`;
  }
  EM.screen('/bookings', Bookings, { code: 'M02', title: 'Bookings', flow: 'run' });

  function Booking({ params }) {
    const s = EM.useStore();
    const b = s.bookings.find((x) => x.id === params.id);
    if (!b) return html`<${EM.Screen} title="Booking" back="/today"><${EM.Empty} icon="calendar-clock" title="Waiting for the booking" sub="It opens here the moment the guest pays." /></${EM.Screen}>`;
    const c = b.chauffeur && TX.chauffeur(b.chauffeur);
    const open = ['confirmed', 'offered'].includes(b.stage) && !c;
    const refund = async () => { if (await EM.confirm({ title: 'Cancel and refund?', message: fmt.money(TX.totalOf(b)) + ' goes back to ' + b.paid + '. The guest and the chauffeur are told.', confirmLabel: 'Cancel and refund', danger: true })) TX.act.cancel(b.id); };
    return html`<${EM.Screen} title=${TX.guestName(b)} sub=${b.id + ' · ' + b.channel} back="/today"><div class="col gap-16">
      <div class="row between"><${OF.Pill} b=${b} /><span class="sora tnum" style="font-size:20px;font-weight:700">${fmt.money(TX.totalOf(b))}</span></div>
      <section class="m-card col gap-10"><span class="h3">${b.title}, ${TX.whenLabel(b)}</span><span class="small muted">${OF.route(b)}</span>
        <div class="row gap-6 wrap">${[TX.paxLabel(b), b.bags && b.bags + ' bags', 'Speaks ' + b.lang, TX.tier(b.tier).name, b.flight && b.flight.no + ' ' + (b.flight.est || b.flight.sched), 'Paid, ' + b.paid].filter(Boolean).map((x) => html`<span key=${x} class="tag">${x}</span>`)}</div>
        ${b.note && html`<span class="small">${b.note}</span>`}</section>
      ${open && html`<section class="col gap-10"><h2 class="section-t">Who should drive</h2><${OF.Suggest} b=${b} max=${3} /></section>`}
      ${c && html`<section class="m-card row gap-12"><${EM.Avatar} name=${c.name} size=${44} tone="ink" /><span class="col gap-2 grow" style="min-width:0"><span class="h3">${b.partner || c.name}</span><span class="tiny muted ellipsis">${c.car.model} · ${c.car.plate}</span></span><button type="button" class="icon-btn round" style="background:var(--paper-alt)" aria-label="Call the chauffeur" onClick=${() => EM.toast('Calling ' + c.first, { tone: 'info' })}>${EM.icon('phone', 20)}</button></section>`}
      ${b.review && html`<section class="m-card col gap-8"><div class="row between"><h2 class="section-t">Review</h2><${EM.Stars} value=${b.review.stars} size=${18} /></div><span class="small muted">${b.review.text || (b.review.tags || []).join(', ')}${b.review.tip ? ' · ' + fmt.money(b.review.tip, { dp: 0 }) + ' tip' : ''}</span></section>`}
      <section class="m-card col gap-12"><h2 class="section-t">What happened</h2><${EM.Timeline} items=${b.log.slice().reverse().map((l, i) => ({ time: l.t, title: l.title, sub: l.sub, state: i === 0 && b.stage !== 'done' ? 'current' : 'done' }))} /></section>
      <section class="m-card col gap-6"><h2 class="section-t">Money</h2><${EM.Summary} rows=${TX.linesOf(b).map((l) => [l[0], l[2] || fmt.money(l[1])]).concat(c ? [['Chauffeur pay', '−' + fmt.money(TX.payOf(b))]] : [])} total=${['You keep', fmt.money(TX.totalOf(b) - (c ? TX.payOf(b) : 0))]} /></section>
      ${!['done', 'cancelled'].includes(b.stage) && html`<button type="button" class="btn btn-link" style="color:var(--red-deep)" onClick=${refund}>Cancel and refund</button>`}
    </div></${EM.Screen}>`;
  }
  EM.screen('/booking/:id', Booking, { code: 'M03', title: 'One booking, assign and follow', flow: 'run', demo: '/booking/EM-570330' });

  function MapScreen() {
    const s = EM.useStore();
    const cars = OF.cars(s);
    const [sel, setSel] = useState(null);
    const cur = cars.find((x) => x.b.id === sel) || cars[0];
    return html`<${EM.Screen} header=${null} pad=${false} tab="map"><div style="height:100%;display:flex;flex-direction:column"><div style="flex:1;min-height:0">
      <${EM.Map} height="100%" fit=${[[1.375, 103.76], [1.245, 104.0]]} pad=${20} interactive=${true} routes=${cur ? [{ pts: cur.path, color: '#212121', progress: cur.t }] : []} pins=${cars.map((x) => ({ id: x.b.id, at: x.at, type: 'rider', icon: 'car', pulse: cur && x.b.id === cur.b.id, selected: cur && x.b.id === cur.b.id, label: x.c.first, onClick: () => setSel(x.b.id) }))} /></div>
      <section class="col gap-12" style="background:#fff;border-top:1px solid var(--line);padding:16px 20px">${cur ? html`<div class="row between gap-12"><span class="col gap-2" style="min-width:0"><span class="h3">${cur.c.name}</span><span class="tiny muted ellipsis">${TX.guestName(cur.b)} · ${OF.route(cur.b)}</span></span><${OF.Pill} b=${cur.b} /></div>
        <div class="row gap-8"><button type="button" class="btn btn-secondary grow" onClick=${() => EM.toast('Calling ' + cur.c.first, { tone: 'info' })}>${EM.icon('phone', 18)}Call</button><a class="btn btn-secondary grow" href=${'#/booking/' + cur.b.id}>Open booking</a></div>` : html`<span class="small muted">No cars out right now. The first one shows here when a chauffeur sets off.</span>`}</section></div></${EM.Screen}>`;
  }
  EM.screen('/map', MapScreen, { code: 'M04', title: 'Live map', flow: 'run' });

  function Inbox() {
    const s = EM.useStore();
    return html`<${EM.Screen} header=${html`<${Head} title="Inbox" sub="The assistant answers first, in the guest's language" />`} tab="inbox"><div class="m-card col" style="padding:4px 16px">
      ${s.inbox.map((c, i) => html`<a key=${c.id} href=${'#/inbox/' + c.id} class="row gap-12" style=${'color:inherit;padding:14px 0;' + (i ? 'border-top:1px solid var(--line-soft)' : '')}><${EM.Avatar} name=${c.name} size=${42} tone=${c.status === 'Needs a person' ? 'red' : ''} /><span class="col gap-2 grow" style="min-width:0"><span class="row between gap-8"><span class="small strong" style="font-size:14px">${c.name}</span><span class="tiny muted">${c.t}</span></span><span class="tiny muted ellipsis">${c.msgs[c.msgs.length - 1].en}</span><span style="margin-top:4px"><${EM.Pill} dot=${false} tone=${c.status === 'Needs a person' ? 'warn' : c.status === 'Booked' ? 'ok' : 'neutral'}>${c.status}</${EM.Pill}></span></span></a>`)}</div></${EM.Screen}>`;
  }
  EM.screen('/inbox', Inbox, { code: 'M05', title: 'WhatsApp inbox', flow: 'run' });
  function Thread({ params }) {
    const s = EM.useStore();
    const c = s.inbox.find((x) => x.id === params.id) || s.inbox[0];
    const [text, setText] = useState('');
    const ref = useRef(); useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [c.msgs.length]);
    return html`<${EM.Screen} title=${c.name} sub=${c.country + ' · ' + c.lang} back="/inbox" bodyRef=${ref} bodyStyle="background:#F3F3F3" footer=${html`<form class="row gap-8" onSubmit=${(e) => { e.preventDefault(); if (text.trim()) { OF.reply(c.id, text.trim()); setText(''); } }}><input class="input grow" value=${text} onInput=${(e) => setText(e.target.value)} placeholder="Reply in English, we translate" aria-label="Reply" /><button type="submit" class="btn btn-primary btn-icon" aria-label="Send" disabled=${!text.trim()}>${EM.icon('send', 18)}</button></form>`}>
      <div class="col gap-14"><div class="m-card row between gap-12" style="padding:12px 14px"><span class="col gap-2"><span class="small strong">${c.mode === 'ai' ? 'The assistant is answering' : 'You are answering'}</span><span class="tiny muted">${c.mode === 'ai' ? 'Quotes from your prices, day and night' : 'Hand back when you are done'}</span></span><button type="button" class="btn btn-secondary btn-sm" onClick=${() => OF.takeOver(c.id, c.mode === 'ai')}>${c.mode === 'ai' ? 'Take over' : 'Hand back'}</button></div>
        <${OF.Bubbles} c=${c} />${c.status === 'Quoting' && html`<button type="button" class="btn btn-dark btn-block" onClick=${() => { const id = OF.bookFromChat(c); EM.go('/booking/' + id); }}>${EM.icon('calendar-plus', 18)}Guest paid: make the booking</button>`}</div></${EM.Screen}>`;
  }
  EM.screen('/inbox/:id', Thread, { code: 'M06', title: 'One chat, take over or hand back', flow: 'run', demo: '/inbox/w1' });

  EM.demoAction({ label: 'A new booking arrives', sub: 'From the website, needs a chauffeur', icon: 'calendar-plus', run: () => { const id = 'EM-' + (570500 + EM.state().bookings.length); TX.act.create({ id, kind: 'transfer', title: 'Point to point', date: EM.TODAY, time: '20:00', guest: { name: 'Maya Fernandez', country: 'Philippines' }, lang: 'English', adults: 2, children: 0, bags: 0, from: { name: 'Orchard Lane Hotel', sub: '' }, to: { name: 'Clarke Quay', sub: '' }, tier: 'classic', vehicle: 'sedan', addons: {}, chauffeur: null, stage: 'confirmed', paid: 'Visa', bookedOn: EM.TODAY }, 'Website'); EM.push({ title: 'New booking: Maya Fernandez', body: 'Point to point tonight at 20:00', href: '/booking/' + id }); } });
  EM.start({
    id: 'tour-ops', version: 1, role: 'office', name: 'EasyMove Office', tagline: 'The admin app. Sarah Lim runs the day from her phone: assign, follow, answer.',
    layout: 'phone', home: '/today',
    tabs: [{ id: 'today', label: 'Today', icon: 'house', href: '/today', badge: (s) => OF.needs(s).filter((n) => n.tone !== 'info').length }, { id: 'bookings', label: 'Bookings', icon: 'calendar-check', href: '/bookings' }, { id: 'map', label: 'Map', icon: 'map', href: '/map' }, { id: 'inbox', label: 'Inbox', icon: 'message-circle', href: '/inbox', badge: (s) => (s.inbox || []).filter((c) => c.unread).length }],
    flows: [{ id: 'run', label: 'Run the day' }],
  });
})();
