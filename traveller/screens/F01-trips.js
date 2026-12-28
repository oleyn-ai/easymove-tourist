/* F01 · Trips: everything booked for this stay, upcoming and past. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, useState } = EM;
  const TA = window.TA;

  function Trips() {
    const s = EM.useStore();
    const [tab, setTab] = useState('upcoming');
    const sorted = TA.mine(s);
    const up = sorted.filter((b) => b.stage !== 'done' && b.stage !== 'cancelled');
    const past = sorted.filter((b) => b.stage === 'done' || b.stage === 'cancelled').reverse();
    const list = tab === 'upcoming' ? up : past;
    return html`<${EM.Screen} title="Trips" tab="trips" right=${html`<a class="icon-btn" aria-label="Book a ride" href="#/home">${EM.icon('plus', 22)}</a>`}>
      <div class="col gap-14">
        <${EM.Tabs} kind="seg" block=${true} value=${tab} onChange=${setTab} tabs=${[{ id: 'upcoming', label: 'Upcoming', count: up.length }, { id: 'past', label: 'Past', count: past.length }]} />
        ${list.length ? list.map((b) => html`<${TA.TripCard} key=${b.id} b=${b} />`)
          : html`<${EM.Empty} icon="calendar" title=${tab === 'upcoming' ? 'Nothing booked yet' : 'No past trips yet'} sub="Your rides and tours in Singapore show here." action=${html`<a class="btn btn-primary" href="#/home">Book a ride</a>`} />`}
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/trips', Trips, { code: 'F01', title: 'Trips', flow: 'account', surface: 'app' });
})();
