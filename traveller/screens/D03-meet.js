/* D03 · Find your chauffeur at Changi: the steps, the name sign to look for, and free waiting time. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const TA = window.TA;

  function NameSign({ b, c, close }) {
    return html`<div style="position:absolute;inset:0;background:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px">
      <span class="small" style="color:rgba(255,255,255,.7)">Look for this sign at Door 4</span>
      <div class="col gap-10 center-t" style="width:100%;background:#fff;border-radius:18px;padding:34px 20px;align-items:center;box-shadow:0 30px 60px -20px rgba(0,0,0,.6)">
        <${EM.Logo} height=${22} />
        <span style="font-size:54px;line-height:64px;font-weight:700">陈伟先生</span>
        <span class="sora" style="font-size:30px;line-height:36px;font-weight:700;letter-spacing:.02em">MR CHEN WEI</span>
        <span class="small muted">Family of 4 · ${b.id}</span>
      </div>
      <span class="small" style="color:rgba(255,255,255,.7)">${c.name} holds it on a tablet, in black and red</span>
      <button type="button" class="btn btn-white btn-lg" style="min-width:180px" onClick=${close}>Done</button>
    </div>`;
  }

  function Meet({ params }) {
    const s = EM.useStore();
    EM.useNow(15000);
    const b = s.bookings.find((x) => x.id === params.id);
    if (!b || !b.flight) return html`<${EM.Screen} title="Meeting point" back="/home"><${EM.Empty} icon="search-x" title="No airport pickup here" /></${EM.Screen}>`;
    const c = TX.chauffeur(b.chauffeur);
    const freeUntil = TX.freeUntil(b);
    const left = Math.max(0, fmt.toMins(freeUntil) - fmt.toMins(EM.nowHM()));
    const used = 60 - left;
    const steps = [
      ['scan-face', 'Immigration', 'Have your passport and SG Arrival Card ready'],
      ['luggage', 'Belt ' + b.flight.belt, 'Bags from ' + b.flight.no + ' are arriving now'],
      ['door-open', 'Arrival Hall, Door 4', c.first + ' is standing at the meeting point with your name'],
    ];
    if (!c || ['confirmed', 'offered', 'assigned', 'on_way'].includes(b.stage)) return html`<${EM.Screen} title="Meeting point" back=${'/trips/' + b.id}><${EM.Empty} icon="plane-landing" title="Your chauffeur will be here when you land" sub=${b.flight.no + ' lands at ' + b.flight.est + '. The steps to Door 4 show here.'} /></${EM.Screen}>`;
    const met = () => { if (b.stage === 'waiting') TX.act.board(b.id, 'guest'); EM.go('/trips/' + b.id + '/live'); };
    return html`<${EM.Screen} title="Find your chauffeur" sub=${'Changi ' + b.flight.terminal} back=${'/trips/' + b.id}
      footer=${html`<div class="col gap-8"><button type="button" class="btn btn-primary btn-lg btn-block" onClick=${met}>${b.stage === 'waiting' ? 'I am with ' + c.first : 'Track the ride'}</button>
        <button type="button" class="btn btn-ghost btn-block" onClick=${() => { TX.act.message(b.id, 'me', '我们还在等行李，大约15分钟。', 'We are still waiting for our bags, about 15 minutes.'); EM.toast(c.first + ' knows you are at the belt', { tone: 'info', sub: 'Your waiting time keeps running for free until ' + freeUntil }); }}>Still at the belt, tell ${c.first}</button></div>`}>
      <div class="col gap-16">
        <section class="col gap-12" style="background:#1A1A1A;color:#fff;border-radius:18px;padding:16px">
          <${TA.ChauffeurRow} dark=${true} c=${c} sub=${html`<span style="color:rgba(255,255,255,.7)">At Door 4 since ${b.waitingSince} · ${c.car.plate}</span>`} right=${html`<a class="icon-btn round" style="background:rgba(255,255,255,.12);color:#fff" aria-label=${'Message ' + c.first} href=${'#/trips/' + b.id + '/chat'}>${EM.icon('message-circle', 20)}</a>`} />
          <div class="col gap-6">
            <div class="row between tiny"><span style="color:rgba(255,255,255,.7)">Free waiting</span><span class="strong">${left} min left, until ${freeUntil}</span></div>
            <div style="height:6px;border-radius:3px;background:rgba(255,255,255,.15);overflow:hidden"><div style=${'height:100%;width:' + Math.min(100, (used / 60) * 100) + '%;background:#fff'}></div></div>
          </div>
        </section>
        <button type="button" class="col gap-8" style="align-items:stretch;padding:0;border:0;background:none;text-align:left" onClick=${() => EM.fullscreen({ render: (close) => EM.h(NameSign, { b, c, close }) })} aria-label="Show the name sign full screen">
          <div class="col gap-6 center-t" style="align-items:center;background:#fff;border:1.5px dashed #BDBDBD;border-radius:16px;padding:18px">
            <span class="tiny muted">Look for this sign</span>
            <span style="font-size:30px;line-height:38px;font-weight:700">陈伟先生</span>
            <span class="sora" style="font-size:17px;font-weight:700;letter-spacing:.02em">MR CHEN WEI</span>
            <span class="row gap-4 tiny strong" style="color:var(--red-deep)">${EM.icon('maximize-2', 13)}Tap to see it full size</span>
          </div>
        </button>
        <section class="m-card col gap-4" style="padding-top:0;overflow:hidden">
          <${TX.Photo} src="changi.jpg" h=${110} radius=${0} style="margin:0 -16px 12px" />
          <h2 class="section-t" style="margin-bottom:6px">Three steps to Door 4</h2>
          ${steps.map(([ic, t, sub], i) => html`<div key=${t} class="row gap-12" style="padding:8px 0">
            <span style="width:32px;height:32px;border-radius:999px;flex:none;display:flex;align-items:center;justify-content:center;background:${i === 1 ? 'var(--red)' : 'var(--paper-alt)'};color:${i === 1 ? '#fff' : 'var(--ink)'}">${EM.icon(ic, 17)}</span>
            <span class="col gap-2"><span class="small strong" style="font-size:14px">${i + 1}. ${t}</span><span class="tiny muted">${sub}</span></span></div>`)}
        </section>
        <div class="note info">${EM.icon('info', 18)}<span>Your flight landed at ${b.flight.est}. ${c.first} can wait for free until ${freeUntil}. If customs takes longer, he waits, and we only ask before any extra time is charged.</span></div>
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/trips/:id/meet', Meet, { code: 'D03', title: 'Find your chauffeur at Changi', flow: 'trip', surface: 'app', demo: '/trips/EM-570318/meet' });
})();
