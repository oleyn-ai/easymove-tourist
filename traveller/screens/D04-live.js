/* D04 · Live ride: the car on the map, arrival time, extras to approve, share with family. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, useState, useEffect, useRef } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const TA = window.TA;

  function ExtraCard({ b, c }) {
    return html`<section class="col gap-12" style="border:2px solid var(--ink);border-radius:16px;padding:14px 16px" aria-label="Extra to approve">
      <div class="row between gap-12"><span class="col gap-2"><span class="tiny muted">${c.first} asks</span><span class="h3">${b.extra.label}</span></span><span class="price-lg">${fmt.money(b.extra.amount)}</span></div>
      <div class="row gap-8"><button type="button" class="btn btn-secondary grow" onClick=${() => TX.act.answerExtra(b.id, false)}>No, thanks</button>
        <button type="button" class="btn btn-primary grow" onClick=${() => { TX.act.answerExtra(b.id, true); EM.toast(c.first + ' is stopping for you', { tone: 'success', sub: fmt.money(b.extra.amount) + ' charged to ' + b.paid }); }}>Approve</button></div>
      <span class="tiny muted">Charged to ${b.paid} only if you approve. No cash to the chauffeur.</span>
    </section>`;
  }

  function Live({ params }) {
    const s = EM.useStore();
    const b = s.bookings.find((x) => x.id === params.id);
    const [p, setP] = useState(0.18);
    EM.useInterval(() => setP((x) => (x >= 0.9 ? x : x + 0.015)), 1500);
    const was = useRef(b && b.stage);
    useEffect(() => { if (b && was.current !== 'done' && b.stage === 'done') EM.go('/trips/' + b.id + '/done', { replace: true }); if (b) was.current = b.stage; }, [b && b.stage]);
    if (!b || !b.chauffeur) return html`<${EM.Screen} title="Live ride" back="/home"><${EM.Empty} icon="car-front" title="No ride in progress" sub="The map opens when your chauffeur sets off." /></${EM.Screen}>`;
    const c = TX.chauffeur(b.chauffeur);
    const ends = [b.from.name, b.kind === 'tour' && b.stops && b.stops.length ? TX.stop(b.stops[0]).place : b.to.name];
    const path = TX.path(ends);
    const done = b.stage === 'done';
    const at = EM.geo.lerp(path, done ? 1 : p);
    const mins = Math.max(1, Math.round(26 * (1 - p)));
    const pending = b.extra && b.extra.status === 'pending';
    const share = () => { try { navigator.clipboard.writeText('https://easymove.example/t/' + b.id); } catch (e) { /* demo */ } EM.toast('Live link copied', { tone: 'success', sub: 'Family can follow the car. No app needed.' }); };
    return html`<${EM.Screen} header=${null} pad=${false}>
      <div style="position:relative;height:100%;display:flex;flex-direction:column">
        <div style="flex:1;min-height:0;position:relative">
          <${EM.Map} height="100%" fit=${ends} pad=${{ t: 84, r: 56, b: 52, l: 84 }} routes=${[{ pts: path, color: '#212121', progress: done ? 1 : p }]}
            pins=${[{ at: ends[0], type: 'pickup' }, { at: ends[1], type: 'drop', label: ends[1] }, { at, type: 'rider', icon: 'car' }]} />
          <div class="row between" style="position:absolute;top:calc(12px + env(safe-area-inset-top));left:16px;right:16px">
            <button type="button" class="icon-btn round" style="background:#fff;box-shadow:var(--sh-marker)" aria-label="Back" onClick=${() => EM.back('/trips/' + b.id)}>${EM.icon('chevron-left', 24)}</button>
            <button type="button" class="btn btn-white btn-sm" style="box-shadow:var(--sh-marker)" onClick=${share}>${EM.icon('share-2', 16)}Share ride</button>
          </div>
        </div>
        <section class="col gap-16" style="background:#fff;border-radius:20px 20px 0 0;margin-top:-18px;position:relative;padding:18px 20px calc(18px + env(safe-area-inset-bottom));box-shadow:var(--sh-float)">
          ${pending ? html`<${ExtraCard} b=${b} c=${c} />` : html`<div class="row between gap-12"><span class="col gap-4"><span class="small muted">${done ? 'Arrived at ' : 'Arriving at '}${b.to.name}</span><span class="sora" style="font-size:28px;line-height:32px;font-weight:700;letter-spacing:-0.02em">${done ? b.doneAt : fmt.hm(fmt.toMins(EM.nowHM()) + mins)}</span></span>
            <${EM.Pill} tone="ok" live=${!done}>${done ? 'Completed' : mins + ' min away'}</${EM.Pill}></div>`}
          ${b.extra && b.extra.status === 'approved' && !done && html`<div class="note ok">${EM.icon('circle-check', 18)}<span>${b.extra.label}, approved. ${c.first} is stopping for you.</span></div>`}
          <${TA.ChauffeurRow} c=${c} right=${html`<span class="row gap-8"><a class="icon-btn round" style="background:var(--paper-alt)" aria-label="Message" href=${'#/trips/' + b.id + '/chat'}>${EM.icon('message-circle', 20)}</a><button type="button" class="icon-btn round" style="background:var(--paper-alt)" aria-label="Call" onClick=${() => EM.toast('Calling ' + c.first + ' through the app', { tone: 'info' })}>${EM.icon('phone', 20)}</button></span>`} />
          ${done && html`<a class="btn btn-primary btn-lg btn-block" href=${'#/trips/' + b.id + '/done'}>Rate your ride</a>`}
        </section>
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/trips/:id/live', Live, { code: 'D04', title: 'Live ride', flow: 'trip', surface: 'app', demo: '/trips/EM-570318/live' });
})();
