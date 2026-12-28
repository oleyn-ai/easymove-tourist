/* C03 · Book step 3: extras, the chauffeur's language and notes. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html } = EM;
  const fmt = EM.fmt;
  const TX = window.TX;
  const TA = window.TA;

  const LANGS = ['Mandarin', 'English', 'Bahasa Indonesia', 'Malay', 'Tamil', 'Hindi', 'Japanese', 'Korean'];

  function Extras() {
    const s = EM.useStore();
    const d = s.draft || TA.ensureDraft();
    const isAir = d.kind === 'airport' || d.kind === 'drop';
    const q = TX.quote(d);
    const list = TX.ADDONS.filter((a) => (!a.airport || d.kind === 'airport'));
    const setCount = (id, n) => TA.setDraft((x) => { x.addons = Object.assign({}, x.addons, { [id]: n }); if (!n) delete x.addons[id]; });
    return html`<${EM.Screen} title="Extras" sub="Optional" back="/book/review"
      footer=${html`<div class="row gap-12"><span class="col grow"><span class="tiny muted">Total, all-in</span><span class="price-lg">${fmt.money(q.total)}</span></span>
        <button type="button" class="btn btn-primary btn-lg" style="min-width:150px" onClick=${() => EM.go('/book/review')}>Done</button></div>`}>
      <div class="col gap-20">
        <div class="col gap-10">
          <h2 class="section-t">Add to your ride</h2>
          ${list.map((a) => {
            const n = (d.addons || {})[a.id] || 0;
            const incl = TX.addonFree(a, d.tier);
            return html`<div key=${a.id} class="row gap-12" style="padding:12px 14px;background:#fff;border:1px solid var(--line);border-radius:14px">
              <${TA.Ico} name=${a.icon} />
              <span class="col gap-2 grow" style="min-width:0"><span class="small strong" style="font-size:14px">${a.name}</span><span class="tiny muted">${a.sub}</span>
                <span class="tiny strong">${incl ? 'Included in ' + TX.tier(d.tier).name : fmt.money(a.price, { dp: 0 }) + (a.unit ? ' per ' + a.unit : '')}</span></span>
              ${incl && !a.count ? EM.icon('circle-check', 22, { color: '#1E7F4F' })
                : a.count ? html`<span class="row gap-8">
                    <button type="button" class="icon-btn round" style="border:1.5px solid var(--line);width:32px;height:32px" aria-label=${'Remove ' + a.name} disabled=${!n} onClick=${() => setCount(a.id, n - 1)}>${EM.icon('minus', 16)}</button>
                    <span class="tnum strong" style="min-width:14px;text-align:center">${n}</span>
                    <button type="button" class="icon-btn round" style="border:1.5px solid var(--line);width:32px;height:32px" aria-label=${'Add ' + a.name} disabled=${n >= a.max} onClick=${() => setCount(a.id, n + 1)}>${EM.icon('plus', 16)}</button></span>`
                : html`<${EM.Switch} on=${!!n} onChange=${(v) => setCount(a.id, v ? 1 : 0)} label="" />`}
            </div>`;
          })}
          ${(d.kind === 'hourly' || d.kind === 'tour') && html`<div class="row gap-12" style="padding:12px 14px;background:#fff;border:1px solid var(--line);border-radius:14px">
            <${TA.Ico} name="languages" />
            <span class="col gap-2 grow"><span class="small strong" style="font-size:14px">Guided by your chauffeur</span><span class="tiny muted">A chauffeur who is also an STB-licensed tourist guide</span><span class="tiny strong">${fmt.money(TX.GUIDE_PER_HOUR, { dp: 0 })} per hour</span></span>
            <${EM.Switch} on=${!!d.guide} onChange=${(v) => TA.setDraft({ guide: v })} label="" /></div>`}
        </div>
        ${d.children > 0 && !((d.addons || {}).childseat || (d.addons || {}).booster) && html`<div class="note warn">${EM.icon('baby', 18)}<span>Children under 1.35 m need a child seat or booster in Singapore. Add one above and it will be fitted before pickup.</span></div>`}
        <div class="col gap-10">
          <h2 class="section-t">Your chauffeur speaks</h2>
          <div class="row gap-8 wrap">${LANGS.map((l) => html`<${EM.Chip} key=${l} on=${(d.lang || s.prefs.chauffeurLang) === l} onClick=${() => TA.setDraft({ lang: l })}>${l}</${EM.Chip}>`)}</div>
          <span class="tiny muted">${d.tier === 'classic' ? 'Classic chauffeurs speak English. Choose Signature to be matched by language.' : 'We match your chauffeur by language. Mandarin, English and Bahasa are always available.'}</span>
        </div>
        <${EM.Field} label="Notes for your chauffeur" optional=${true}><textarea class="textarea" rows="3" placeholder="A folding stroller, a wheelchair, a birthday surprise…" value=${d.note || ''} onInput=${(e) => TA.setDraft({ note: e.target.value })}></textarea></${EM.Field}>
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/book/extras', Extras, { code: 'C03', title: 'Book: extras', flow: 'book', surface: 'app' });
})();
