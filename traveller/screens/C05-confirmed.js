/* C05 · Booking confirmed: what happens next, and where to find it. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;

  function Confirmed({ params }) {
    const s = EM.useStore();
    const b = s.bookings.find((x) => x.id === params.id);
    if (!b) return html`<${EM.Screen} title="Booking" back="/home"><${EM.Empty} icon="search-x" title="Booking not found" sub=${params.id} /></${EM.Screen}>`;
    const dayBefore = EM.addDays(b.date, -1);
    const items = [
      { time: fmt.dateShort(b.bookedOn) + ', ' + EM.nowHM(), title: 'Booked and paid', sub: fmt.money(b.total || TX.quoteOf(b).total) + ' with ' + b.paid, state: 'done' },
      { time: b.date === EM.TODAY ? 'Within the hour' : fmt.dateShort(dayBefore) + ', 18:00', title: 'Meet your chauffeur', sub: 'Name, photo, car and plate, sent on WhatsApp and in the app', state: 'current' },
      { time: fmt.dateShort(b.date) + ', ' + fmt.hm(fmt.toMins(b.time) - 60), title: 'Reminder', sub: 'Your chauffeur is on the way', state: 'todo' },
      { time: fmt.dateShort(b.date) + ', ' + b.time, title: b.kind === 'tour' ? 'Your day starts' : 'Pickup', sub: b.from.name, state: 'todo' },
    ];
    return html`<${EM.Screen} header=${null} footer=${html`<div class="col gap-8"><a class="btn btn-primary btn-lg btn-block" href=${'#/trips/' + b.id}>View booking</a><a class="btn btn-ghost btn-block" href="#/home">Back to home</a></div>`}>
      <div class="col gap-24" style="padding-top:calc(40px + env(safe-area-inset-top))">
        <div class="col gap-12 center-t" style="align-items:center">
          <span style="width:72px;height:72px;border-radius:999px;background:var(--ok-bg);color:var(--ok);display:flex;align-items:center;justify-content:center">${EM.icon('check', 36)}</span>
          <h1 class="h1">You are booked</h1>
          <span class="body muted">${b.title}, ${fmt.date(b.date)} at ${b.time}</span>
          <span class="ref" style="font-size:15px">${b.id}</span>
        </div>
        <section class="m-card col gap-12"><h2 class="section-t">What happens next</h2><${EM.Timeline} items=${items} /></section>
        <div class="note info">${EM.icon('message-circle', 18)}<span>We also sent this to WhatsApp ${s.user.phone}. Reply there any time to change your booking.</span></div>
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/book/done/:id', Confirmed, { code: 'C05', title: 'Booking confirmed', flow: 'book', surface: 'app', demo: '/book/done/EM-570342' });
})();
