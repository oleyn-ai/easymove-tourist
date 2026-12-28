/* B01 · Home: the live pickup, quick booking, the trip ahead and day tours. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, h } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const TA = window.TA;

  function Notifications({ close }) {
    const s = EM.useStore();
    const open = (n) => { EM.set(() => { n.unread = false; }); close(); if (n.href) EM.go(n.href); };
    const list = TX.myAlerts(s, 'guest');
    return html`<div class="modal-bd col" style="padding-top:0">${!list.length && html`<span class="small muted" style="padding:8px 0 16px">Nothing yet. Updates about your rides show here.</span>`}<div class="list">${list.map((n) => html`<button type="button" key=${n.id} class="list-row" style="align-items:flex-start" onClick=${() => open(n)}>
      <span class=${'ico ' + (n.unread ? 'red' : '')}>${EM.icon(n.icon, 20)}</span>
      <span class="grow col gap-2"><span class="small" style=${'font-weight:' + (n.unread ? 600 : 500)}>${n.title}</span><span class="tiny muted">${n.body}</span></span>
      <span class="micro muted nowrap">${n.date === EM.TODAY ? n.time : fmt.dateShort(n.date)}</span></button>`)}</div></div>`;
  }

  function LiveHero({ b }) {
    const c = TX.chauffeur(b.chauffeur);
    const left = Math.max(0, fmt.toMins(TX.freeUntil(b)) - fmt.toMins(EM.nowHM()));
    const T = {
      on_way: [c.first + ' is on the way', c.first + ' will be at Door 4 before you', b.flight.no + ' lands ' + b.flight.est + ' · ' + c.car.colour + ' ' + c.car.model],
      waiting: ['Your chauffeur is here', c.first + ' is waiting at Door 4', 'Arrival Hall, Terminal 3 · ' + left + ' min of free waiting left'],
      met: ['On your way to the hotel', b.to.name + ' in about 25 min', c.car.colour + ' ' + c.car.model + ' · ' + c.car.plate],
    }[b.stage];
    return html`<section class="col gap-16" style="background:#1A1A1A;color:#fff;border-radius:20px;padding:18px" aria-label="Your pickup now">
      <div class="row between gap-8"><span class="row gap-8 small strong"><span class="live-dot red pulse"></span>${T[0]}</span>${b.stage === 'waiting' ? html`<span class="tiny" style="color:rgba(255,255,255,.64)">${b.flight.no} landed</span>` : null}</div>
      <div class="col gap-6"><span class="sora" style="font-size:22px;line-height:28px;font-weight:700;letter-spacing:-0.02em">${T[1]}</span>
        <span class="small" style="color:rgba(255,255,255,.76)">${T[2]}</span></div>
      <div class="row gap-8">
        ${b.stage === 'waiting' ? html`<a class="btn btn-primary grow" href=${'#/trips/' + b.id + '/meet'}>Find ${c.first}</a>` : html`<a class="btn btn-white grow" href=${'#/trips/' + b.id + (b.stage === 'met' ? '/live' : '')}>${b.stage === 'met' ? 'Track the ride' : 'See the plan'}</a>`}
        <a class="btn grow" style="background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.22)" href=${'#/trips/' + b.id + '/chat'}>${EM.icon('message-circle', 18)}Message</a>
      </div>
    </section>`;
  }

  function Home() {
    const s = EM.useStore();
    const mine = TA.mine(s);
    const unread = TX.myAlerts(s, 'guest').filter((n) => n.unread).length;
    const live = mine.find((b) => b.flight && ['on_way', 'waiting', 'met'].includes(b.stage));
    const rated = mine.find((b) => b.review);
    const upcoming = mine.filter((b) => b.stage !== 'done' && b.stage !== 'cancelled' && b !== live);
    const quick = [
      ['plane-landing', 'Airport', 'Pickup or drop-off', () => { EM.set((st) => { st.draft = TA.newDraft('drop'); }); EM.go('/book/details'); }],
      ['clock-3', 'By the hour', 'A car and chauffeur', () => { EM.set((st) => { st.draft = TA.newDraft('hourly'); }); EM.go('/book/details'); }],
      ['map', 'Day tours', 'Plan a day out', () => EM.go('/tours')],
      ['route', 'Point to point', 'Anywhere in Singapore', () => { EM.set((st) => { st.draft = TA.newDraft('transfer', { hours: 0 }); }); EM.go('/book/details'); }],
    ];
    const header = html`<header class="scr-top" style="flex-direction:column;align-items:stretch;gap:12px;padding:12px 20px 16px">
      <div class="row between">
        <${EM.Logo} height=${20} />
        <button type="button" class="icon-btn round" style="width:44px;height:44px;background:var(--paper-alt);position:relative" aria-label=${'Notifications, ' + unread + ' unread'} onClick=${() => EM.sheet({ title: 'Notifications', render: (close) => h(Notifications, { close }) })}>
          ${EM.icon('bell', 22)}${unread ? html`<span style="position:absolute;top:10px;right:11px;width:8px;height:8px;border-radius:999px;background:#EB2127;border:2px solid #F7F7F7"></span>` : null}</button>
      </div>
      <div class="col gap-2"><h1 class="sora" style="font-size:26px;line-height:32px;font-weight:700;letter-spacing:-0.02em">${TA.greeting()}, ${s.user.first}</h1>
        <span class="small muted">Day 1 of 5 in Singapore · ${s.hotel.name}</span></div>
    </header>`;
    return html`<${EM.Screen} header=${header} tab="home">
      <div class="col gap-24">
        ${live && h(LiveHero, { b: live })}
        ${!live && rated && html`<a href="#/tours/night" class="t-photo" style="display:flex;flex-direction:column;justify-content:flex-end;height:190px;border-radius:20px;overflow:hidden;color:#fff;background-image:linear-gradient(180deg,rgba(0,0,0,0) 25%,rgba(0,0,0,.78)),url(${EM.asset('photos/marina-bay-night.jpg')})">
          <span class="col gap-4" style="padding:16px 18px"><span class="sora" style="font-size:20px;line-height:26px;font-weight:700">Free tonight? See the light shows</span><span class="small" style="color:rgba(255,255,255,.86)">Singapore by night, 4 hours, ${fmt.money(TX.tourFamily(TX.tour('night')), { dp: 0 })} for the family</span></span></a>`}
        <${TA.Section} title="Book a ride" id="bk">
          <div class="g-2" style="gap:10px">${quick.map(([ic, t, sub, fn]) => html`<button type="button" key=${t} class="col gap-10" style="align-items:flex-start;padding:14px;background:#fff;border:1px solid var(--line);border-radius:16px;text-align:left" onClick=${fn}>
            <${TA.Ico} name=${ic} /><span class="col gap-2"><span class="small strong" style="font-size:14px">${t}</span><span class="tiny muted">${sub}</span></span></button>`)}</div>
        </${TA.Section}>
        <${TA.Section} title="Your trip" id="trip" action=${html`<a class="btn btn-link btn-sm" href="#/trips" style="color:var(--red-deep)">All trips</a>`}>
          ${!upcoming.length && html`<div class="m-card small muted">Nothing else booked. A chauffeur for the day starts at ${fmt.money(TX.hourRate('sedan', 'classic') * 3, { dp: 0 })} for 3 hours.</div>`}
          <div class="col gap-10">${upcoming.slice(0, 2).map((b) => html`<${TA.TripCard} key=${b.id} b=${b} />`)}</div>
        </${TA.Section}>
        <${TA.Section} title="Day tours" id="tours" action=${html`<a class="btn btn-link btn-sm" href="#/tours" style="color:var(--red-deep)">See all</a>`}>
          <div class="row gap-10 scroll-x" style="margin:0 -20px;padding:0 20px 2px;scrollbar-width:none">${TX.TOURS.slice(0, 4).map((t) => html`<a key=${t.id} href=${'#/tours/' + t.id} class="col" style="width:228px;flex:none;color:inherit;background:#fff;border:1px solid var(--line);border-radius:16px;overflow:hidden">
            ${t.photo ? html`<${TX.Photo} src=${t.photo} h=${120} radius=${0} />` : html`<div style="height:120px;pointer-events:none"><${TX.RouteMap} places=${[s.hotel.name].concat(t.stops.map((x) => TX.stop(x).place))} height=${120} pad=${22} /></div>`}
            <span class="col gap-2" style="padding:12px 14px 14px"><span class="small strong ellipsis" style="font-size:14px">${t.name}</span><span class="tiny muted">${t.hours} hours · <span class="price">${fmt.money(TX.tourFamily(t), { dp: 0 })}</span> per car</span></span></a>`)}</div>
        </${TA.Section}>
        <a class="m-card row gap-12" href="#/help" style="color:inherit">
          <${TA.Ico} name="headset" tone="ink" />
          <span class="col gap-2 grow"><span class="small strong" style="font-size:14px">Help in your language, 24/7</span><span class="tiny muted">Chat on WhatsApp in Chinese, English or Bahasa</span></span>
          ${EM.icon('chevron-right', 18, { color: '#9E9E9E' })}</a>
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/home', Home, { code: 'B01', title: 'Home', flow: 'book', surface: 'app' });
})();
