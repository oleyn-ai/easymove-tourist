/* E02 · Tour detail and "build your day": reorder, add or remove stops, add tickets, then book. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, useState } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const TA = window.TA;

  function Tour({ params }) {
    const s = EM.useStore();
    const t = TX.tour(params.id) || TX.TOURS[0];
    const [stops, setStops] = useState(t.stops.slice());
    const [tickets, setTickets] = useState([]);
    const used = EM.sum(stops, (x) => TX.stop(x).mins) + (stops.length + 1) * 25;
    const hours = Math.max(t.hours, Math.ceil(used / 60));
    const draft = { kind: 'tour', vehicle: 'mpv', tier: 'signature', hours, guide: true, addons: { childseat: 1, booster: 1 }, tickets: tickets.filter((x) => stops.includes(x)).map((x) => ({ stop: x, adults: 2, children: 2 })) };
    const q = TX.quote(draft);
    let clock = fmt.toMins(t.id === 'night' ? '18:30' : '09:00');
    const plan = stops.map((x) => { clock += 25; const st = TX.stop(x); const at = fmt.hm(clock); clock += st.mins; return { st, at }; });
    const move = (i, dir) => { const a = stops.slice(); const j = i + dir; if (j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; setStops(a); };
    const others = TX.STOPS.filter((x) => !stops.includes(x.id) && (!!x.evening === (t.id === 'night')));
    const book = () => { TA.startTour(t.id); TA.setDraft((d) => { d.stops = stops.slice(); d.hours = hours; d.tickets = draft.tickets; }); EM.go('/book/details'); };
    return html`<${EM.Screen} header=${null} pad=${false}
      footer=${html`<div class="row gap-12"><span class="col grow"><span class="tiny muted">${hours} hours, guide${draft.tickets.length ? ' and tickets' : ''} included</span><span class="price-lg">${fmt.money(q.total)}</span></span>
        <button type="button" class="btn btn-primary btn-lg" style="min-width:150px" onClick=${book}>Book this day</button></div>`}>
      <div style="position:relative">
        ${t.photo ? html`<${TX.Photo} src=${t.photo} h=${230} radius=${0} />` : html`<div style="height:230px"><${TX.RouteMap} places=${[s.hotel.name].concat(stops.map((x) => TX.stop(x).place))} height=${230} pad=${{ t: 70, r: 30, b: 30, l: 30 }} /></div>`}
        <button type="button" class="icon-btn round" style="position:absolute;top:calc(12px + env(safe-area-inset-top));left:16px;background:#fff;box-shadow:var(--sh-marker)" aria-label="Back" onClick=${() => EM.back('/tours')}>${EM.icon('chevron-left', 24)}</button>
      </div>
      <div class="col gap-20" style="padding:18px 20px 24px">
        <div class="col gap-6"><h1 class="h1">${t.name}</h1><span class="body muted">${t.blurb}</span>
          <div class="row gap-8 wrap mt-4"><span class="tag">${EM.icon('clock-3', 12)}${hours} hours</span><span class="tag">${EM.icon('car-front', 12)}Private car</span><span class="tag">${EM.icon('languages', 12)}Guide in Mandarin or English</span><span class="tag">${EM.icon('hotel', 12)}From your hotel</span></div></div>
        ${t.photo && html`<div style="height:170px;border-radius:16px;overflow:hidden;border:1px solid var(--line)"><${TX.RouteMap} places=${[s.hotel.name].concat(stops.map((x) => TX.stop(x).place))} height=${170} /></div>`}
        <section class="col gap-10">
          <div class="row-b between"><h2 class="section-t">Your day</h2><span class="tiny muted">Reorder or remove stops</span></div>
          ${plan.map(({ st, at }, i) => html`<div key=${st.id} class="row gap-12" style="padding:12px 12px 12px 14px;background:#fff;border:1px solid var(--line);border-radius:14px">
            <span class="col" style="align-items:center;width:40px;flex:none"><span class="sora tnum small" style="font-weight:700">${at}</span><span class="micro muted">${st.mins} min</span></span>
            ${st.photo ? html`<span aria-hidden="true" style=${'width:52px;height:52px;flex:none;border-radius:10px;background:#ddd url(' + EM.asset('photos/' + st.photo) + ') center/cover'}></span>` : null}
            <span class="col gap-2 grow" style="min-width:0"><span class="small strong" style="font-size:14px">${st.name}</span><span class="tiny muted">${st.desc}</span>
              ${st.ticket && html`<label class="row gap-6 tiny strong mt-4"><input type="checkbox" checked=${tickets.includes(st.id)} onChange=${() => setTickets(tickets.includes(st.id) ? tickets.filter((x) => x !== st.id) : tickets.concat([st.id]))} />${st.ticket.name} tickets, ${fmt.money(st.ticket.adult, { dp: 0 })} adult, ${fmt.money(st.ticket.child, { dp: 0 })} child</label>`}</span>
            <span class="col gap-2">
              <button type="button" class="icon-btn" style="width:30px;height:28px" aria-label=${'Move ' + st.name + ' earlier'} disabled=${i === 0} onClick=${() => move(i, -1)}>${EM.icon('chevron-up', 18)}</button>
              <button type="button" class="icon-btn" style="width:30px;height:28px" aria-label=${'Remove ' + st.name} disabled=${stops.length <= 1} onClick=${() => setStops(stops.filter((x) => x !== st.id))}>${EM.icon('x', 16)}</button>
            </span></div>`)}
          <div class="row gap-8" style="padding-left:4px"><span class="tiny muted">Back at ${s.hotel.name} by ${fmt.hm(clock + 25)}</span></div>
        </section>
        ${others.length > 0 && html`<section class="col gap-10"><h2 class="section-t">Add a stop</h2>
          <div class="row gap-10 scroll-x" style="margin:0 -20px;padding:0 20px 2px;scrollbar-width:none">${others.map((x) => html`<button type="button" key=${x.id} class="col" style="width:132px;flex:none;padding:0;border:1px solid var(--line);border-radius:14px;background:#fff;overflow:hidden;text-align:left" onClick=${() => setStops(stops.concat([x.id]))}>
            <span style=${'height:84px;background:#ddd url(' + EM.asset('photos/' + (x.photo || 'merlion-day.jpg')) + ') center/cover'}></span>
            <span class="col gap-2" style="padding:8px 10px 10px"><span class="tiny strong ellipsis">${x.name}</span><span class="row gap-4 micro" style="color:var(--red-deep);font-weight:600">${EM.icon('plus', 12)}Add · ${x.mins} min</span></span></button>`)}</div></section>`}
        <section class="m-card col gap-8"><h2 class="section-t">Included</h2>
          ${['Your own chauffeur and car for the whole day', 'Chauffeur who is an STB-licensed tourist guide', 'Tolls, parking, fuel and waiting time', 'Water, Wi-Fi and child seats on request', 'Free changes up to 24 hours before'].map((x) => html`<span key=${x} class="row gap-8 small">${EM.icon('check', 16, { color: '#1E7F4F' })}${x}</span>`)}</section>
        <${EM.Summary} rows=${q.lines.map((l) => [l[0], fmt.money(l[1])])} total=${['For your family of 4', fmt.money(q.total)]} />
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/tours/:id', Tour, { code: 'E02', title: 'Tour detail, build your day', flow: 'tours', surface: 'app', demo: '/tours/highlights' });
})();
