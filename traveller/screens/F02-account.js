/* F02 · Account: travellers, payment, language and currency, help. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html } = EM;
  const fmt = EM.fmt;

  function Account() {
    const s = EM.useStore();
    const pick = async (title, key, options) => {
      const v = await EM.confirm({ title, input: { label: title, type: 'select', options }, confirmLabel: 'Save' });
      if (v) { EM.set((st) => { st.prefs[key] = v; }); EM.toast(title + ': ' + v, { tone: 'success' }); }
    };
    const row = (icon, label, value, fn) => html`<button type="button" class="list-row" onClick=${fn}><span class="ico">${EM.icon(icon, 18)}</span><span class="grow col gap-2"><span class="small strong">${label}</span>${value && html`<span class="tiny muted">${value}</span>`}</span>${EM.icon('chevron-right', 18, { color: '#9E9E9E' })}</button>`;
    return html`<${EM.Screen} title="Account" tab="account">
      <div class="col gap-16">
        <section class="m-card row gap-12">
          <span class="avatar ink" style="width:52px;height:52px;font-size:18px;border-radius:999px;font-family:var(--sora)">${fmt.initials(s.user.name)}</span>
          <span class="col gap-2 grow"><span class="h3">${s.user.name}</span><span class="tiny muted">${s.user.phone} · ${s.user.city}</span></span>
          <button type="button" class="btn btn-secondary btn-sm" onClick=${() => EM.toast('Profile editing opened (demo)', { tone: 'info' })}>Edit</button>
        </section>
        <section class="col gap-6"><h2 class="label muted" style="padding-left:4px">Travelling with you</h2>
          <div class="list m-card" style="padding:0 16px">${s.party.map((p) => html`<div key=${p.name} class="list-row"><span class="avatar tint" style="width:36px;height:36px;font-size:12px;border-radius:999px">${fmt.initials(p.name)}</span><span class="grow col gap-2"><span class="small strong">${p.name}</span><span class="tiny muted">${p.kind}</span></span></div>`)}
            <button type="button" class="list-row" onClick=${() => EM.toast('Add a traveller (demo)', { tone: 'info', sub: 'Names go on the chauffeur\u2019s sign and the booking' })}><span class="ico">${EM.icon('user-plus', 18)}</span><span class="grow small strong" style="color:var(--red-deep)">Add a traveller</span></button></div></section>
        <section class="col gap-6"><h2 class="label muted" style="padding-left:4px">Preferences</h2>
          <div class="list m-card" style="padding:0 16px">
            ${row('globe', 'App language', s.prefs.lang, () => pick('App language', 'lang', ['English', 'Chinese', 'Bahasa Indonesia', 'Hindi', 'Japanese', 'Korean']))}
            ${row('languages', 'Chauffeur language', s.prefs.chauffeurLang, () => pick('Chauffeur language', 'chauffeurLang', ['Mandarin', 'English', 'Bahasa Indonesia', 'Malay', 'Tamil', 'Hindi', 'Japanese', 'Korean']))}
            ${row('coins', 'Show prices in', s.prefs.currency === 'SGD' ? 'Singapore dollars (S$)' : s.prefs.currency, () => pick('Show prices in', 'currency', ['SGD', 'CNY', 'IDR', 'INR', 'AUD', 'USD']))}
            ${row('wallet', 'Payment methods', s.payments.map((p) => p.label).join(', '), () => EM.toast('Payment methods opened (demo)', { tone: 'info' }))}
          </div></section>
        <section class="col gap-6"><h2 class="label muted" style="padding-left:4px">Help</h2>
          <div class="list m-card" style="padding:0 16px">
            ${row('message-circle', 'Chat with us on WhatsApp', 'Chinese, English or Bahasa, day and night', () => EM.go('/help'))}
            ${row('file-text', 'Cancellation and waiting time', 'Free up to 24 hours before. 60 min free at the airport', () => EM.toast('Policy opened (demo)', { tone: 'info' }))}
            ${row('log-out', 'Sign out', '', () => { EM.toast('Signed out', { tone: 'info' }); EM.go('/welcome'); })}
          </div></section>
        <span class="micro muted center-t">EasyMove · sample data for illustration</span>
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/account', Account, { code: 'F02', title: 'Account', flow: 'account', surface: 'app' });
})();
