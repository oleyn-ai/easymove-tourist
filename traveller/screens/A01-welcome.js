/* A01 · Welcome: language, sign in, or find a booking by reference. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, h, useState } = EM;
  const TA = window.TA;

  const LANGS = [['English', 'English'], ['中文', 'Chinese'], ['Bahasa', 'Bahasa Indonesia'], ['हिन्दी', 'Hindi'], ['日本語', 'Japanese'], ['한국어', 'Korean']];

  function FindBooking({ close }) {
    const [ref, setRef] = useState('EM-570318');
    const ok = /^EM-\d{6}$/i.test(ref.trim());
    return html`<div class="modal-bd col gap-12" style="padding-top:0">
      <span class="small muted">Booked on WhatsApp, with a hotel or a travel agent? Enter the reference from your confirmation.</span>
      <${EM.Field} label="Booking reference"><input class="input lg" value=${ref} onInput=${(e) => setRef(e.target.value)} placeholder="EM-000000" /></${EM.Field}>
      <button type="button" class="btn btn-primary btn-lg btn-block" disabled=${!ok} onClick=${() => { close(); EM.go('/trips/' + ref.trim().toUpperCase()); }}>Find my booking</button>
    </div>`;
  }

  function Welcome() {
    const s = EM.useStore();
    const lang = s.prefs.lang;
    return html`<${EM.Screen} header=${null} pad=${false} bodyStyle="background:#111">
      <div style="position:relative;min-height:100%;display:flex;flex-direction:column;justify-content:flex-end;background:#111 url(${EM.asset('photos/merlion-night.jpg')}) 62% center/cover no-repeat">
        <div style="position:absolute;inset:0;background:linear-gradient(180deg,rgba(10,10,12,.35) 0%,rgba(10,10,12,.05) 30%,rgba(10,10,12,.78) 62%,#0B0B0D 100%)"></div>
        <div style="position:absolute;top:calc(56px + env(safe-area-inset-top));left:24px"><${EM.Logo} white=${true} height=${26} /></div>
        <div class="col gap-20" style="position:relative;padding:0 24px calc(28px + env(safe-area-inset-bottom))">
          <div class="col gap-12">
            <h1 class="sora" style="color:#fff;font-size:32px;line-height:38px;font-weight:700;letter-spacing:-0.025em">Your private chauffeur in Singapore</h1>
            <p style="color:rgba(255,255,255,.82);font-size:15px;line-height:22px">Met at Changi with your name, driven in your language, one fixed price before you go.</p>
          </div>
          <div class="row gap-8 wrap" role="group" aria-label="Language">${LANGS.map(([label, full]) => html`<button type="button" key=${label} aria-pressed=${lang === full} onClick=${() => { EM.set((st) => { st.prefs.lang = full; }); if (full !== 'English') EM.toast('Language set to ' + full, { tone: 'info', sub: 'This demo shows English screens' }); }}
            style=${'height:36px;padding:0 14px;border-radius:999px;font-size:13px;font-weight:600;border:1px solid ' + (lang === full ? '#fff' : 'rgba(255,255,255,.28)') + ';background:' + (lang === full ? '#fff' : 'rgba(255,255,255,.08)') + ';color:' + (lang === full ? '#111' : '#fff')}>${label}</button>`)}</div>
          <div class="col gap-10">
            <a class="btn btn-primary btn-lg btn-block" href="#/signin">Get started</a>
            <button type="button" class="btn btn-lg btn-block" style="background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.24)" onClick=${() => EM.sheet({ title: 'Find a booking', render: (close) => h(FindBooking, { close }) })}>I have a booking reference</button>
          </div>
        </div>
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/welcome', Welcome, { code: 'A01', title: 'Welcome', flow: 'start', surface: 'app' });
})();
