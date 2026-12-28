/* D02 · Meet your chauffeur: who, which languages, licences, the car, and what guests say. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;

  const REVIEWS = [
    { who: 'Mei, Guangzhou', when: fmt.dateShort(TX.day(-8)), stars: 5, text: 'Daniel spoke Mandarin with my parents the whole way and told us where to eat chicken rice. The car was spotless.' },
    { who: 'Andrew, Perth', when: fmt.dateShort(TX.day(-14)), stars: 5, text: 'Our flight was 40 minutes late and he was still there with the sign. No extra charge.' },
    { who: 'Rina, Jakarta', when: fmt.dateShort(TX.day(-22)), stars: 5, text: 'Very patient with our kids. The child seats were already fitted.' },
  ];

  function Chauffeur({ params }) {
    const c = TX.chauffeur(params.id) || TX.CHAUFFEURS[0];
    const v = TX.vehicle(c.car.vehicle);
    return html`<${EM.Screen} title="Your chauffeur" back=${true}>
      <div class="col gap-16">
        <section class="col gap-12" style="align-items:center;text-align:center;padding:8px 0 4px">
          <span class="avatar ink" style="width:96px;height:96px;font-size:32px;border-radius:999px;font-family:var(--sora)">${fmt.initials(c.name)}</span>
          <div class="col gap-4"><h1 class="h1">${c.name}</h1><span class="row gap-6 small" style="justify-content:center">${EM.icon('star', 15, { fill: '#212121', color: '#212121' })}<b>${c.rating.toFixed(1)}</b><span class="muted">· ${fmt.num(c.reviews)} reviews · ${fmt.num(c.trips)} trips · since ${c.since}</span></span></div>
          <${TX.Langs} langs=${c.langs} />
          ${c.quote && html`<p class="body muted" style="max-width:300px">"${c.quote}"</p>`}
        </section>
        <section class="m-card col gap-10">
          <h2 class="section-t">Licensed and checked</h2>
          ${TX.docsOf(c.id).map((d) => [/guide/.test(d.name) ? 'badge-check' : /insurance/.test(d.name) ? 'shield-check' : 'id-card', d.name, 'Valid to ' + fmt.dateMed(d.date)])
            .filter(Boolean).map(([ic, t, sub]) => html`<div key=${t} class="row gap-12"><span class="ico ok" style="width:36px;height:36px;border-radius:10px;display:inline-flex;align-items:center;justify-content:center;background:var(--ok-bg);color:var(--ok);flex:none">${EM.icon(ic, 18)}</span><span class="col gap-2"><span class="small strong">${t}</span><span class="tiny muted">${sub}</span></span></div>`)}
        </section>
        <section class="m-card col" style="padding:0;overflow:hidden">
          ${TX.carPhoto(c.car.vehicle) ? html`<${TX.Photo} src=${TX.carPhoto(c.car.vehicle)} h=${150} radius=${0} />` : null}
          <div class="row gap-14" style="padding:14px 16px">
            ${TX.carPhoto(c.car.vehicle) ? null : html`<${TX.VehicleArt} kind=${c.car.vehicle} w=${110} />`}
            <span class="col gap-2 grow"><span class="small strong" style="font-size:14px">${c.car.colour} ${c.car.model}</span><span class="tiny muted">${v.pax} seats · Wi-Fi · chargers · water</span></span>
            <span class="ref" style="font-size:15px;padding:4px 8px;border:1.5px solid var(--ink);border-radius:6px">${c.car.plate}</span>
          </div>
        </section>
        <section class="col gap-10">
          <h2 class="section-t">What guests say</h2>
          ${REVIEWS.map((r) => html`<div key=${r.who} class="m-card col gap-6"><div class="row between"><span class="small strong">${r.who}</span><span class="tiny muted">${r.when}</span></div><${EM.Stars} value=${r.stars} size=${16} /><span class="small">${r.text}</span></div>`)}
        </section>
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/chauffeur/:id', Chauffeur, { code: 'D02', title: 'Meet your chauffeur', flow: 'trip', surface: 'app', demo: '/chauffeur/daniel' });
})();
