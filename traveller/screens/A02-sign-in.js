/* A02 · Sign in: phone number from any country, or Apple, Google or WeChat. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, useState } = EM;

  const CODES = [['+86', 'China'], ['+62', 'Indonesia'], ['+60', 'Malaysia'], ['+61', 'Australia'], ['+91', 'India'], ['+81', 'Japan'], ['+82', 'Korea'], ['+65', 'Singapore'], ['+44', 'United Kingdom'], ['+1', 'United States']];

  function SignIn() {
    const [cc, setCc] = useState('+86');
    const [num, setNum] = useState('138 0000 4409');
    const digits = num.replace(/\D/g, '');
    const ok = digits.length >= 7 && digits.length <= 12;
    const next = (via) => { EM.toast(via ? 'Signed in with ' + via : 'Code sent to ' + cc + ' ' + num, { tone: 'success', sub: via ? 'Welcome, Chen Wei' : 'Demo: signed in straight away' }); EM.go('/home'); };
    return html`<${EM.Screen} title="" back="/welcome" white=${true} footer=${html`<button type="button" class="btn btn-primary btn-lg btn-block" disabled=${!ok} onClick=${() => next(null)}>Send code</button>`}>
      <div class="col gap-20">
        <div class="col gap-6"><h1 class="h1">Sign in to see your trips</h1><span class="body muted">Your bookings, your chauffeur's details and live updates, in one place.</span></div>
        <div class="col gap-8">
          <span class="label">Mobile number</span>
          <div class="row gap-8">
            <select class="select lg" style="width:118px" value=${cc} onChange=${(e) => setCc(e.target.value)} aria-label="Country code">${CODES.map(([c, n]) => html`<option key=${c} value=${c}>${c} ${n}</option>`)}</select>
            <input class="input lg grow" inputmode="tel" value=${num} onInput=${(e) => setNum(e.target.value)} aria-label="Mobile number" />
          </div>
          <span class="tiny muted">We send a 6-digit code by SMS or WhatsApp. Overseas numbers work.</span>
        </div>
        <div class="row gap-12" style="color:var(--ink-faint)"><span class="grow" style="height:1px;background:var(--line)"></span><span class="tiny">or</span><span class="grow" style="height:1px;background:var(--line)"></span></div>
        <div class="col gap-10">
          <button type="button" class="btn btn-secondary btn-lg btn-block" onClick=${() => next('WeChat')}>${EM.icon('message-circle', 18)}Continue with WeChat</button>
          <button type="button" class="btn btn-secondary btn-lg btn-block" onClick=${() => next('Apple')}>${EM.icon('apple', 18)}Continue with Apple</button>
          <button type="button" class="btn btn-secondary btn-lg btn-block" onClick=${() => next('Google')}>${EM.icon('globe', 18)}Continue with Google</button>
        </div>
        <span class="tiny muted center-t">By continuing you agree to the <a href="#/signin" onClick=${(e) => { e.preventDefault(); EM.toast('Terms of Service opened (demo)', { tone: 'info' }); }}>Terms</a> and <a href="#/signin" onClick=${(e) => { e.preventDefault(); EM.toast('Privacy Policy opened (demo)', { tone: 'info' }); }}>Privacy Policy</a>.</span>
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/signin', SignIn, { code: 'A02', title: 'Sign in', flow: 'start', surface: 'app' });
})();
