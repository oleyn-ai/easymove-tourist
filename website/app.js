/* Booking website: home with the booking card, one page to choose and pay, day tours, the guest's trip link,
   and the page hotels use to book for their guests. Books into the shared live store. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, h, useState, useEffect } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const G = TX.GOLDEN;
  const HOTELS = ['Marina Grove Hotel', 'Orchard Lane Hotel', 'Harbour View Suites', 'Sentosa Palm Resort'];
  const PLACES = HOTELS.concat(['Gardens by the Bay', 'Sentosa', 'Singapore Zoo', 'Clarke Quay', 'Chinatown', 'Jewel Changi', 'Merlion Park']);
  const photo = (f) => EM.asset('photos/' + f);
  const FL = { SQ833: ['Shanghai', '14:05', '14:16', 'T3'], SQ830: ['Shanghai', '13:25', '13:25', 'T3'], MU567: ['Shanghai', '16:40', '16:40', 'T3'], GA824: ['Jakarta', '11:10', '11:10', 'T3'], QF81: ['Sydney', '17:50', '17:50', 'T1'], AI2380: ['Delhi', '08:25', '08:25', 'T2'], CX735: ['Hong Kong', '21:20', '21:20', 'T1'] };
  const flight = (no) => { const k = String(no || '').toUpperCase().replace(/\s/g, ''); if (!/^[A-Z0-9]{2}\d{1,4}$/.test(k)) return null; const f = FL[k] || ['Hong Kong', '15:30', '15:30', 'T1']; return { no: k, city: f[0], sched: f[1], est: f[2], terminal: f[3] }; };

  const fresh = () => ({ mode: 'airport', dir: 'in', flight: '', hotel: 'Marina Grove Hotel', from: 'Marina Grove Hotel', to: 'Gardens by the Bay', date: TX.day(1), time: '10:00', hours: 4, adults: 2, children: 0, bags: 2,
    vehicle: null, tier: 'signature', addons: {}, guide: false, tourId: null, stops: [], tickets: [], name: 'Chen Wei', phone: '+86 138 •••• 4409', email: 'chenwei.travel@example.com', lang: 'Mandarin', pay: 'Alipay+', note: '' });
  EM.seed('q', fresh());
  const setQ = (o) => EM.set((s) => { Object.assign(s.q, typeof o === 'function' ? o(s.q) : o); });
  const kindOf = (q) => (q.mode === 'airport' ? (q.dir === 'in' ? 'airport' : 'drop') : q.mode === 'hourly' ? 'hourly' : q.mode === 'tour' ? 'tour' : 'transfer');
  const carOf = (q) => { const pax = q.adults + q.children, need = q.mode === 'airport' ? q.bags : 0; const v = q.vehicle && TX.vehicle(q.vehicle); return v && v.pax >= pax && v.bags >= need ? v.id : TX.vehicleFor(pax, need).id; };
  const quote = (q, over) => TX.quote(Object.assign({ kind: kindOf(q), vehicle: carOf(q), tier: q.tier, hours: q.hours, addons: q.addons, guide: q.guide, tickets: q.tickets }, over || {}));
  const title = (q) => (q.mode === 'tour' ? TX.tour(q.tourId).name : q.mode === 'airport' ? (q.dir === 'in' ? 'Airport pickup' : 'Airport drop-off') : q.mode === 'hourly' ? 'Chauffeur by the hour' : 'One way');

  /* ---------------------------------------------------------------- frame */
  const css = document.createElement('style');
  css.textContent = `
  .w{background:#fff;min-height:100vh;overflow-x:clip}
  .w .in{max-width:1160px;margin:0 auto;padding:0 28px}
  .w h1,.w h2,.w h3{text-wrap:balance}
  .w-top{position:absolute;left:0;right:0;top:0;z-index:20;color:#fff}
  .w-top .in{display:flex;align-items:center;gap:26px;height:72px}
  .w-top a{color:#fff;font-size:14px;font-weight:600}
  .w-top a:hover{opacity:.8}
  .w-top.solid{position:sticky;background:#fff;border-bottom:1px solid var(--line)}
  .w-top.solid a{color:var(--ink)}
  .w-links{display:flex;gap:26px;margin-left:14px}
  .w-hero{position:relative;background:#0d1524 center/cover no-repeat;color:#fff}
  .w-hero::before{content:"";position:absolute;inset:0;background:linear-gradient(100deg,rgba(8,12,22,.86) 0%,rgba(8,12,22,.55) 52%,rgba(8,12,22,.25) 100%)}
  .w-hero .in{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 420px;gap:56px;align-items:center;padding-top:80px;padding-bottom:28px;min-height:min(680px,calc(100vh - 33px))}
  .w-hero h1{font-family:var(--sora);font-weight:700;font-size:clamp(34px,4.1vw,54px);line-height:1.08;letter-spacing:-0.032em}
  .w-card{background:#fff;color:var(--ink);border-radius:20px;padding:20px;box-shadow:0 30px 60px -24px rgba(0,0,0,.5)}
  .w-sec{padding:72px 0 0}
  .w-sec>.in>h2,.w-h2{font-family:var(--sora);font-weight:700;font-size:clamp(26px,2.7vw,34px);line-height:1.18;letter-spacing:-0.028em}
  .w-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px}
  .w-book{display:grid;grid-template-columns:minmax(0,1fr) 372px;gap:32px;align-items:start}
  .w-side{position:sticky;top:96px}
  .w-bar{display:none}
  .w-tile{position:relative;display:flex;flex-direction:column;justify-content:flex-end;border-radius:20px;overflow:hidden;color:#fff;background:#222 center/cover no-repeat;min-height:280px}
  .w-tile::before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,0) 38%,rgba(0,0,0,.8));transition:opacity .2s}
  .w-tile:hover{color:#fff}
  .w-tile>span{position:relative;padding:18px 20px}
  .w-demo{background:#1A1A1A;color:rgba(255,255,255,.76);font-size:12.5px;line-height:18px}
  .w-demo .in{display:flex;justify-content:space-between;gap:12px;padding-top:7px;padding-bottom:7px}
  .w-demo a{color:#fff;font-weight:600}
  .w-chat{position:fixed;left:20px;bottom:20px;z-index:60;display:flex;flex-direction:column;align-items:flex-start;gap:12px}
  .w label.field{min-width:0}
  .w .g-2>*{min-width:0}
  .w-chatbox{width:min(360px,calc(100vw - 32px));height:min(500px,calc(100vh - 120px));background:#ECE5DD;border-radius:18px;overflow:hidden;display:flex;flex-direction:column;box-shadow:var(--sh-pop)}
  .w-menu{display:none!important}
  @media (max-width:900px){
    .w .in{padding:0 20px}
    .w-links{display:none}
    .w-menu{display:inline-flex!important}
    .w-hero .in{grid-template-columns:minmax(0,1fr);gap:22px;padding-top:88px;padding-bottom:28px;min-height:0}
    .w-hero h1{font-size:33px}
    .w-3{grid-template-columns:minmax(0,1fr)}
    .w-book{grid-template-columns:minmax(0,1fr);gap:20px}
    .w-side{position:static}
    .w-bar{display:block;position:sticky;bottom:0;z-index:30;background:#fff;border-top:1px solid var(--line);padding:12px 20px calc(12px + env(safe-area-inset-bottom));margin:0 -20px}
    .w-sec{padding-top:52px}
    .w-hide{display:none!important}
    .w-chat{left:auto;right:14px;bottom:14px;align-items:flex-end}
    .w-chat>.btn{width:52px;height:52px;padding:0;font-size:0;gap:0}
    .w-tile{min-height:230px}
  }`;
  document.head.appendChild(css);

  const NAV = [['Airport transfers', '/?m=airport'], ['By the hour', '/?m=hourly'], ['Day tours', '/tours'], ['For hotels', '/hotels']];
  function Page({ solid, children, chat = true }) {
    const s = EM.useStore();
    const last = s.bookings.filter(TX.isMine).slice(-1)[0];
    const mine = last ? '/t/' + last.id : '/find';
    const menu = () => EM.sheet({ title: 'Menu', render: (close) => html`<div class="modal-bd col" style="padding-top:0"><div class="list">${NAV.concat([['My booking', mine]]).map(([l, to]) => html`<a key=${l} class="list-row small strong" style="color:inherit" href=${'#' + to} onClick=${close}>${l}<span class="grow"></span>${EM.icon('chevron-right', 18, { color: '#9E9E9E' })}</a>`)}</div></div>` });
    return html`<div class="w">
      ${!EM.embed && html`<div class="w-demo"><div class="in"><span>Demo with sample data<span class="w-hide">. Bookings appear in the office at once</span></span><a href="../index.html" class="nowrap">All demos</a></div></div>`}
      <div style="position:relative">
      <header class=${'w-top ' + (solid ? 'solid' : '')}><div class="in"><a href="#/" aria-label="EasyMove home"><${EM.Logo} white=${!solid} height=${24} /></a><nav class="w-links" aria-label="Main">${NAV.map(([l, to]) => html`<a key=${l} href=${'#' + to}>${l}</a>`)}</nav><span class="grow"></span>
        <a href=${'#' + mine} class="w-hide">My booking</a><button type="button" class="icon-btn w-menu" style=${'color:' + (solid ? 'var(--ink)' : '#fff')} aria-label="Menu" onClick=${menu}>${EM.icon('menu', 24)}</button></div></header>
      ${children}</div>
      <footer style="background:#1A1A1A;color:rgba(255,255,255,.7);margin-top:80px"><div class="in row between wrap gap-20" style="padding-top:34px;padding-bottom:34px"><span class="col gap-8" style="align-items:flex-start"><${EM.Logo} white=${true} height=${22} /><span class="small">Private chauffeurs in Singapore, day and night.</span></span>
        <span class="row gap-24 wrap small">${NAV.map(([l, to]) => html`<a key=${l} href=${'#' + to} style="color:rgba(255,255,255,.86)">${l}</a>`)}<a href="../driver/index.html#/join" style="color:rgba(255,255,255,.86)">Drive with us</a></span></div></footer>
      ${chat && !EM.embed && html`<${Chat} />`}</div>`;
  }

  /* ---------------------------------------------------------------- assistant on WhatsApp, answers from the live prices */
  function Chat() {
    const [open, setOpen] = useState(false);
    const [log, setLog] = useState([{ me: false, t: 'Hello. Ask me in any language. I quote from our real prices.' }]);
    const p = (v, t) => fmt.money(TX.airportFare(v, t), { dp: 0 });
    const ASK = [
      ['机场接机多少钱？一家四口', 'Airport pickup for a family of four?', `樟宜机场到市区酒店，丰田 Alphard，含举牌接机和讲中文的司机：${p('mpv', 'signature')}，全包价，儿童座椅免费。`, `Changi to a city hotel in a Toyota Alphard, with a name sign and a Mandarin-speaking chauffeur: ${p('mpv', 'signature')} all-in. Child seats are free.`],
      ['Berapa harga sopir untuk sehari?', 'How much for a chauffeur for the day?', `Mercedes E-Class 8 jam: ${fmt.money(TX.hourRate('sedan', 'classic') * 7, { dp: 0 })}. Tol, parkir dan bensin sudah termasuk.`, `A Mercedes E-Class for 8 hours: ${fmt.money(TX.hourRate('sedan', 'classic') * 7, { dp: 0 })}. Tolls, parking and fuel are included.`],
      ['What if my flight is late?', '', 'We track the flight and move the pickup. You get 60 minutes of free waiting from when you land.', ''],
      ['Can you drive us to Malaysia?', '', 'Our cars cannot carry guests across the border. We drive you to Woodlands Checkpoint and our licensed partner in Johor meets you there.', ''],
    ];
    const ask = async (a) => { setLog((l) => l.concat([{ me: true, t: a[0], e: a[1] }])); await EM.sleep(900); setLog((l) => l.concat([{ me: false, t: a[2], e: a[3] }])); };
    const left = ASK.filter((a) => !log.some((m) => m.me && m.t === a[0]));
    return html`<div class="w-chat">${open && html`<section class="w-chatbox" aria-label="Chat with us"><div class="row between" style="background:#1E7F4F;color:#fff;padding:12px 16px"><span class="col"><span class="small strong">EasyMove on WhatsApp</span><span class="tiny" style="opacity:.86">Answers at once, in your language</span></span><button type="button" class="icon-btn" style="color:#fff" aria-label="Close chat" onClick=${() => setOpen(false)}>${EM.icon('x', 20)}</button></div>
        <div class="col gap-8 grow" style="overflow:auto;padding:14px">${log.map((m, i) => html`<div key=${i} style=${'max-width:84%;padding:9px 11px;border-radius:12px;font-size:14px;line-height:20px;align-self:' + (m.me ? 'flex-end' : 'flex-start') + ';background:' + (m.me ? '#DCF8C6' : '#fff')}>${m.t}${m.e && html`<div class="tiny muted" style="margin-top:5px">${m.e}</div>`}</div>`)}</div>
        <div class="col gap-6" style="padding:10px 14px 14px;background:#fff">${left.length ? left.slice(0, 3).map((a) => html`<button type="button" key=${a[0]} class="btn btn-secondary btn-sm" style="justify-content:flex-start;height:auto;min-height:36px;padding:6px 12px;text-align:left;white-space:normal" onClick=${() => ask(a)}>${a[0]}</button>`) : html`<span class="tiny muted">In the live system guests type anything. A person takes over when needed.</span>`}</div></section>`}
      <button type="button" class="btn btn-ok" style="height:48px;border-radius:999px;padding:0 20px;box-shadow:var(--sh-menu)" aria-expanded=${open} onClick=${() => setOpen(!open)}>${EM.icon(open ? 'x' : 'message-circle', 20)}${open ? 'Close' : 'Ask us'}</button></div>`;
  }

  /* ---------------------------------------------------------------- the booking card */
  const Count = ({ label, value, min = 0, max = 40, k }) => html`<div class="col gap-6 grow"><span class="label">${label}</span><div class="row between" style="border:1.5px solid var(--line);border-radius:10px;height:44px;padding:0 4px"><button type="button" class="icon-btn" style="width:34px;height:34px" aria-label=${'Fewer ' + label.toLowerCase()} disabled=${value <= min} onClick=${() => setQ({ [k]: value - 1 })}>${EM.icon('minus', 16)}</button><span class="tnum strong">${value}</span><button type="button" class="icon-btn" style="width:34px;height:34px" aria-label=${'More ' + label.toLowerCase()} disabled=${value >= max} onClick=${() => setQ({ [k]: value + 1 })}>${EM.icon('plus', 16)}</button></div></div>`;
  const Pick = ({ label, value, options, onChange }) => html`<${EM.Field} label=${label} class="grow"><select class="select" value=${String(value)} onChange=${(e) => onChange(e.target.value)}>${options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return html`<option key=${v} value=${String(v)}>${l}</option>`; })}</select></${EM.Field}>`;
  const DAYS = () => [0, 1, 2, 3, 4, 5, 6].map((n) => [TX.day(n), n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : fmt.dayShort(TX.day(n))]);
  function Trip({ q }) {
    const f = q.mode === 'airport' ? flight(q.flight) : null;
    return html`<div class="col gap-14">
      ${q.mode === 'airport' && html`<${EM.Tabs} kind="underline" value=${q.dir} onChange=${(v) => setQ({ dir: v })} tabs=${[{ id: 'in', label: 'From Changi' }, { id: 'out', label: 'To Changi' }]} />
        <${EM.Field} label="Flight number" hint=${f ? '' : 'We track it and move your pickup if it is late.'}><input class="input" value=${q.flight} placeholder="SQ833" onInput=${(e) => setQ({ flight: e.target.value.toUpperCase() })} /></${EM.Field}>
        ${f && html`<div class="row gap-8 small" style="color:var(--ok);margin-top:-6px">${EM.icon('circle-check', 16)}<span>${q.dir === 'in' ? 'From ' + f.city + ', lands ' + f.sched + ' at ' + f.terminal : 'Leaves ' + f.terminal + ' at ' + f.sched}</span></div>`}
        <div class="row gap-10"><${Pick} label=${q.dir === 'in' ? 'Drop-off' : 'Pickup'} value=${q.hotel} options=${PLACES} onChange=${(v) => setQ({ hotel: v })} />${q.dir === 'in' && html`<${Pick} label="Day" value=${q.date} options=${DAYS()} onChange=${(v) => setQ({ date: v })} />`}</div>`}
      ${q.mode === 'oneway' && html`<div class="row gap-10"><${Pick} label="From" value=${q.from} options=${PLACES} onChange=${(v) => setQ({ from: v })} /><${Pick} label="To" value=${q.to} options=${PLACES.filter((p) => p !== q.from)} onChange=${(v) => setQ({ to: v })} /></div>`}
      ${(q.mode === 'hourly' || q.mode === 'tour') && html`<div class="row gap-10"><${Pick} label="Pickup" value=${q.from} options=${PLACES} onChange=${(v) => setQ({ from: v })} /><${Pick} label="Hours" value=${q.hours} options=${[3, 4, 5, 6, 8, 10].map((n) => [n, n + ' hours'])} onChange=${(v) => setQ({ hours: Number(v) })} /></div>`}
      ${!(q.mode === 'airport' && q.dir === 'in') && html`<div class="row gap-10"><${Pick} label="Day" value=${q.date} options=${DAYS()} onChange=${(v) => setQ({ date: v })} /><${EM.Field} label="Time" class="grow"><input class="input" type="time" value=${q.time} onInput=${(e) => setQ({ time: e.target.value })} /></${EM.Field}></div>`}
      <div class="row gap-10"><${Count} label="Adults" k="adults" value=${q.adults} min=${1} /><${Count} label="Children" k="children" value=${q.children} max=${10} />${q.mode === 'airport' && html`<${Count} label="Bags" k="bags" value=${q.bags} />`}</div></div>`;
  }
  const ready = (q) => (q.mode === 'airport' ? !!flight(q.flight) : q.mode === 'oneway' ? q.from !== q.to : true);

  function Home({ query }) {
    const s = EM.useStore(); const q = s.q;
    useEffect(() => { if (query.m) setQ({ mode: query.m, tourId: null }); else if (q.mode === 'tour') setQ({ mode: 'airport', tourId: null, guide: false, tickets: [] }); }, [query.m]);
    const REV = [['Mei, Guangzhou', 'Daniel spoke Mandarin with my parents the whole way and told us where to eat chicken rice.'], ['Andrew, Perth', 'Our flight was 40 minutes late and he was still there with the sign. No extra charge.'], ['Haruka, Osaka', 'Perfect Japanese, perfect timing. We will book again in spring.']];
    return html`<${Page}>
      <section class="w-hero" style=${'background-image:url(' + photo('marina-bay-night.jpg') + ')'}><div class="in">
        <div class="col gap-18"><h1>Your private chauffeur in Singapore</h1><p style="font-size:18px;line-height:28px;color:rgba(255,255,255,.86);max-width:460px;margin:0">Met at Changi with your name. Driven in your language. One price, paid before you go.</p>
          <div class="row gap-20 wrap w-hide small" style="color:rgba(255,255,255,.86)">${[['star', '4.8 from 142 reviews'], ['clock-3', '60 minutes free waiting'], ['languages', 'Ten languages']].map(([ic, t]) => html`<span key=${t} class="row gap-8">${EM.icon(ic, 17)}${t}</span>`)}</div></div>
        <div class="w-card col gap-14" id="book"><${EM.Tabs} kind="seg" block=${true} value=${q.mode} onChange=${(v) => setQ({ mode: v })} tabs=${[{ id: 'airport', label: 'Airport' }, { id: 'hourly', label: 'By the hour' }, { id: 'oneway', label: 'One way' }]} />
          <${Trip} q=${q} /><button type="button" class="btn btn-primary btn-lg btn-block" disabled=${!ready(q)} onClick=${() => EM.go('/book')}>${ready(q) ? 'See cars, from ' + fmt.money(quote(q, { tier: 'classic', addons: {} }).total, { dp: 0 }) : 'See cars and prices'}</button></div>
      </div></section>

      <section class="w-sec"><div class="in"><h2>From the plane to the hotel door</h2><div class="w-3" style="margin-top:26px">
        ${[['changi.jpg', 'We watch your flight', 'Early or late, your chauffeur is there. You have an hour of free waiting after you land.'], ['chauffeur.jpg', 'You know who is coming', 'Name, photo, car and plate the day before. A chauffeur who speaks your language, holding your name.'], ['car-mpv.jpg', 'Nothing to pay on the day', 'Tolls, parking and child seats are in the price. If you want an extra stop, you approve it on your phone.']].map(([p, t, d]) => html`<div key=${t} class="col gap-12"><div class="t-photo" style=${'height:200px;border-radius:18px;background-image:url(' + photo(p) + ');background-position:center 30%'}></div><h3 class="h2">${t}</h3><span class="body muted">${d}</span></div>`)}</div></div></section>

      <section class="w-sec"><div class="in"><div class="row-b between gap-12"><h2 class="w-h2">A day out, planned for you</h2><a class="btn btn-secondary w-hide" href="#/tours">All day tours</a></div>
        <div class="w-3" style="margin-top:24px">${['highlights', 'heritage', 'night'].map(TX.tour).map((t) => html`<a key=${t.id} class="w-tile" href=${'#/tours/' + t.id} style=${'background-image:url(' + photo(t.photo) + ')'}><span class="col gap-4"><span class="sora" style="font-size:21px;line-height:26px;font-weight:700">${t.name}</span><span class="small" style="color:rgba(255,255,255,.86)">${t.hours} hours with a guide, ${fmt.money(TX.tourFamily(t), { dp: 0 })} for up to six people</span></span></a>`)}</div></div></section>

      <section class="w-sec"><div class="in"><h2>Three ways to travel</h2><div class="w-3" style="margin-top:24px">${TX.TIERS.map((t) => html`<div key=${t.id} class="col gap-14" style=${'border-radius:20px;padding:24px;border:' + (t.popular ? '2px solid var(--ink)' : '1px solid var(--line)')}><span class="row between"><span class="h2" style="font-size:21px">${t.name}</span><span class="small muted">from <b style="color:var(--ink)">${fmt.money(TX.airportFare('sedan', t.id), { dp: 0 })}</b></span></span><span class="body muted">${t.line}</span><ul class="col gap-8" style="margin:0;padding:0;list-style:none">${t.perks.map((p) => html`<li key=${p} class="row-t gap-8 small">${EM.icon('check', 17, { color: '#1E7F4F' })}<span>${p}</span></li>`)}</ul></div>`)}</div></div></section>

      <section class="w-sec"><div class="in"><h2>What guests say</h2><div class="w-3" style="margin-top:22px">${REV.map(([n, t]) => html`<div key=${n} class="col gap-10" style="border-top:2px solid var(--ink);padding-top:16px"><${EM.Stars} value=${5} size=${17} /><span class="body">${t}</span><span class="small muted">${n}</span></div>`)}</div></div></section>

      <section class="w-sec"><div class="in"><a class="w-tile" href="#/hotels" style=${'min-height:250px;background-image:url(' + photo('skyline-night.jpg') + ')'}><span class="col gap-8" style="max-width:560px;padding:28px"><span class="w-h2">Running a hotel?</span><span class="body" style="color:rgba(255,255,255,.88)">Book cars for your guests from the front desk and earn on every ride. One bill a month.</span><span class="btn btn-white" style="align-self:flex-start;margin-top:6px">See how it works</span></span></a></div></section></${Page}>`;
  }
  EM.screen('/', Home, { code: 'S01', title: 'Home and booking card', flow: 'site' });

  /* ---------------------------------------------------------------- choose and pay, one page */
  const PAY = [['Alipay+', 'wallet'], ['WeChat Pay', 'message-circle'], ['Card', 'credit-card'], ['PayNow', 'qr-code']];
  function Book({ query }) {
    const s = EM.useStore(); const q = s.q;
    const [busy, setBusy] = useState(false); const [edit, setEdit] = useState(false);
    useEffect(() => { if (query.demo === 'sq833') setQ(Object.assign(fresh(), { flight: 'SQ833', date: EM.TODAY, children: 2, bags: 4, vehicle: 'mpv', addons: { childseat: 1, booster: 1 }, note: 'Two children and a folding stroller.' })); }, []);
    useEffect(() => { if (!query.demo && !ready(q)) setQ({ flight: 'SQ833', date: EM.TODAY }); }, []);
    const f = q.mode === 'airport' ? flight(q.flight) : null, vid = carOf(q), v = TX.vehicle(vid), pax = q.adults + q.children, need = q.mode === 'airport' ? q.bags : 0;
    const Q = quote(q), kind = kindOf(q);
    const fits = TX.VEHICLES.filter((x) => x.pax >= pax && x.bags >= need).slice(0, 3);
    const when = (q.date === EM.TODAY ? 'Today' : q.date === TX.day(1) ? 'Tomorrow' : fmt.dayShort(q.date)) + ', ' + (f && q.dir === 'in' ? f.sched : q.time);
    const route = kind === 'airport' ? 'Changi ' + (f ? f.terminal : '') + ' to ' + q.hotel : kind === 'drop' ? q.hotel + ' to Changi ' + (f ? f.terminal : '') : kind === 'transfer' ? q.from + ' to ' + q.to : q.hours + ' hours from ' + q.from;
    const setAdd = (id, n) => setQ((x) => { const a = Object.assign({}, x.addons, { [id]: n }); if (!n) delete a[id]; return { addons: a }; });
    const okName = q.name.trim().length > 1;
    const pay = async () => {
      setBusy(true); await EM.sleep(1100);
      const st = EM.state(); const id = f && f.no === 'SQ833' && kind === 'airport' && !st.bookings.some((b) => b.id === G) ? G : 'EM-' + (570700 + st.bookings.length);
      const air = f && 'Changi Airport ' + f.terminal, day = kind === 'tour' || kind === 'hourly';
      TX.act.create({ id, guestId: q.name === 'Chen Wei' ? 'chen' : undefined, guest: { name: q.name.trim(), country: q.name === 'Chen Wei' ? 'China' : 'Website' }, kind, title: title(q), tourId: q.tourId || undefined, date: q.date, time: f && q.dir === 'in' ? f.sched : q.time, hours: day ? q.hours : undefined,
        flight: f ? { no: f.no, from: q.dir === 'in' ? f.city + (f.city === 'Shanghai' ? ' Pudong (PVG)' : '') : undefined, to: q.dir === 'out' ? f.city : undefined, sched: f.sched, est: f.est, terminal: f.terminal, belt: '45', status: 'scheduled' } : null,
        from: { name: kind === 'airport' ? air : kind === 'drop' ? q.hotel : q.from, sub: '' }, to: { name: kind === 'airport' ? q.hotel : kind === 'drop' ? air : day ? q.from : q.to, sub: '' }, stops: q.stops, guide: q.guide, tickets: q.tickets,
        tier: q.tier, vehicle: vid, adults: q.adults, children: q.children, bags: need, addons: q.addons, note: q.note, chauffeur: null, stage: 'confirmed', lang: q.lang, paid: q.pay === 'Card' ? 'Visa' : q.pay, bookedOn: EM.TODAY }, 'Website');
      EM.go('/done/' + id, { replace: true });
    };
    const Sum = () => html`<div class="col gap-14"><span class="row between gap-12"><span class="col gap-2"><span class="h3">${title(q)}</span><span class="small muted">${when}</span><span class="small muted">${route}</span></span>${!edit && html`<button type="button" class="btn btn-link btn-sm" style="padding:0;height:auto;color:var(--red-deep)" onClick=${() => setEdit(true)}>Change</button>`}</span>
      <${EM.Summary} rows=${Q.lines.map((l) => [l[0], l[2] || fmt.money(l[1])])} total=${['All-in', fmt.money(Q.total)]} /></div>`;
    const btn = html`<button type="button" class="btn btn-primary btn-lg btn-block" disabled=${busy || !okName || !ready(q)} onClick=${pay}>${busy ? html`<span class="spin">${EM.icon('loader-circle', 18)}</span>Confirming` : 'Pay ' + fmt.money(Q.total)}</button>`;
    return html`<${Page} solid=${true} chat=${false}><div class="in" style="padding-top:28px"><div class="w-book"><div class="col gap-32">
        ${edit ? html`<section class="col gap-14" style="border:2px solid var(--ink);border-radius:18px;padding:18px"><div class="row between"><h2 class="h2">Your trip</h2><button type="button" class="btn btn-secondary btn-sm" onClick=${() => setEdit(false)}>Done</button></div><${Trip} q=${q} /></section>`
          : html`<div class="col gap-6"><h1 class="w-h2">Choose your car</h1><span class="body muted">${route}, ${when.toLowerCase().replace(/^(mon|tue|wed|thu|fri|sat|sun)/, (d) => d[0].toUpperCase() + d.slice(1))}. ${fmt.plural(pax, 'person', 'people')}${need ? ', ' + fmt.plural(need, 'bag') : ''}.</span></div>`}
        <section class="col gap-12" role="radiogroup" aria-label="Car">${fits.map((x) => { const on = x.id === vid; return html`<button type="button" key=${x.id} role="radio" aria-checked=${on} class="row gap-16" style=${'text-align:left;background:#fff;border-radius:16px;padding:14px 18px;border:' + (on ? '2px solid var(--ink)' : '1.5px solid var(--line)')} onClick=${() => setQ({ vehicle: x.id })}><${TX.VehicleArt} kind=${x.id} w=${104} /><span class="col gap-2 grow" style="min-width:0"><span class="h3">${x.name}</span><span class="small muted">${q.tier === 'prestige' && x.prestige ? x.prestige : x.model}</span><span class="tiny muted">${x.pax} seats, ${x.bags} bags</span></span><span class="sora tnum" style="font-size:18px;font-weight:700">${fmt.money(quote(q, { vehicle: x.id }).total, { dp: 0 })}</span></button>`; })}</section>
        <section class="col gap-12"><h2 class="h2">Choose the experience</h2><div class="w-3" style="gap:12px" role="radiogroup" aria-label="Experience">${TX.TIERS.map((t) => { const on = q.tier === t.id, no = t.id === 'prestige' && !TX.prestigeOk(vid); return html`<button type="button" key=${t.id} role="radio" aria-checked=${on} disabled=${no} class="col gap-8" style=${'text-align:left;background:#fff;border-radius:16px;padding:16px;opacity:' + (no ? 0.5 : 1) + ';border:' + (on ? '2px solid var(--ink)' : '1.5px solid var(--line)')} onClick=${() => setQ({ tier: t.id })}><span class="row between" style="width:100%"><span class="h3">${t.name}</span><span class="small strong tnum">${fmt.money(quote(q, { tier: t.id }).total, { dp: 0 })}</span></span><span class="small muted">${t.line}</span></button>`; })}</div></section>
        <section class="col gap-4"><h2 class="h2" style="margin-bottom:6px">Add what you need</h2>${TX.ADDONS.filter((a) => (!a.airport || kind === 'airport') && !(a.prestige && q.tier === 'prestige')).map((a) => { const n = q.addons[a.id] || 0, free = TX.addonFree(a, q.tier); return html`<div key=${a.id} class="row gap-14" style="padding:12px 0;border-bottom:1px solid var(--line-soft)"><span style="width:40px;height:40px;border-radius:12px;background:var(--paper-alt);display:flex;align-items:center;justify-content:center;flex:none">${EM.icon(a.icon, 20)}</span><span class="col gap-2 grow"><span class="small strong" style="font-size:14px">${a.name}</span><span class="tiny muted">${a.sub}</span></span><span class="small strong nowrap">${free ? 'Included' : fmt.money(a.price, { dp: 0 })}</span>
            ${a.count ? html`<span class="row gap-6"><button type="button" class="icon-btn round" style="border:1.5px solid var(--line);width:32px;height:32px" aria-label=${'Fewer ' + a.name} disabled=${!n} onClick=${() => setAdd(a.id, n - 1)}>${EM.icon('minus', 15)}</button><span class="tnum strong" style="width:14px;text-align:center">${n}</span><button type="button" class="icon-btn round" style="border:1.5px solid var(--line);width:32px;height:32px" aria-label=${'More ' + a.name} disabled=${n >= a.max} onClick=${() => setAdd(a.id, n + 1)}>${EM.icon('plus', 15)}</button></span>` : html`<${EM.Switch} on=${!!n} label="" onChange=${(on) => setAdd(a.id, on ? 1 : 0)} />`}</div>`; })}</section>
        <section class="col gap-14"><h2 class="h2">Who are we meeting?</h2><div class="g-2"><${EM.Field} label="Name for the sign"><input class="input" value=${q.name} onInput=${(e) => setQ({ name: e.target.value })} /></${EM.Field}><${Pick} label="Your chauffeur speaks" value=${q.lang} options=${['Mandarin', 'English', 'Bahasa Indonesia', 'Hindi', 'Japanese', 'Cantonese', 'Malay', 'Tamil']} onChange=${(v2) => setQ({ lang: v2 })} />
          <${EM.Field} label="WhatsApp or phone"><input class="input" value=${q.phone} onInput=${(e) => setQ({ phone: e.target.value })} /></${EM.Field}><${EM.Field} label="Email for the receipt"><input class="input" value=${q.email} onInput=${(e) => setQ({ email: e.target.value })} /></${EM.Field}></div></section>
        <section class="col gap-12"><h2 class="h2">Pay with</h2><div class="g-4" style="gap:10px" role="radiogroup" aria-label="Payment">${PAY.map(([p, ic]) => html`<button type="button" key=${p} role="radio" aria-checked=${q.pay === p} class="row gap-8 center" style=${'height:52px;border-radius:12px;background:#fff;font-weight:600;font-size:14px;border:' + (q.pay === p ? '2px solid var(--ink)' : '1.5px solid var(--line)')} onClick=${() => setQ({ pay: p })}>${EM.icon(ic, 18)}${p}</button>`)}</div></section>
      </div>
      <aside class="w-side col gap-14 w-hide" style="border:1px solid var(--line);border-radius:20px;padding:20px"><${Sum} />${btn}<ul class="col gap-8 small muted" style="margin:0;padding:0;list-style:none">${['Free to cancel up to 24 hours before', kind === 'airport' ? '60 minutes of free waiting after you land' : '15 minutes of free waiting', 'Your chauffeur\u2019s name and photo the day before'].map((t) => html`<li key=${t} class="row-t gap-8">${EM.icon('check', 16, { color: '#1E7F4F' })}<span>${t}</span></li>`)}</ul></aside></div>
      <div class="w-bar"><div class="row between" style="padding-bottom:10px"><span class="small muted">All-in, tolls and waiting included</span><span class="price-lg">${fmt.money(Q.total)}</span></div>${btn}</div></div></${Page}>`;
  }
  EM.screen('/book', Book, { code: 'S02', title: 'Choose a car and pay, one page', flow: 'site', demo: '/book?demo=sq833' });

  function Done({ params }) {
    const s = EM.useStore(); const b = s.bookings.find((x) => x.id === params.id);
    if (!b) return html`<${Page} solid=${true}><div class="in" style="padding-top:60px"><${EM.Empty} icon="search-x" title="We could not find that booking" action=${html`<a class="btn btn-primary" href="#/">Book a car</a>`} /></div></${Page}>`;
    const c = b.chauffeur && TX.chauffeur(b.chauffeur);
    return html`<${Page} solid=${true} chat=${false}><div class="in" style="padding-top:44px;max-width:680px"><div class="col gap-24"><div class="col gap-10"><span style="width:56px;height:56px;border-radius:99px;background:var(--ok-bg);color:var(--ok);display:flex;align-items:center;justify-content:center">${EM.icon('check', 28)}</span><h1 class="w-h2">You are booked, ${TX.guestName(b)}</h1><span class="body muted">${b.title}, ${TX.whenLabel(b).toLowerCase()}. ${fmt.money(TX.totalOf(b))} paid with ${b.paid}. Your reference is <b style="color:var(--ink)">${b.id}</b>.</span></div>
      ${c ? html`<section class="card col gap-12" style="border:2px solid var(--ink)"><span class="small muted">Your chauffeur is confirmed</span><div class="row gap-14"><${EM.Avatar} name=${c.name} size=${54} tone="ink" /><span class="col gap-2 grow"><span class="h3">${c.name}, ${c.rating} stars</span><span class="small muted">Speaks ${c.langs.join(', ')}</span><span class="small muted">${c.car.colour} ${c.car.model}, ${c.car.plate}</span></span></div></section>` : html`<section class="card col gap-6"><span class="h3">We are choosing your chauffeur now</span><span class="small muted">You get the name, photo, car and plate here and on WhatsApp${b.date === EM.TODAY ? ' within the hour' : ' the day before, by 18:00'}.</span></section>`}
      <div class="row gap-10 wrap"><a class="btn btn-primary btn-lg" href=${'#/t/' + b.id}>Open my trip page</a>${b.guestId === 'chen' && !EM.embed && html`<a class="btn btn-secondary btn-lg" href=${'../traveller/index.html#/trips/' + b.id}>See it in the app</a>`}</div></div></div></${Page}>`;
  }
  EM.screen('/done/:id', Done, { code: 'S03', title: 'Booked', flow: 'site', demo: '/done/' + G });

  /* ---------------------------------------------------------------- the guest's trip page: a link, no app */
  function TripPage({ params }) {
    const s = EM.useStore(); const b = s.bookings.find((x) => x.id === params.id);
    if (!b) return html`<${Find} />`;
    const c = b.chauffeur && TX.chauffeur(b.chauffeur), live = TX.isLive(b), air = b.kind === 'airport', pend = b.extra && b.extra.status === 'pending';
    const T = { confirmed: ['You are booked', 'We are choosing your chauffeur.'], offered: ['You are booked', 'We are choosing your chauffeur.'], assigned: ['Everything is ready', c && c.first + ' will meet you ' + (air ? 'at Changi, Door 4, with your name.' : 'at ' + b.from.name + '.')], on_way: [c && c.first + ' is on the way', air ? 'He will be at Door 4 before you.' : 'Arriving at ' + b.from.name + '.'], waiting: [c && c.first + ' is waiting for you', air ? 'Arrival Hall, Door 4. Free waiting until ' + TX.freeUntil(b) + '.' : 'At ' + b.from.name + '.'], met: ['On your way to ' + b.to.name, 'About 25 minutes along the coast.'], in_progress: ['Enjoy your day', c && c.first + ' stays with you until ' + fmt.hm(fmt.toMins(b.time) + (b.hours || 4) * 60) + '.'], done: ['You have arrived', 'Thank you for riding with us.'], cancelled: ['This booking was cancelled', 'Your refund is on its way.'] }[b.stage];
    const ends = [b.from.name, b.stops && b.stops.length ? TX.stop(b.stops[0]).place : b.to.name];
    return html`<${Page} solid=${true} chat=${false}><div class="in" style="padding-top:32px;max-width:960px"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:24px;align-items:start"><div class="col gap-20"><div class="col gap-6"><span><${EM.Pill} tone=${TX.stage(b).tone} live=${live}>${TX.stage(b).label}</${EM.Pill}></span><h1 class="w-h2" style="margin-top:6px">${T[0]}</h1><span class="body muted">${T[1]}</span></div>
        ${pend && html`<section class="card col gap-12" style="border:2px solid var(--ink)"><span class="row between"><span class="h3">${b.extra.label}?</span><span class="price-lg">${fmt.money(b.extra.amount)}</span></span><div class="row gap-8"><button type="button" class="btn btn-secondary grow" onClick=${() => TX.act.answerExtra(b.id, false)}>No, thanks</button><button type="button" class="btn btn-primary grow" onClick=${() => TX.act.answerExtra(b.id, true)}>Approve</button></div></section>`}
        ${c && html`<section class="card col gap-14"><div class="row gap-14"><${EM.Avatar} name=${c.name} size=${52} tone="ink" /><span class="col gap-2 grow"><span class="h3">${c.name}, ${c.rating} stars</span><span class="small muted">Speaks ${c.langs.join(', ')}</span></span></div><div class="row between small"><span>${c.car.colour} ${c.car.model}</span><span class="ref" style="padding:4px 8px;border:1.5px solid var(--ink);border-radius:6px">${c.car.plate}</span></div><a class="btn btn-ok btn-block" href=${'#/t/' + b.id} onClick=${(e) => { e.preventDefault(); EM.toast('WhatsApp opened with ' + c.first, { tone: 'success', sub: 'Numbers stay private on both sides' }); }}>${EM.icon('message-circle', 18)}Message ${c.first} on WhatsApp</a></section>`}
        ${b.stage === 'waiting' && air && html`<button type="button" class="btn btn-primary btn-lg btn-block" onClick=${() => TX.act.board(b.id, 'guest')}>I am with ${c.first}</button>`}
        <section class="card col gap-12"><h2 class="section-t">Your trip</h2><${EM.Timeline} items=${b.log.filter((l) => l.who !== 'office').map((l) => ({ time: l.t, title: l.title, sub: l.sub, state: 'done' }))} /></section></div>
      <div class="col gap-20"><div style="height:300px;border-radius:20px;overflow:hidden;border:1px solid var(--line)"><${TX.RouteMap} places=${ends} height=${300} pad=${50} progress=${live && b.stage !== 'waiting' ? 0.4 : undefined} live=${live && b.stage !== 'waiting' ? EM.geo.lerp(TX.path(ends), 0.4) : null} /></div><section class="card col gap-10"><h2 class="section-t">Receipt</h2><${EM.Summary} rows=${TX.linesOf(b).map((l) => [l[0], l[2] || fmt.money(l[1])])} total=${['Paid with ' + b.paid, fmt.money(TX.totalOf(b))]} /></section></div></div></div></${Page}>`;
  }
  EM.screen('/t/:id', TripPage, { code: 'S04', title: 'Trip page, no app needed', flow: 'site', demo: '/t/' + G });
  function Find() {
    const [r, setR] = useState(G);
    return html`<${Page} solid=${true}><div class="in" style="padding-top:56px;max-width:480px"><div class="col gap-16"><h1 class="w-h2">Find your booking</h1><${EM.Field} label="Booking reference"><input class="input lg" value=${r} onInput=${(e) => setR(e.target.value.toUpperCase())} /></${EM.Field}><button type="button" class="btn btn-primary btn-lg" disabled=${!/^EM-\d{6}$/.test(r)} onClick=${() => { if (EM.state().bookings.some((b) => b.id === r)) EM.go('/t/' + r); else EM.toast('No booking with that reference', { tone: 'warn', sub: 'Check your confirmation email' }); }}>Open my trip</button></div></div></${Page}>`;
  }
  EM.screen('/find', Find, { code: 'S05', title: 'Find a booking', flow: 'site' });

  /* ---------------------------------------------------------------- tours */
  function Tours() {
    return html`<${Page} solid=${true}><div class="in" style="padding-top:44px"><div class="col gap-8" style="max-width:620px"><h1 class="w-h2">Day tours with your own chauffeur</h1><span class="body muted">Private, from your hotel, with a licensed guide who speaks your language. One price for the car, not per person.</span></div>
      <div class="w-3" style="margin-top:28px">${TX.TOURS.map((t) => html`<a key=${t.id} class="w-tile" href=${'#/tours/' + t.id} style=${'min-height:290px;background-image:url(' + photo(t.photo) + ')'}><span class="col gap-4"><span class="sora" style="font-size:21px;line-height:26px;font-weight:700">${t.name}</span><span class="small" style="color:rgba(255,255,255,.88)">${t.stops.map((x) => TX.stop(x).name.replace(' and lunch', '')).join(', ')}</span><span class="small strong" style="margin-top:4px">${t.hours} hours, ${fmt.money(TX.tourFamily(t), { dp: 0 })}</span></span></a>`)}</div></div></${Page}>`;
  }
  EM.screen('/tours', Tours, { code: 'S06', title: 'Day tours', flow: 'site' });
  function Tour({ params }) {
    const t = TX.tour(params.id) || TX.TOURS[0]; const night = t.id === 'night';
    const [stops, setStops] = useState(t.stops.slice()); const [tix, setTix] = useState([]);
    useEffect(() => { setStops(t.stops.slice()); setTix([]); }, [t.id]);
    const hours = Math.max(t.hours, Math.ceil((EM.sum(stops, (x) => TX.stop(x).mins) + (stops.length + 1) * 25) / 60));
    const Q = TX.quote({ kind: 'tour', vehicle: 'mpv', tier: 'signature', hours, guide: true, addons: {}, tickets: tix.map((x) => ({ stop: x, adults: 2, children: 0 })) });
    let clock = fmt.toMins(night ? '18:30' : '09:00');
    const add = TX.STOPS.filter((x) => !stops.includes(x.id) && !!x.evening === night);
    const go = () => { setQ({ mode: 'tour', tourId: t.id, stops: stops.slice(), hours, guide: true, time: night ? '18:30' : '09:00', tickets: tix.map((x) => ({ stop: x, adults: 2, children: 0 })), vehicle: 'mpv', tier: 'signature', date: EM.state().q.date }); EM.go('/book'); };
    return html`<${Page} solid=${true}><div class="t-photo" style=${'height:min(340px,44vh);background-image:url(' + photo(t.photo) + ');background-position:center 40%'}></div><div class="in" style="padding-top:28px"><div class="w-book"><div class="col gap-28"><div class="col gap-8"><h1 class="w-h2">${t.name}</h1><span class="body muted" style="max-width:560px">${t.blurb}</span></div>
        <section class="col gap-12"><h2 class="h2">Your day</h2>${stops.map((id) => { const x = TX.stop(id); clock += 25; const at = fmt.hm(clock); clock += x.mins; return html`<div key=${id} class="row gap-16" style="border:1px solid var(--line);border-radius:16px;padding:12px"><span class="t-photo" style=${'width:104px;height:78px;border-radius:11px;flex:none;background-image:url(' + photo(x.photo) + ')'}></span><span class="col gap-2 grow" style="min-width:0"><span class="tiny muted tnum">${at}, ${fmt.dur(x.mins)}</span><span class="h3">${x.name}</span><span class="small muted">${x.desc}</span>${x.ticket && html`<label class="row gap-8 small" style="margin-top:4px"><input type="checkbox" checked=${tix.includes(id)} onChange=${() => setTix(tix.includes(id) ? tix.filter((y) => y !== id) : tix.concat([id]))} />Add tickets for two, ${fmt.money(x.ticket.adult * 2, { dp: 0 })}</label>`}</span><button type="button" class="icon-btn" aria-label=${'Remove ' + x.name} disabled=${stops.length < 2} onClick=${() => { setStops(stops.filter((y) => y !== id)); setTix(tix.filter((y) => y !== id)); }}>${EM.icon('x', 18)}</button></div>`; })}</section>
        ${add.length > 0 && html`<section class="col gap-12"><h2 class="h2">Add a stop</h2><div class="row gap-8 wrap">${add.map((x) => html`<button type="button" key=${x.id} class="chip" onClick=${() => setStops(stops.concat([x.id]))}>${EM.icon('plus', 15)}${x.name}</button>`)}</div></section>`}</div>
      <aside class="w-side col gap-14" style="border:1px solid var(--line);border-radius:20px;padding:20px"><div style="height:170px;border-radius:14px;overflow:hidden"><${TX.RouteMap} places=${['Marina Grove Hotel'].concat(stops.map((x) => TX.stop(x).place))} height=${170} pad=${28} /></div><span class="row between"><span class="body">${hours} hours, up to six people</span><span class="price-lg">${fmt.money(Q.total, { dp: 0 })}</span></span><button type="button" class="btn btn-primary btn-lg btn-block" onClick=${go}>Book this day</button><span class="small muted">Guide, tolls, parking and waiting included.</span></aside></div></div></${Page}>`;
  }
  EM.screen('/tours/:id', Tour, { code: 'S07', title: 'One tour, build your day', flow: 'site', demo: '/tours/highlights' });

  /* ---------------------------------------------------------------- hotels: book for a guest */
  function Hotels() {
    const s = EM.useStore();
    const [f, setF] = useState({ guest: 'Ms Laura Bianchi', room: '1208', to: 'Changi Airport T3', time: '19:00', vehicle: 'sedan', margin: 20 });
    const up = (o) => setF(Object.assign({}, f, o));
    const kind = /Changi/.test(f.to) ? 'drop' : 'transfer', net = TX.quote({ kind, vehicle: f.vehicle, tier: 'classic', addons: {} }).total, guestPays = Math.round(net * (1 + f.margin / 100));
    const mine = s.bookings.filter((b) => b.channel === 'Marina Grove Hotel' && b.stage !== 'cancelled').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const book = () => { const id = 'EM-' + (570800 + s.bookings.length); TX.act.create({ id, kind, title: kind === 'drop' ? 'Airport drop-off' : 'One way', date: EM.TODAY, time: f.time, guest: { name: f.guest, country: 'Room ' + f.room }, lang: 'English', adults: 2, children: 0, bags: 2, from: { name: 'Marina Grove Hotel', sub: '' }, to: { name: f.to, sub: '' }, tier: 'classic', vehicle: f.vehicle, addons: {}, chauffeur: null, stage: 'confirmed', paid: 'Hotel account', bookedOn: EM.TODAY }, 'Marina Grove Hotel'); EM.toast('Booked for ' + f.guest, { tone: 'success', sub: 'She gets a trip link on WhatsApp. It is on your monthly bill.' }); };
    return html`<${Page} solid=${true}><div class="in" style="padding-top:44px"><div class="col gap-8" style="max-width:640px"><h1 class="w-h2">Cars for your guests, from the front desk</h1><span class="body muted">Your concierge books in half a minute, sees where the car is, and you earn on every ride. This is the page your hotel partners get.</span></div>
      <div class="w-book" style="margin-top:28px"><section class="card col gap-16" style="border-radius:20px"><div class="row between"><h2 class="h2">Book for a guest</h2><span class="small muted">Marina Grove Hotel</span></div>
          <div class="g-2"><${EM.Field} label="Guest"><input class="input" value=${f.guest} onInput=${(e) => up({ guest: e.target.value })} /></${EM.Field}><${EM.Field} label="Room"><input class="input" value=${f.room} onInput=${(e) => up({ room: e.target.value })} /></${EM.Field}><${Pick} label="Going to" value=${f.to} options=${['Changi Airport T1', 'Changi Airport T2', 'Changi Airport T3', 'Gardens by the Bay', 'Sentosa', 'Clarke Quay', 'Chinatown']} onChange=${(v) => up({ to: v })} /><${EM.Field} label="Today at"><input class="input" type="time" value=${f.time} onInput=${(e) => up({ time: e.target.value })} /></${EM.Field}></div>
          <div class="row gap-10" role="radiogroup" aria-label="Car">${['sedan', 'mpv', 'van'].map((id) => html`<button type="button" key=${id} role="radio" aria-checked=${f.vehicle === id} class="col gap-6 grow" style=${'align-items:center;background:#fff;border-radius:14px;padding:12px 8px;border:' + (f.vehicle === id ? '2px solid var(--ink)' : '1.5px solid var(--line)')} onClick=${() => up({ vehicle: id })}><${TX.VehicleArt} kind=${id} w=${84} /><span class="tiny strong">${TX.vehicle(id).pax} seats</span></button>`)}</div>
          <label class="col gap-8"><span class="row between"><span class="label">Your margin</span><span class="small strong">${f.margin}%</span></span><input type="range" min="0" max="35" step="5" value=${f.margin} onInput=${(e) => up({ margin: Number(e.target.value) })} /></label>
          <div class="g-3" style="background:var(--paper-alt);border-radius:14px;padding:14px 16px">${[['You pay us', net], ['Guest pays', guestPays], ['You earn', guestPays - net]].map(([l, v], i) => html`<span key=${l} class="col gap-2"><span class="tiny muted">${l}</span><span class="sora tnum" style=${'font-size:20px;font-weight:700;' + (i === 2 ? 'color:var(--ok)' : '')}>${fmt.money(v, { dp: 0 })}</span></span>`)}</div>
          <button type="button" class="btn btn-primary btn-lg btn-block" disabled=${!f.guest.trim()} onClick=${book}>Book and send the guest a link</button></section>
        <aside class="w-side col gap-12"><h2 class="h2">Your guests today</h2>${mine.map((b) => html`<a key=${b.id} href=${'#/t/' + b.id} class="card col gap-6" style="color:inherit;padding:14px 16px"><span class="row between gap-8"><span class="small strong">${TX.guestName(b)}</span><span class="small tnum">${b.time}</span></span><span class="tiny muted">${b.from.name === 'Marina Grove Hotel' ? 'To ' + b.to.name : 'From ' + b.from.name}</span><span><${EM.Pill} tone=${TX.stage(b).tone}>${TX.stage(b).label}</${EM.Pill}></span></a>`)}</aside></div></div></${Page}>`;
  }
  EM.screen('/hotels', Hotels, { code: 'S08', title: 'For hotels: book for a guest', flow: 'site' });

  EM.start({ id: 'tour-web', version: 1, role: 'web', name: 'EasyMove Singapore', tagline: 'The booking website.', layout: 'web', home: '/', dock: false, flows: [{ id: 'site', label: 'Website' }] });
})();
