/* D06 · Arrived: rate the ride, compliment the chauffeur, tip, and the receipt. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, useState } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;

  const TAGS = ['On time', 'Spoke our language', 'Spotless car', 'Great with kids', 'Local tips', 'Smooth driving'];

  function Done({ params }) {
    const s = EM.useStore();
    const b = s.bookings.find((x) => x.id === params.id) || s.bookings[0];
    const c = TX.chauffeur(b.chauffeur) || TX.CHAUFFEURS[0];
    const q = { lines: TX.linesOf(b), total: TX.totalOf(b) };
    const [stars, setStars] = useState(5);
    const [tags, setTags] = useState(['On time', 'Spoke our language', 'Great with kids']);
    const [tip, setTip] = useState(10);
    const [sent, setSent] = useState(!!b.review);
    const submit = () => {
      TX.act.rate(b.id, { stars, tags, tip });
      setSent(true);
      EM.toast('Thank you, ' + c.first + ' will see your rating', { tone: 'success', sub: tip ? fmt.money(tip) + ' tip goes to ' + c.first + ' in full' : '' });
    };
    return html`<${EM.Screen} title="You have arrived" sub=${b.to.name} back="/home" footer=${sent ? html`<a class="btn btn-primary btn-lg btn-block" href="#/home">Back to home</a>` : html`<button type="button" class="btn btn-primary btn-lg btn-block" onClick=${submit}>Send rating${tip ? ' and ' + fmt.money(tip, { dp: 0 }) + ' tip' : ''}</button>`}>
      <div class="col gap-20">
        <section class="col gap-10" style="align-items:center;text-align:center">
          <span class="avatar ink" style="width:72px;height:72px;font-size:24px;border-radius:999px;font-family:var(--sora)">${fmt.initials(c.name)}</span>
          <h1 class="h2">How was your ride with ${c.first}?</h1>
          <${EM.Stars} value=${stars} onChange=${sent ? null : setStars} size=${36} />
        </section>
        ${!sent && html`<div class="row gap-8 wrap" style="justify-content:center">${TAGS.map((t) => html`<${EM.Chip} key=${t} on=${tags.includes(t)} onClick=${() => setTags(tags.includes(t) ? tags.filter((x) => x !== t) : tags.concat([t]))}>${t}</${EM.Chip}>`)}</div>`}
        ${!sent && html`<section class="col gap-10"><h2 class="section-t">Add a tip</h2><span class="tiny muted" style="margin-top:-6px">Tipping is not expected in Singapore. If you tip, all of it goes to ${c.first}.</span>
          <div class="row gap-8">${[0, 5, 10, 20].map((n) => html`<button type="button" key=${n} class=${'option-card ' + (tip === n ? 'on' : '')} style="justify-content:center;padding:12px 0" onClick=${() => setTip(n)}><span class="small strong">${n ? fmt.money(n, { dp: 0 }) : 'No tip'}</span></button>`)}</div></section>`}
        ${sent && html`<div class="note ok">${EM.icon('circle-check', 18)}<span>Rating sent. ${tip ? c.first + ' gets your ' + fmt.money(tip, { dp: 0 }) + ' tip in full.' : ''}</span></div>
          <a href="#/tours/night" class="t-photo" style="display:flex;flex-direction:column;justify-content:flex-end;height:180px;border-radius:18px;color:#fff;background-image:linear-gradient(180deg,rgba(0,0,0,0) 20%,rgba(0,0,0,.8)),url(${EM.asset('photos/marina-bay-night.jpg')})"><span class="col gap-4" style="padding:16px"><span class="sora" style="font-size:19px;line-height:24px;font-weight:700">Free tonight? ${c.first} can show you the light shows</span><span class="small" style="color:rgba(255,255,255,.86)">4 hours, ${fmt.money(TX.tourFamily(TX.tour('night')), { dp: 0 })} for the family</span></span></a>`}
        <section class="m-card col gap-10"><div class="row between"><h2 class="section-t">Receipt</h2><button type="button" class="btn btn-link btn-sm" style="color:var(--red-deep)" onClick=${() => EM.toast('Receipt sent to ' + s.user.email, { tone: 'success' })}>Email it</button></div>
          <${EM.Summary} rows=${q.lines.map((l) => [l[0], l[2] || fmt.money(l[1])])} total=${['Paid with ' + b.paid, fmt.money(q.total)]} />
          <span class="tiny muted">No waiting charge: you met ${c.first} within the free hour.</span></section>
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/trips/:id/done', Done, { code: 'D06', title: 'Arrived, rate and tip', flow: 'trip', surface: 'app', demo: '/trips/EM-570318/done' });
})();
