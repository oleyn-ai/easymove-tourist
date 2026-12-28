/* C04 · Book step 4: review the trip, the all-in price and the promises, then pay. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, useState } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const TA = window.TA;

  function Review() {
    const s = EM.useStore();
    const d = s.draft || TA.ensureDraft();
    const [paying, setPaying] = useState(false);
    const q = TX.quote(d);
    const v = TX.vehicle(d.vehicle), t = TX.tier(d.tier);
    const isAir = d.kind === 'airport' || d.kind === 'drop';
    const pay = async () => {
      setPaying(true);
      await EM.sleep(1100);
      const id = 'EM-' + String(570360 + s.bookings.length * 7), x = s.draft || d;
      TX.act.create({ id, guestId: 'chen', guest: { name: s.user.name, country: 'China' }, kind: x.kind, title: TA.draftTitle(x), tourId: x.tourId, date: x.date, time: x.time, hours: x.kind === 'hourly' || x.kind === 'tour' ? x.hours : undefined,
        flight: x.flight, from: x.from, to: x.kind === 'tour' || x.kind === 'hourly' ? { name: x.from.name, sub: 'Back at the end' } : x.to, stops: x.stops, guide: x.guide, tickets: x.tickets,
        tier: x.tier, vehicle: x.vehicle, adults: x.adults, children: x.children, bags: x.bags, addons: x.addons, note: x.note,
        chauffeur: null, stage: 'confirmed', lang: x.lang || s.prefs.chauffeurLang, paid: (TA.PAY.find((p) => p.id === x.payment) || TA.PAY[0]).label, bookedOn: EM.TODAY }, 'App');
      EM.set((st) => { st.draft = null; });
      EM.go('/book/done/' + id, { replace: true });
    };
    const row = (icon, label, value) => html`<div class="row gap-12" style="padding:10px 0"><span style="width:20px;display:flex;justify-content:center">${EM.icon(icon, 18, { color: '#616161' })}</span><span class="grow col gap-2"><span class="tiny muted">${label}</span><span class="small strong" style="font-size:14px">${value}</span></span></div>`;
    return html`<${EM.Screen} title="Review and pay" sub="Step 3 of 3" back="/book/experience"
      footer=${html`<button type="button" class="btn btn-primary btn-lg btn-block" disabled=${paying} onClick=${pay}>${paying ? html`<span class="spin">${EM.icon('loader-circle', 18)}</span>Confirming with ${(TA.PAY.find((p) => p.id === d.payment) || TA.PAY[0]).label}` : 'Pay ' + fmt.money(q.total)}</button>`}>
      <div class="col gap-20">
        <section class="m-card col" style="padding:6px 16px">
          ${row(TX.kindIcon(d.kind), TA.draftTitle(d), d.kind === 'tour' || d.kind === 'hourly' ? d.hours + ' hours from ' + d.from.name : d.from.name + ' to ' + d.to.name)}
          ${d.flight && row('plane', 'Flight', d.flight.no + ' · ' + (d.kind === 'drop' ? 'departs ' : 'arrives ') + d.flight.sched + ', ' + d.flight.terminal)}
          ${row('calendar', 'When', fmt.date(d.date) + ' · ' + d.time)}
          ${row('users', 'Travellers', TX.paxLabel(d) + (isAir ? ' · ' + fmt.plural(d.bags, 'bag') : ''))}
          ${row('car-front', t.name + ' experience', (d.tier === 'prestige' && v.prestige ? v.prestige : v.model) + ' · speaks ' + (d.lang || s.prefs.chauffeurLang))}
          ${d.kind === 'tour' && d.stops.length > 0 && row('map', 'Stops', d.stops.map((x) => TX.stop(x).name).join(' · '))}
        </section>
        <${EM.Summary} rows=${q.lines.map((l) => [l[0], l[2] || fmt.money(l[1])])} total=${['Total, all-in', fmt.money(q.total)]} />
        <a class="m-card row gap-12" href="#/book/extras" style="color:inherit;padding:14px 16px"><${TA.Ico} name="circle-plus" /><span class="col gap-2 grow"><span class="small strong" style="font-size:14px">Extras and notes</span><span class="tiny muted">${(() => { const n = Object.entries(d.addons || {}).filter((a) => a[1]).map(([k, c]) => TX.addon(k).name + (c > 1 ? ' × ' + c : '')); return n.length ? n.join(', ') : 'eSIM, porter, flowers, a note for your chauffeur'; })()}</span></span><span class="small strong" style="color:var(--red-deep)">Change</span></a>
        <div class="col gap-10">
          <h2 class="section-t">Pay with</h2>
          ${TA.PAY.map((p) => html`<button type="button" key=${p.id} class=${'option-card ' + (d.payment === p.id ? 'on' : '')} onClick=${() => TA.setDraft({ payment: p.id })} aria-pressed=${d.payment === p.id}>
            <${TA.Ico} name=${p.icon} /><span class="col gap-2 grow"><span class="small strong" style="font-size:14px">${p.label}</span><span class="tiny muted">${p.sub}</span></span>
            <span style=${'width:22px;height:22px;border-radius:999px;flex:none;border:' + (d.payment === p.id ? '7px solid var(--red)' : '2px solid #BDBDBD')}></span></button>`)}
        </div>
        <ul class="col gap-8" style="margin:0;padding:0;list-style:none">
          ${[['shield-check', 'Free cancellation up to 24 hours before pickup'], ['clock-3', isAir && d.kind === 'airport' ? '60 minutes of free waiting after your flight lands' : '15 minutes of free waiting at pickup'], ['receipt', 'Charged in SGD. Your bank may show it in your own currency'], ['headset', 'Help on WhatsApp in your language, day and night']]
            .map(([ic, tx]) => html`<li key=${tx} class="row gap-10 small">${EM.icon(ic, 18, { color: '#1E7F4F' })}${tx}</li>`)}
        </ul>
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/book/review', Review, { code: 'C04', title: 'Book: review and pay', flow: 'book', surface: 'app' });
})();
