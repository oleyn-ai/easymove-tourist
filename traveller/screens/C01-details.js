/* C01 · Book step 1: what kind of ride, when, where, who is travelling. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, useState } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const TA = window.TA;

  const PLACES = ['Marina Grove Hotel', 'Changi Airport', 'Jewel Changi', 'Gardens by the Bay', 'Sentosa', 'Orchard Road', 'Chinatown', 'Marina Bay Cruise Centre', 'Singapore Zoo', 'Botanic Gardens'];

  function PlacePicker({ close, onPick, current }) {
    const [q, setQ] = useState('');
    const list = PLACES.filter((p) => p.toLowerCase().includes(q.toLowerCase()));
    return html`<div class="modal-bd col gap-10" style="padding-top:0">
      <${EM.Search} value=${q} onInput=${setQ} placeholder="Hotel, attraction or address" />
      <div class="list">${list.map((p) => html`<button type="button" key=${p} class="list-row" onClick=${() => { onPick(p); close(); }}>
        <span class="ico">${EM.icon(p === 'Marina Grove Hotel' ? 'hotel' : /Changi/.test(p) ? 'plane' : 'map-pin', 18)}</span>
        <span class="grow small strong">${p}</span>${current === p ? EM.icon('check', 18, { color: '#EB2127' }) : null}</button>`)}
        ${!list.length && html`<div class="tiny muted" style="padding:12px 0">No match. In the real app this searches every address in Singapore.</div>`}</div></div>`;
  }

  function Details() {
    const s = EM.useStore();
    const d = s.draft || TA.ensureDraft();
    const [flightNo, setFlightNo] = useState(d.flight ? d.flight.no : d.kind === 'drop' ? 'SQ830' : '');
    const kinds = [['drop', 'Airport'], ['hourly', 'By the hour'], ['transfer', 'Point to point']];
    const setKind = (k) => EM.set((st) => { st.draft = TA.newDraft(k === 'drop' && d.kind === 'airport' ? 'airport' : k); });
    const up = (fn) => TA.setDraft(fn);
    const isAir = d.kind === 'airport' || d.kind === 'drop';
    const flight = isAir ? TA.lookupFlight(flightNo) : null;
    const pick = (field) => EM.sheet({ title: field === 'from' ? 'Pickup' : 'Drop-off', render: (close) => EM.h(PlacePicker, { close, current: d[field].name, onPick: (p) => up((x) => { x[field] = { name: p, sub: p === s.hotel.name ? s.hotel.address : '' }; }) }) });
    const ok = (d.kind === 'tour' || d.kind === 'hourly' || (d.from.name && d.to.name)) && (!isAir || flight);
    const next = () => { up((x) => { x.flight = flight ? { no: flight.no, from: flight.from, sched: flight.sched, terminal: flight.terminal } : null; if (TX.vehicle(x.vehicle).pax < x.adults + x.children || TX.vehicle(x.vehicle).bags < x.bags) x.vehicle = TX.vehicleFor(x.adults + x.children, x.bags).id; }); EM.go('/book/experience'); };
    const placeRow = (field, label, icon) => html`<button type="button" class="row gap-12" style="min-height:60px;padding:8px 14px;border:0;background:none;width:100%;text-align:left" onClick=${() => pick(field)}>
      ${EM.icon(icon, 20, { color: field === 'from' ? '#EB2127' : '#212121' })}
      <span class="col grow" style="min-width:0"><span class="tiny muted">${label}</span><span class="small strong ellipsis" style="font-size:14px">${d[field].name || 'Choose a place'}</span></span>
      ${EM.icon('chevron-right', 18, { color: '#9E9E9E' })}</button>`;
    const days = [0, 1, 2, 3, 4].map((i) => EM.addDays(EM.TODAY, i));
    return html`<${EM.Screen} title=${d.kind === 'tour' ? d.title : 'Book a ride'} sub="Step 1 of 3" back=${d.kind === 'tour' ? '/tours/' + d.tourId : '/home'}
      footer=${html`<button type="button" class="btn btn-primary btn-lg btn-block" disabled=${!ok} onClick=${next}>Continue</button>`}>
      <div class="col gap-20">
        ${d.kind !== 'tour' && html`<${EM.Tabs} kind="seg" block=${true} value=${isAir ? 'drop' : d.kind} onChange=${setKind} tabs=${kinds.map(([id, label]) => ({ id, label }))} />`}
        ${isAir && html`<div class="col gap-10">
          <${EM.Tabs} kind="underline" value=${d.kind} onChange=${(k) => EM.set((st) => { st.draft = TA.newDraft(k); })} tabs=${[{ id: 'drop', label: 'To the airport' }, { id: 'airport', label: 'From the airport' }]} />
          <${EM.Field} label="Flight number" hint=${flight ? '' : 'For example SQ830'}><div class="input-wrap"><span class="lead">${EM.icon(d.kind === 'drop' ? 'plane-takeoff' : 'plane-landing', 18)}</span><input class="input lg" value=${flightNo} onInput=${(e) => setFlightNo(e.target.value.toUpperCase())} placeholder="SQ830" aria-label="Flight number" /></div></${EM.Field}>
          ${flight && html`<div class="note ok">${EM.icon('plane', 18)}<span><b>${flight.no}</b> · ${d.kind === 'drop' ? 'Departs Changi ' + flight.terminal : flight.from + ' to Changi ' + flight.terminal} · ${flight.sched}${d.kind === 'airport' ? '. We track the flight and move your pickup if it is early or late.' : '. We suggest leaving 3 hours before.'}</span></div>`}
        </div>`}
        <div class="col" style="background:#fff;border:1px solid var(--line);border-radius:14px">
          ${d.kind !== 'hourly' && d.kind !== 'tour' ? html`${placeRow('from', 'Pickup', 'circle-dot')}<div style="height:1px;background:var(--line-soft);margin-left:46px"></div>${placeRow('to', 'Drop-off', 'map-pin')}` : placeRow('from', 'Pickup', 'circle-dot')}
        </div>
        <div class="col gap-10">
          <span class="label">${d.kind === 'drop' ? 'Pickup at the hotel' : 'Date'}</span>
          <div class="row gap-8 scroll-x" style="margin:0 -20px;padding:0 20px;scrollbar-width:none">${days.map((iso) => html`<button type="button" key=${iso} onClick=${() => up({ date: iso })} aria-pressed=${d.date === iso}
            class="col center" style=${'width:64px;height:68px;flex:none;border-radius:14px;border:1.5px solid ' + (d.date === iso ? 'var(--red)' : 'var(--line)') + ';background:' + (d.date === iso ? 'var(--red-tint)' : '#fff')}>
            <span class="tiny muted">${iso === EM.TODAY ? 'Today' : fmt.dayShort(iso).split(' ')[0]}</span><span class="sora" style="font-size:20px;font-weight:700">${Number(iso.slice(8))}</span></button>`)}</div>
          <div class="row gap-10">
            <${EM.Field} label="Time"><input class="input" type="time" value=${d.time} onInput=${(e) => up({ time: e.target.value })} /></${EM.Field}>
            ${(d.kind === 'hourly' || d.kind === 'tour') && html`<${EM.Field} label="Hours"><select class="select" value=${String(d.hours)} onChange=${(e) => up({ hours: Number(e.target.value) })}>${[3, 4, 5, 6, 8, 10].map((n) => html`<option key=${n} value=${String(n)}>${n} hours${n >= 8 ? ' (pay for ' + (n - 1) + ')' : ''}</option>`)}</select></${EM.Field}>`}
          </div>
        </div>
        <div class="col" style="background:#fff;border:1px solid var(--line);border-radius:14px;padding:4px 14px">
          <${TA.Stepper} label="Adults" value=${d.adults} min=${1} max=${12} onChange=${(v) => up({ adults: v })} />
          <div style="height:1px;background:var(--line-soft)"></div>
          <${TA.Stepper} label="Children" sub="Under 12" value=${d.children} max=${8} onChange=${(v) => up({ children: v })} />
          ${isAir && html`<div style="height:1px;background:var(--line-soft)"></div><${TA.Stepper} label="Large bags" sub="Suitcases, strollers, golf bags" value=${d.bags} max=${20} onChange=${(v) => up({ bags: v })} />`}
        </div>
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/book/details', Details, { code: 'C01', title: 'Book: trip details', flow: 'book', surface: 'app' });
})();
