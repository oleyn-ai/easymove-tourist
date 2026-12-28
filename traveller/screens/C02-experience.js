/* C02 · Book step 2: choose the experience (Classic, Signature, Prestige) and the vehicle. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const TA = window.TA;

  function Experience() {
    const s = EM.useStore();
    const d = s.draft || TA.ensureDraft();
    const pax = d.adults + d.children;
    const isAir = d.kind === 'airport' || d.kind === 'drop';
    const priceOf = (vid, tid) => TX.quote(Object.assign({}, d, { vehicle: vid, tier: tid })).total; /* full total with this choice, so cards match the footer */
    const q = TX.quote(d);
    const setTier = (tid) => TA.setDraft((x) => { x.tier = tid; if (tid === 'prestige' && !TX.prestigeOk(x.vehicle)) x.vehicle = 'mpv'; });
    return html`<${EM.Screen} title="Choose your car" sub="Step 2 of 3" back="/book/details" bodyStyle="padding-top:12px"
      footer=${html`<div class="row gap-12"><span class="col grow"><span class="tiny muted">${TX.tier(d.tier).name} · ${TX.vehicle(d.vehicle).name}</span><span class="price-lg">${fmt.money(q.total)}</span></span>
        <button type="button" class="btn btn-primary btn-lg" style="min-width:150px" onClick=${() => EM.go('/book/review')}>Continue</button></div>`}>
      <div class="col gap-20">
        <div class="col gap-10" role="radiogroup" aria-label="Experience">${TX.TIERS.map((t) => {
          const on = d.tier === t.id;
          return html`<button type="button" key=${t.id} role="radio" aria-checked=${on} onClick=${() => setTier(t.id)}
            class="col gap-10" style=${'text-align:left;padding:16px;border-radius:16px;background:' + (on ? '#fff' : '#fff') + ';border:' + (on ? '2px solid var(--ink)' : '1.5px solid var(--line)') + ';box-shadow:' + (on ? '0 8px 20px -12px rgba(0,0,0,.35)' : 'none')}>
            <div class="row between gap-8">
              <span class="row gap-8"><span class="sora" style="font-size:18px;font-weight:700;letter-spacing:-0.02em">${t.name}</span>${t.popular ? html`<span class="tag red">Most chosen</span>` : null}</span>
              <span class="row gap-8"><span class="sora tnum" style="font-weight:700;font-size:16px">${fmt.money(priceOf(t.id === 'prestige' && !TX.prestigeOk(d.vehicle) ? 'mpv' : d.vehicle, t.id), { dp: 0 })}</span>
                <span style=${'width:22px;height:22px;border-radius:999px;flex:none;border:' + (on ? '7px solid var(--ink)' : '2px solid #BDBDBD')}></span></span>
            </div>
            <span class="small muted">${t.line}</span>
            ${on && html`<ul class="col gap-6" style="margin:2px 0 0;padding:0;list-style:none">${t.perks.map((p) => html`<li key=${p} class="row gap-8 small">${EM.icon('check', 16, { color: '#1E7F4F' })}${p}</li>`)}</ul>`}
          </button>`;
        })}</div>

        <div class="col gap-10">
          <div class="row-b between"><h2 class="section-t">Vehicle</h2><span class="tiny muted">${fmt.plural(pax, 'traveller')}${isAir ? ' · ' + fmt.plural(d.bags, 'bag') : ''}</span></div>
          ${TX.VEHICLES.filter((v) => v.id !== 'coach' || pax > 13).map((v) => {
            const fits = v.pax >= pax && (!isAir || v.bags >= d.bags);
            const prestigeNo = d.tier === 'prestige' && !v.prestige;
            const dis = !fits || prestigeNo;
            const on = d.vehicle === v.id;
            return html`<button type="button" key=${v.id} disabled=${dis} onClick=${() => TA.setDraft({ vehicle: v.id })} class=${'option-card ' + (on ? 'on' : '')} style=${'align-items:center;gap:12px;padding:12px 14px;' + (dis ? 'opacity:.45;cursor:not-allowed' : '')} aria-pressed=${on}>
              <span style="width:96px;flex:none;display:flex;justify-content:center"><${TX.VehicleArt} kind=${v.id} w=${92} /></span>
              <span class="col gap-2 grow" style="min-width:0"><span class="small strong" style="font-size:14px">${v.name}</span>
                <span class="tiny muted ellipsis">${d.tier === 'prestige' && v.prestige ? v.prestige : v.model}</span>
                <span class="row gap-10 tiny muted">${EM.icon('users', 13)} ${v.pax}<span class="row gap-4">${EM.icon('luggage', 13)} ${v.bags}</span></span></span>
              <span class="col" style="align-items:flex-end;gap:2px">${dis ? html`<span class="tiny muted">${prestigeNo ? 'Not in Prestige' : 'Too small'}</span>` : html`<span class="small strong tnum">${fmt.money(priceOf(v.id, d.tier), { dp: 0 })}</span>`}</span>
            </button>`;
          })}
          <div class="note neutral">${EM.icon('shield-check', 18)}<span>Every price is all-in: tolls, ERP, parking and the chauffeur's waiting time are included. Nothing is paid in cash on the day.</span></div>
        </div>
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/book/experience', Experience, { code: 'C02', title: 'Book: experience and vehicle', flow: 'book', surface: 'app' });
})();
