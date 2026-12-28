/* E01 · Day tours: private days out with a chauffeur, by theme. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, useState } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;

  function Tours() {
    const s = EM.useStore();
    const [f, setF] = useState('all');
    const FILTERS = [['all', 'All'], ['day', 'Full day'], ['half', 'Half day'], ['night', 'Evening'], ['kids', 'With kids']];
    const match = (t) => f === 'all' || (f === 'day' && t.hours >= 6) || (f === 'half' && t.hours < 6) || (f === 'night' && t.id === 'night') || (f === 'kids' && ['family', 'wildlife', 'highlights'].includes(t.id));
    const list = TX.TOURS.filter(match);
    return html`<${EM.Screen} title="Day tours" sub="Private, with your own chauffeur" tab="tours">
      <div class="col gap-16">
        <div class="row gap-8 scroll-x" style="margin:0 -20px;padding:0 20px;scrollbar-width:none">${FILTERS.map(([id, l]) => html`<${EM.Chip} key=${id} on=${f === id} onClick=${() => setF(id)}>${l}</${EM.Chip}>`)}</div>
        ${list.map((t) => html`<a key=${t.id} href=${'#/tours/' + t.id} class="col" style="color:inherit;background:#fff;border:1px solid var(--line);border-radius:18px;overflow:hidden">
          ${t.photo ? html`<${TX.Photo} src=${t.photo} h=${150} radius=${0}>${t.tag ? html`<span class="tag ink" style="position:absolute;top:12px;left:12px">${t.tag}</span>` : null}</${TX.Photo}>`
            : html`<div style="height:150px;pointer-events:none"><${TX.RouteMap} places=${[s.hotel.name].concat(t.stops.map((x) => TX.stop(x).place))} height=${150} pad=${26} /></div>`}
          <div class="col gap-6" style="padding:14px 16px 16px">
            <div class="row between gap-8"><span class="h3">${t.name}</span><span class="tiny muted nowrap">${t.hours} hours</span></div>
            <span class="small muted">${t.blurb}</span>
            <div class="row between" style="margin-top:4px"><span class="tiny muted ellipsis">${t.stops.map((x) => TX.stop(x).name.replace(' and lunch', '')).join(' · ')}</span>
              <span class="tiny nowrap"><span class="price" style="font-size:16px">${fmt.money(TX.tourFamily(t), { dp: 0 })}</span> per car</span></div>
          </div></a>`)}
        <div class="note neutral">${EM.icon('info', 18)}<span>Prices are for a six-seat car with a licensed guide, not per person. Tolls, parking and waiting are included. Tickets are optional.</span></div>
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/tours', Tours, { code: 'E01', title: 'Day tours', flow: 'tours', surface: 'app' });
})();
