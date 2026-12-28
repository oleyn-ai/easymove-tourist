/* D01 · Trip detail: flight, chauffeur, meeting point, timeline, what was paid, and changes. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const TA = window.TA;

  function Trip({ params }) {
    const s = EM.useStore();
    const b = s.bookings.find((x) => x.id === params.id);
    if (!b) return html`<${EM.Screen} title="Booking" back="/trips"><${EM.Empty} icon="search-x" title="We could not find that booking" sub=${params.id} /></${EM.Screen}>`;
    const st = TX.stage(b);
    const c = b.chauffeur && TX.chauffeur(b.chauffeur);
    const q = { lines: TX.linesOf(b), total: TX.totalOf(b) };
    const v = TX.vehicle(b.vehicle), t = TX.tier(b.tier);
    const isTour = b.kind === 'tour' || b.kind === 'hourly';
    const places = isTour ? [b.from.name].concat((b.stops || []).map((x) => TX.stop(x).place)) : [b.from.name, b.to.name];
    const LEFT = b.stage === 'done' || b.stage === 'cancelled' ? [] : [
      !c && { time: b.date === EM.TODAY ? 'Within the hour' : fmt.dateShort(EM.addDays(b.date, -1)) + ', 18:00', title: 'Meet your chauffeur', sub: 'Name, photo, car and plate' },
      ['confirmed', 'offered', 'assigned', 'on_way'].includes(b.stage) && { time: (b.date === EM.TODAY ? '' : fmt.dateShort(b.date) + ', ') + (b.flight && b.kind === 'airport' ? b.flight.est || b.time : b.time), title: b.kind === 'airport' ? 'Met at Door 4 with your name' : isTour ? 'Your day starts at ' + b.from.name : 'Pickup at ' + b.from.name, sub: b.kind === 'airport' ? '60 minutes of free waiting' : '15 minutes of free waiting' },
      { time: '', title: isTour ? 'Back at ' + b.to.name : 'Arrive at ' + b.to.name, sub: isTour ? b.hours + ' hours, back by ' + fmt.hm(fmt.toMins(b.time) + b.hours * 60) : '' },
    ].filter(Boolean).map((x, k) => Object.assign(x, { state: k === 0 ? 'current' : 'todo' }));
    const items = b.log.filter((l) => l.who !== 'office').map((l) => ({ time: l.t, title: l.title, sub: l.sub, state: 'done' })).concat(LEFT);
    const manage = [
      ['clock-3', 'Change time or date', () => EM.toast('Change request sent', { tone: 'info', sub: 'Free up to 24 hours before. We confirm on WhatsApp.' })],
      ['map-pin-plus', isTour ? 'Add or remove stops' : 'Add a stop', () => (b.tourId ? EM.go('/tours/' + b.tourId) : EM.toast('Stop added request sent', { tone: 'info' }))],
      ['receipt', 'Receipt', () => EM.toast('Downloading receipt ' + b.id + '.pdf', { tone: 'success' })],
      ['share-2', 'Share trip with family', () => { try { navigator.clipboard.writeText('https://easymove.example/t/' + b.id); } catch (e) { /* demo */ } EM.toast('Trip link copied', { tone: 'success', sub: 'Family can follow the ride live, no app needed' }); }],
    ];
    const free = b.date !== EM.TODAY;
    const cancel = async () => { if (await EM.confirm({ title: 'Cancel this booking?', message: 'It is more than 24 hours before pickup, so you get a full refund of ' + fmt.money(q.total) + ' to ' + b.paid + '.', confirmLabel: 'Cancel booking', danger: true })) { TX.act.cancel(b.id); EM.toast('Booking cancelled', { tone: 'info', sub: 'Refund in 3 to 5 working days' }); } };
    return html`<${EM.Screen} title=${b.title} sub=${b.id} back="/trips" right=${html`<button type="button" class="icon-btn" aria-label="Help with this booking" onClick=${() => EM.go('/help')}>${EM.icon('headset', 22)}</button>`}>
      <div class="col gap-16">
        <div class="row between"><${EM.Pill} tone=${st.tone} live=${!!st.live}>${st.label}</${EM.Pill}><span class="small muted">${TX.whenLabel(b)}</span></div>
        ${b.kind === 'airport' && b.stage === 'waiting' && html`<a class="btn btn-primary btn-lg btn-block" href=${'#/trips/' + b.id + '/meet'}>${EM.icon('id-card', 20)}How to find ${c.first} at Door 4</a>`}
        ${b.stage === 'met' && html`<a class="btn btn-primary btn-lg btn-block" href=${'#/trips/' + b.id + '/live'}>${EM.icon('navigation', 20)}Track the ride</a>`}
        ${b.flight && html`<section class="m-card row gap-12" style="padding:14px 16px">
          <${TA.Ico} name=${b.kind === 'drop' ? 'plane-takeoff' : 'plane-landing'} />
          <span class="col gap-2 grow"><span class="small strong" style="font-size:14px">${b.flight.no} · ${b.kind === 'drop' ? 'to ' + b.flight.to : 'from ' + b.flight.from}</span>
            <span class="tiny muted">${b.kind === 'drop' ? 'Departs ' + b.flight.sched + ' from ' + b.flight.terminal + '. Pickup leaves 3 hours before.' : b.flight.status === 'landed' ? 'Landed ' + b.flight.est + ', ' + b.flight.terminal + ' · belt ' + b.flight.belt : 'Arrives ' + b.flight.sched}</span></span>
          ${b.flight.status === 'landed' ? html`<${EM.Pill} tone="ok">Landed</${EM.Pill}>` : html`<${EM.Pill} tone="neutral">Tracking</${EM.Pill}>`}
        </section>`}
        <section class="m-card col gap-12" style="padding:16px">
          ${c ? html`<a href=${'#/chauffeur/' + c.id} style="color:inherit"><${TA.ChauffeurRow} c=${c} right=${EM.icon('chevron-right', 18, { color: '#9E9E9E' })} /></a>
              <div class="row gap-8">
                <a class="btn btn-secondary grow" href=${'#/trips/' + b.id + '/chat'}>${EM.icon('message-circle', 18)}Message</a>
                <button type="button" class="btn btn-secondary grow" onClick=${() => EM.toast('Calling ' + c.first + ' through the app', { tone: 'info', sub: 'Numbers stay private on both sides' })}>${EM.icon('phone', 18)}Call</button></div>`
          : html`<div class="row gap-12"><${TA.Ico} name="user-round" /><span class="col gap-2 grow"><span class="small strong" style="font-size:14px">Your chauffeur</span><span class="tiny muted">Assigned and introduced the day before, by 18:00. Speaks ${b.lang}.</span></span></div>`}
        </section>
        <div style="height:170px;border-radius:16px;overflow:hidden;border:1px solid var(--line)"><${TX.RouteMap} places=${places} height=${170} /></div>
        <section class="m-card col gap-12"><h2 class="section-t">Timeline</h2><${EM.Timeline} items=${items} /></section>
        <section class="m-card col gap-10">
          <h2 class="section-t">Your booking</h2>
          <div class="row gap-12"><${TX.VehicleArt} kind=${b.vehicle} w=${88} /><span class="col gap-2"><span class="small strong" style="font-size:14px">${t.name} · ${v.name}</span><span class="tiny muted">${b.tier === 'prestige' && v.prestige ? v.prestige : v.model}</span><span class="tiny muted">${TX.paxLabel(b)}${b.bags ? ' · ' + fmt.plural(b.bags, 'bag') : ''}</span></span></div>
          ${b.note && html`<div class="note neutral">${EM.icon('sticky-note', 16)}<span>${b.note}</span></div>`}
          <${EM.Summary} rows=${q.lines.map((l) => [l[0], l[2] || fmt.money(l[1])])} total=${['Paid with ' + b.paid, fmt.money(q.total)]} />
        </section>
        ${b.stage !== 'done' && b.stage !== 'cancelled' && html`<section class="col gap-2">
          <h2 class="section-t" style="margin-bottom:6px">Manage</h2>
          <div class="list m-card" style="padding:0 16px">${manage.map(([ic, label, fn]) => html`<button type="button" key=${label} class="list-row" onClick=${fn}><span class="ico">${EM.icon(ic, 18)}</span><span class="grow small strong">${label}</span>${EM.icon('chevron-right', 18, { color: '#9E9E9E' })}</button>`)}</div>
          ${free && html`<button type="button" class="btn btn-link mt-8" style="color:var(--red-deep)" onClick=${cancel}>Cancel booking</button>`}
        </section>`}
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/trips/:id', Trip, { code: 'D01', title: 'Trip detail', flow: 'trip', surface: 'app', demo: '/trips/EM-570318' });
})();
