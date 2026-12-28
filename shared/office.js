/* What the office sees and does, shared by the admin panel (web) and the admin app (phone). Loaded after live.js. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, h, useState } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const OF = (window.OF = {});

  OF.PEOPLE = { sarah: { name: 'Sarah Lim', role: 'Operations lead' } };
  OF.today = (s) => s.bookings.filter((b) => b.date === EM.TODAY && b.stage !== 'cancelled').sort((a, b) => a.time.localeCompare(b.time));
  OF.open = (s) => s.bookings.filter((b) => !b.chauffeur && ['confirmed', 'offered'].includes(b.stage) && b.date <= TX.day(1)).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  OF.live = (s) => OF.today(s).filter(TX.isLive);
  OF.revenue = (s) => EM.sum(OF.today(s), TX.totalOf);
  OF.late = (s) => OF.today(s).filter((b) => b.kind === 'airport' && b.flight && b.flight.est && fmt.toMins(b.flight.est) - fmt.toMins(b.flight.sched) >= 15 && ['confirmed', 'offered', 'assigned', 'on_way'].includes(b.stage));
  OF.expiring = () => TX.CHAUFFEURS.flatMap((c) => TX.docsOf(c.id).filter((d) => d.days < 30).map((d) => ({ c, d })));
  OF.pill = (b) => (b.stage === 'confirmed' ? ['warn', 'Needs a chauffeur'] : b.stage === 'offered' ? ['info', 'Sent to ' + TX.chauffeur(b.offerTo).first] : [TX.stage(b).tone, { assigned: 'Assigned', on_way: 'On the way', waiting: 'Waiting', met: 'On board', in_progress: 'In progress', done: 'Completed', cancelled: 'Cancelled' }[b.stage]]);
  OF.Pill = ({ b }) => { const [t, l] = OF.pill(b); return html`<${EM.Pill} tone=${t} live=${TX.isLive(b)}>${l}</${EM.Pill}>`; };
  OF.route = (b) => (b.kind === 'tour' ? b.hours + ' hours from ' + b.from.name : b.kind === 'hourly' ? b.hours + ' hours from ' + b.from.name : b.from.name + ' to ' + b.to.name);
  OF.CHANNEL_ICON = (c) => (/WhatsApp/.test(c) ? 'message-circle' : /Website/.test(c) ? 'globe' : /App/.test(c) ? 'smartphone' : /Klook/.test(c) ? 'ticket' : /agent/i.test(c) ? 'briefcase' : 'hotel');
  OF.Channel = ({ c }) => html`<span class="row gap-6 small" style="min-width:0">${EM.icon(OF.CHANNEL_ICON(c), 15, { color: '#616161' })}<span class="ellipsis">${c}</span></span>`;

  /* send a job; chauffeurs without a phone in this demo answer by themselves after a moment */
  OF.send = (id, cid) => {
    TX.act.offer(id, cid);
    const c = TX.chauffeur(cid);
    EM.toast('Job sent to ' + c.name, { tone: 'success', sub: cid === 'daniel' ? 'Open the chauffeur app to accept it' : 'Waiting for the answer' });
    if (cid !== 'daniel') setTimeout(() => { const b = EM.state().bookings.find((x) => x.id === id); if (b && b.stage === 'offered' && b.offerTo === cid) { TX.act.accept(id); EM.toast(c.first + ' accepted', { tone: 'success', sub: 'The guest has the name, photo and plate' }); } }, 2200);
  };
  OF.autoAll = () => {
    const list = OF.open(EM.state()).filter((b) => b.stage === 'confirmed'); let n = 0; const skipped = [];
    list.forEach((b) => { const x = TX.suggest(EM.state(), b)[0]; if (x && x.can) { TX.act.offer(b.id, x.c.id); n++; if (x.c.id !== 'daniel') setTimeout(() => { const y = EM.state().bookings.find((z) => z.id === b.id); if (y && y.stage === 'offered') TX.act.accept(b.id); }, 1500 + n * 500); } else skipped.push(b); });
    EM.toast(n ? fmt.plural(n, 'job') + ' sent to the best match' : 'Nobody free fits', { tone: n ? 'success' : 'warn', sub: skipped.length ? skipped.map((b) => TX.guestName(b)).join(', ') + ': send to a partner' : 'Everyone is covered' });
  };
  OF.farmOut = (b, partner) => { EM.set((s) => { const x = s.bookings.find((y) => y.id === b.id); x.stage = 'assigned'; x.partner = partner; x.chauffeur = 'partner'; x.log.push({ t: EM.nowHM(), title: 'Sent to ' + partner, sub: 'Partner operator', who: 'office' }); }); EM.toast(partner + ' took the job', { tone: 'success', sub: 'They send the driver and plate by 18:00' }); };
  /* partner operators drive some jobs: give them a name everywhere a chauffeur is shown */
  const real = TX.chauffeur;
  TX.chauffeur = (id) => (id === 'partner' ? { id: 'partner', name: 'Partner operator', first: 'Partner', langs: ['English', 'Mandarin'], rating: 4.7, reviews: 60, trips: 200, car: { model: 'Coach', colour: 'White', plate: 'Sent by 18:00', vehicle: 'coach' } } : real(id));

  OF.PARTNER_OPS = [{ name: 'Straits Coach', sub: 'Coaches, 25 to 45 seats', price: 290 }, { name: 'Lion City Limo', sub: 'Alphard and V-Class', price: 84 }];

  /* who should drive: one card, used by the panel and the phone */
  OF.Suggest = ({ b, max = 3 }) => {
    const s = EM.useStore();
    const [all, setAll] = useState(false);
    if (b.stage === 'offered') return html`<div class="note info">${EM.icon('hourglass', 18)}<span class="grow">Waiting for ${TX.chauffeur(b.offerTo).name} to answer.</span><button type="button" class="btn btn-link btn-sm" style="padding:0;height:auto" onClick=${() => EM.set((x) => { const y = x.bookings.find((z) => z.id === b.id); y.stage = 'confirmed'; y.offerTo = null; })}>Take it back</button></div>`;
    const list = TX.suggest(s, b); const best = list[0];
    if (!best.can) return html`<div class="col gap-10"><div class="note warn">${EM.icon('triangle-alert', 18)}<span>None of your chauffeurs fits this job. ${b.adults + b.children > 13 ? 'It needs a coach.' : 'They are busy or the car is too small.'}</span></div>
      ${OF.PARTNER_OPS.filter((p) => (b.adults + b.children > 13) === /coach/i.test(p.name)).map((p) => html`<div key=${p.name} class="option-card" style="cursor:default"><span class="col gap-2 grow"><span class="small strong">${p.name}</span><span class="tiny muted">${p.sub} · charges you ${fmt.money(p.price, { dp: 0 })}</span></span><button type="button" class="btn btn-primary btn-sm" onClick=${() => OF.farmOut(b, p.name)}>Send to partner</button></div>`)}</div>`;
    return html`<div class="col gap-10">
      <div class="col gap-12" style="border:2px solid var(--ink);border-radius:16px;padding:14px 16px;background:#fff">
        <div class="row gap-12"><${EM.Avatar} name=${best.c.name} size=${44} tone="ink" /><span class="col gap-2 grow" style="min-width:0"><span class="row gap-6"><span class="h3">${best.c.name}</span><span class="tiny strong row gap-2">${EM.icon('star', 12, { fill: '#212121' })}${best.c.rating}</span></span><span class="tiny muted ellipsis">${best.c.car.model} · ${best.c.car.plate}</span></span><span class="tag ink">Best match</span></div>
        <div class="row gap-6 wrap">${best.checks.map((k) => html`<span key=${k.label} class="tag" style=${k.ok ? 'background:var(--ok-bg);color:var(--ok)' : 'background:var(--warn-bg);color:var(--warn)'}>${EM.icon(k.ok ? 'check' : 'minus', 12)}${k.label}</span>`)}</div>
        <button type="button" class="btn btn-primary btn-block" onClick=${() => OF.send(b.id, best.c.id)}>Send job to ${best.c.first}</button></div>
      ${list.slice(1, all ? 9 : max).map((x) => html`<div key=${x.c.id} class="row gap-10" style=${'padding:8px 4px;opacity:' + (x.can ? 1 : 0.55)}><${EM.Avatar} name=${x.c.name} size=${32} /><span class="col grow" style="min-width:0"><span class="small strong">${x.c.name}</span><span class="tiny muted ellipsis">${(x.checks.find((k) => !k.ok) || { label: x.c.langs.join(', ') }).label} · ${x.c.car.model}</span></span><button type="button" class="btn btn-secondary btn-xs" disabled=${!x.can} onClick=${() => OF.send(b.id, x.c.id)}>${x.can ? 'Send' : 'Not free'}</button></div>`)}
      ${!all && list.length > max && html`<button type="button" class="btn btn-link btn-sm" style="align-self:flex-start;padding:0 4px;color:var(--ink-soft)" onClick=${() => setAll(true)}>Show all ${list.length} chauffeurs</button>`}</div>`;
  };

  /* what needs a person now */
  OF.needs = (s) => [
    ...TX.myAlerts(s, 'office').filter((a) => /^SOS/.test(a.title)).map((a) => ({ icon: 'shield-alert', tone: 'danger', title: a.title, sub: a.body, cta: 'Call now', run: () => { EM.set((x) => { x.alerts = x.alerts.filter((y) => y.id !== a.id); }); EM.toast('Calling Daniel', { tone: 'info' }); } })),
    ...OF.open(s).map((b) => ({ id: b.id, icon: 'user-round-plus', tone: b.stage === 'offered' ? 'info' : 'warn', title: TX.guestName(b) + (b.stage === 'offered' ? ' is waiting for ' + TX.chauffeur(b.offerTo).first : ' needs a chauffeur'), sub: TX.whenLabel(b) + ' · ' + b.title, cta: 'Assign', to: b })),
    ...OF.late(s).map((b) => ({ id: b.id, icon: 'plane-landing', tone: 'info', title: b.flight.no + ' is ' + (fmt.toMins(b.flight.est) - fmt.toMins(b.flight.sched)) + ' min late', sub: 'Pickup for ' + TX.guestName(b) + ' moved to ' + b.flight.est + '. Nothing to do.', cta: 'See', to: b })),
    ...(s.inbox || []).filter((c) => c.status === 'Needs a person').map((c) => ({ icon: 'message-circle', tone: 'warn', title: c.name + ' needs a person', sub: c.msgs[c.msgs.length - 1].en, cta: 'Reply', chat: c.id })),
    ...OF.expiring().map(({ c, d }) => ({ icon: 'id-card', tone: 'warn', title: c.name + ', licence ends in ' + d.days + ' days', sub: d.name + '. Jobs stop on ' + fmt.dateShort(d.date), cta: 'Remind', run: () => EM.toast('Reminder sent to ' + c.first, { tone: 'success', sub: 'With a link to take a photo of the new licence' }) })),
  ];

  /* the inbox: replies and the assistant */
  OF.reply = (id, text) => EM.set((s) => { const c = s.inbox.find((x) => x.id === id); c.msgs.push({ human: true, t: EM.nowHM(), en: text }); c.mode = 'human'; c.status = 'With Sarah'; c.unread = 0; });
  OF.takeOver = (id, human) => EM.set((s) => { const c = s.inbox.find((x) => x.id === id); c.mode = human ? 'human' : 'ai'; c.status = human ? 'With Sarah' : 'Answered'; });
  OF.Bubbles = ({ c }) => html`<div class="col gap-10">${c.msgs.map((m, i) => { const us = m.ai || m.human; return html`<div key=${i} class="col gap-4" style=${'max-width:80%;align-self:' + (us ? 'flex-end' : 'flex-start')}>
    <div style=${'padding:9px 12px;border-radius:14px;background:' + (us ? (m.human ? '#212121' : '#E8F5EE') : '#fff') + ';color:' + (m.human ? '#fff' : 'inherit') + ';border:' + (us ? '0' : '1px solid var(--line)')}><div style="font-size:14px;line-height:20px">${m.zh || m.en}</div>${m.zh && html`<div class="tiny" style="opacity:.72;margin-top:5px">${m.en}</div>`}</div>
    <span class="micro muted" style=${us ? 'text-align:right' : ''}>${m.ai ? 'Assistant · ' : m.human ? 'Sarah · ' : ''}${m.t}</span></div>`; })}</div>`;
  /* the quote that comes out of a chat, ready to book */
  OF.bookFromChat = (c) => {
    const s = EM.state(); const id = 'EM-' + (570400 + s.bookings.length);
    TX.act.create({ id, kind: 'tour', title: 'Family day on Sentosa', tourId: 'family', hours: 6, stops: ['sentosa'], date: TX.day(2), time: '10:00', guest: { name: c.name, country: c.country }, lang: 'Mandarin', adults: 4, children: 2, bags: 0, from: { name: 'Orchard Lane Hotel', sub: '' }, to: { name: 'Orchard Lane Hotel', sub: '' }, tier: 'signature', vehicle: 'mpv', addons: {}, guide: false, chauffeur: null, stage: 'confirmed', paid: 'WeChat Pay', bookedOn: EM.TODAY }, 'WhatsApp');
    EM.set((x) => { const y = x.inbox.find((z) => z.id === c.id); y.msgs.push({ ai: true, t: EM.nowHM(), zh: '收到付款，谢谢！您的预订编号是 ' + id + '。司机信息会在前一天发给您。', en: 'Payment received, thank you. Your booking is ' + id + '. Chauffeur details arrive the day before.' }); y.status = 'Booked'; y.unread = 0; });
    EM.toast('Booked for ' + c.name, { tone: 'success', sub: id + ' · ' + fmt.money(TX.totalOf(EM.state().bookings.find((b) => b.id === id))) + ' paid with WeChat Pay' });
    return id;
  };
  /* cars on the map right now */
  OF.cars = (s) => OF.live(s).filter((b) => b.chauffeur && b.chauffeur !== 'partner').map((b) => {
    const c = TX.chauffeur(b.chauffeur); const isDay = b.stage === 'in_progress';
    const ends = b.stage === 'on_way' ? ['Tai Seng', b.from.name] : isDay ? ['Sentosa', 'Chinatown'] : [b.from.name, b.to.name];
    const path = TX.path(ends); const t = b.stage === 'waiting' ? 0 : b.id === TX.GOLDEN ? 0.35 : 0.6;
    return { b, c, path, at: b.stage === 'waiting' ? EM.geo.pt(b.from.name) : EM.geo.lerp(path, t), t };
  });
})();
