/* Traveller app: shared helpers, the booking draft and small components. Loaded before the screens. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, h } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const TA = (window.TA = window.TA || {});

  TA.mine = (s) => s.bookings.filter(TX.isMine).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  TA.booking = (id) => EM.state().bookings.find((b) => b.id === id);
  TA.greeting = () => { const m = EM.fmt.toMins(EM.nowHM()); return m < 720 ? 'Good morning' : m < 1080 ? 'Good afternoon' : 'Good evening'; };

  /* ---------- the booking draft ---------- */
  TA.newDraft = (kind, extra = {}) => {
    const s = EM.state();
    const base = {
      kind, date: EM.addDays(EM.TODAY, 2), time: kind === 'tour' ? '09:00' : '18:30', hours: kind === 'tour' ? 8 : 4,
      from: { name: s.hotel.name, sub: s.hotel.address }, to: { name: '', sub: '' },
      adults: 2, children: 2, bags: kind === 'airport' || kind === 'drop' ? 4 : 0,
      vehicle: 'mpv', tier: 'signature', addons: { childseat: 1, booster: 1 }, guide: false, tickets: [], stops: [], payment: 'alipay', flight: null,
    };
    if (kind === 'airport') { base.from = { name: 'Changi Airport', sub: 'Terminal from your flight' }; base.to = { name: s.hotel.name, sub: s.hotel.address }; }
    if (kind === 'drop') { base.to = { name: 'Changi Airport', sub: 'Departure Hall' }; }
    return Object.assign(base, extra);
  };
  /* every booking step works on its own (the guide links straight to it): start a sample draft if none */
  TA.ensureDraft = () => {
    const s = EM.state();
    if (s.draft) return s.draft;
    const t = TX.tour('night');
    const d = TA.newDraft('tour', { tourId: 'night', hours: t.hours, stops: t.stops.slice(), title: t.name, time: '18:30', guide: true });
    EM.set((st) => { st.draft = d; });
    return d;
  };
  TA.setDraft = (fn) => EM.set((st) => { st.draft = st.draft || TA.newDraft('hourly'); if (typeof fn === 'function') fn(st.draft); else Object.assign(st.draft, fn); });
  TA.startTour = (tourId) => {
    const t = TX.tour(tourId);
    EM.set((st) => { st.draft = TA.newDraft('tour', { tourId, hours: t.hours, stops: t.stops.slice(), title: t.name, time: tourId === 'night' ? '18:30' : '09:00', guide: true }); });
  };
  TA.draftTitle = (d) => (d.kind === 'tour' ? (d.title || 'Day tour') : d.kind === 'airport' ? 'Airport pickup' : d.kind === 'drop' ? 'Airport drop-off' : d.kind === 'transfer' ? 'Point to point' : 'Chauffeur by the hour');

  /* sample flight lookup: any flight number returns plausible details */
  const FLIGHTS = {
    SQ833: { from: 'Shanghai Pudong (PVG)', sched: '14:05', terminal: 'T3' }, SQ830: { from: 'Shanghai Pudong (PVG)', to: 'Shanghai Pudong (PVG)', sched: '13:25', terminal: 'T3' }, MU567: { from: 'Shanghai Pudong (PVG)', sched: '16:40', terminal: 'T3' },
    CA403: { from: 'Beijing Capital (PEK)', sched: '13:15', terminal: 'T3' }, GA824: { from: 'Jakarta (CGK)', sched: '11:10', terminal: 'T3' },
    QF81: { from: 'Sydney (SYD)', sched: '17:50', terminal: 'T1' }, AI2380: { from: 'Delhi (DEL)', sched: '08:25', terminal: 'T2' },
  };
  TA.lookupFlight = (no) => {
    const k = String(no || '').toUpperCase().replace(/\s+/g, '');
    if (!/^[A-Z0-9]{2}\d{1,4}$/.test(k)) return null;
    const f = FLIGHTS[k] || { from: 'Hong Kong (HKG)', sched: '15:30', terminal: 'T1' };
    return Object.assign({ no: k.slice(0, 2) + k.slice(2) }, f);
  };

  /* ---------- small components ---------- */
  TA.Ico = ({ name, tone = '', size = 20 }) => html`<span class=${'ico ' + tone} style="width:40px;height:40px;border-radius:12px;flex:none;display:inline-flex;align-items:center;justify-content:center;background:${tone === 'ink' ? '#212121' : tone === 'red' ? 'var(--red-tint)' : 'var(--paper-alt)'};color:${tone === 'ink' ? '#fff' : tone === 'red' ? 'var(--red-deep)' : 'var(--ink)'}">${EM.icon(name, size)}</span>`;

  TA.Stepper = ({ label, sub, value, min = 0, max = 9, onChange }) => html`<div class="row between gap-12" style="min-height:56px">
    <span class="col gap-2"><span class="small strong" style="font-size:14px">${label}</span>${sub && html`<span class="tiny muted">${sub}</span>`}</span>
    <span class="row gap-12">
      <button type="button" class="icon-btn round" style="border:1.5px solid var(--line);width:36px;height:36px" aria-label=${'Fewer ' + label.toLowerCase()} disabled=${value <= min} onClick=${() => onChange(value - 1)}>${EM.icon('minus', 18)}</button>
      <span class="sora tnum" style="min-width:18px;text-align:center;font-size:17px;font-weight:600">${value}</span>
      <button type="button" class="icon-btn round" style="border:1.5px solid var(--line);width:36px;height:36px" aria-label=${'More ' + label.toLowerCase()} disabled=${value >= max} onClick=${() => onChange(value + 1)}>${EM.icon('plus', 18)}</button>
    </span>
  </div>`;

  TA.FlowSteps = ({ i }) => html`<div class="row gap-6" aria-label=${'Step ' + i + ' of 3'} style="padding:0 20px 12px;background:#fff">${[1, 2, 3].map((n) => html`<span key=${n} style=${'flex:1;height:3px;border-radius:2px;background:' + (n <= i ? 'var(--red)' : 'var(--line)')}></span>`)}</div>`;

  TA.ChauffeurRow = ({ c, sub, right, dark }) => html`<div class="row gap-12">
    <span class="avatar ink" style="width:48px;height:48px;font-size:16px;${dark ? 'background:#3A3A3A;' : ''}border-radius:999px;font-family:var(--sora);flex:none">${fmt.initials(c.name)}</span>
    <span class="col gap-2 grow" style="min-width:0">
      <span class="row gap-6"><span class="h3">${c.name}</span><span class="row gap-2 tiny strong">${EM.icon('star', 13, { fill: dark ? '#fff' : '#212121', color: dark ? '#fff' : '#212121' })}${c.rating.toFixed(1)}</span>${c.guide ? html`<span class="tag info" title="Licensed tourist guide">${EM.icon('badge-check', 12)}Guide</span>` : null}</span>
      <span class="tiny muted ellipsis">${sub || c.car.colour + ' ' + c.car.model + ' · ' + c.car.plate}</span>
    </span>
    ${right}
  </div>`;

  TA.TripCard = ({ b }) => {
    const st = TX.stage(b);
    const c = b.chauffeur && TX.chauffeur(b.chauffeur);
    const href = b.stage === 'waiting' ? '/trips/' + b.id + '/meet' : b.stage === 'met' ? '/trips/' + b.id + '/live' : '/trips/' + b.id;
    return html`<a class="m-card col gap-12" href=${'#' + href} style="color:inherit;padding:16px">
      <div class="row between gap-8"><${EM.Pill} tone=${st.tone} live=${!!st.live}>${st.label}</${EM.Pill}><span class="tiny muted">${TX.whenLabel(b)}</span></div>
      <div class="row gap-12">
        <${TA.Ico} name=${TX.kindIcon(b.kind)} tone=${TX.isLive(b) ? 'red' : ''} />
        <span class="col gap-2 grow" style="min-width:0"><span class="h3 ellipsis">${b.title}${b.flight ? ' · ' + b.flight.no : ''}</span>
          <span class="tiny muted ellipsis">${b.kind === 'tour' ? b.stops.map((x) => TX.stop(x).name.replace(' and lunch', '')).join(', ') : b.from.name + ' to ' + b.to.name}</span></span>
      </div>
      ${c ? html`<div class="row gap-10" style="border-top:1px solid var(--line-soft);padding-top:12px">
          <span class="avatar ink" style="width:32px;height:32px;font-size:12px;border-radius:999px;font-family:var(--sora)">${fmt.initials(c.name)}</span>
          <span class="tiny grow"><b>${c.first}</b> · ${c.car.model} · ${c.car.plate}</span>
          ${EM.icon('chevron-right', 18, { color: '#9E9E9E' })}</div>`
      : html`<span class="tiny muted" style="border-top:1px solid var(--line-soft);padding-top:12px">Chauffeur details arrive the day before, by 18:00</span>`}
    </a>`;
  };

  TA.Section = ({ title, action, children, id }) => html`<section class="col gap-10" aria-labelledby=${id}>
    <div class="row-b between"><h2 id=${id} class="section-t">${title}</h2>${action}</div>${children}</section>`;

  TA.PAY = [
    { id: 'alipay', label: 'Alipay+', sub: 'Linked to +86 138 •• 4409', icon: 'wallet' },
    { id: 'wechat', label: 'WeChat Pay', sub: 'Pay in your WeChat app', icon: 'message-circle' },
    { id: 'visa', label: 'Visa •• 8821', sub: 'Expires 08/28', icon: 'credit-card' },
    { id: 'apple', label: 'Apple Pay', sub: 'Face ID on this phone', icon: 'smartphone' },
  ];
})();
