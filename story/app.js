/* The full story: three live phones (guest, office, chauffeur) share one booking. The client taps the real buttons
   on the real apps; every tap shows on the other two phones. Steps come from TX.STORY in shared/live.js. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, useState, useEffect, useRef, useLayoutEffect } = EM;
  const TX = window.TX;
  const G = TX.GOLDEN;
  const APP = { web: '../website/index.html', app: '../traveller/index.html', ops: '../ops/index.html', driver: '../driver/index.html' };
  const WHO = {
    guest: { name: 'Chen Wei', what: 'Your guest', short: 'Guest' },
    office: { name: 'Sarah Lim', what: 'Your office', short: 'Office' },
    driver: { name: 'Daniel Tan', what: 'Your chauffeur', short: 'Chauffeur' },
  };
  const T = '/trips/' + G, D = '/trip/' + G, O = '/booking/' + G;
  const AT = {
    book: ['web:/book?demo=sq833', 'ops:/today', 'driver:/today'],
    assign: ['web:/done/' + G, 'ops:' + O, 'driver:/today'],
    accept: ['web:/done/' + G, 'ops:' + O, 'driver:/offer/' + G],
    setoff: ['app:' + T, 'ops:' + O, 'driver:' + D],
    meet: ['app:/home', 'ops:' + O, 'driver:' + D],
    board: ['app:' + T + '/meet', 'ops:/map', 'driver:' + D],
    extra: ['app:' + T + '/live', 'ops:/map', 'driver:' + D],
    approve: ['app:' + T + '/live', 'ops:' + O, 'driver:' + D],
    arrive: ['app:' + T + '/live', 'ops:' + O, 'driver:' + D],
    rate: ['app:' + T + '/done', 'ops:' + O, 'driver:' + D],
    end: ['app:/home', 'ops:' + O, 'driver:/earnings'],
  };
  const ROLES = ['guest', 'office', 'driver'];

  const css = document.createElement('style');
  css.textContent = `
  .st{height:100vh;height:100dvh;display:grid;grid-template-columns:clamp(300px,26vw,400px) minmax(0,1fr);grid-template-rows:minmax(0,1fr);background:#F1F1EF;overflow:hidden}
  .st-l{display:flex;flex-direction:column;background:#fff;border-right:1px solid var(--line);padding:20px 26px 20px;min-height:0;overflow:auto}
  .st-l h1{font-family:var(--sora);font-weight:700;font-size:clamp(23px,2vw,30px);line-height:1.2;letter-spacing:-0.026em;text-wrap:balance;margin:0}
  .st-steps{display:flex;gap:4px}
  .st-steps button{flex:1;height:20px;padding:0;border:0;background:none;display:flex;align-items:center}
  .st-steps i{display:block;height:4px;width:100%;border-radius:3px;background:#DADAD7}
  .st-steps .past i{background:var(--ink)}
  .st-steps .now i{background:var(--red)}
  .st-r{display:flex;justify-content:center;align-items:center;gap:clamp(14px,1.8vw,34px);min-width:0;min-height:0;padding:10px 20px;overflow:hidden}
  .st-p{display:flex;flex-direction:column;gap:10px;align-items:center;transition:opacity .35s ease,transform .35s ease;transform-origin:50% 60%}
  .st-p.off{opacity:.74;transform:scale(.955)}
  .st-ph{position:relative;background:#111;border-radius:38px;padding:7px;box-shadow:0 30px 60px -30px rgba(0,0,0,.45);transition:box-shadow .35s ease}
  .st-p.on .st-ph{box-shadow:0 0 0 3px var(--red),0 34px 70px -28px rgba(0,0,0,.5)}
  .st-sc{overflow:hidden;border-radius:31px;background:#fff;position:relative}
  .st-sc iframe{border:0;display:block;transform-origin:0 0;background:#fff}
  .st-tabs{display:none}
  @keyframes st-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
  .st-in{animation:st-in .35s ease-out}
  @media (prefers-reduced-motion:reduce){.st-in{animation:none}.st-p,.st-ph{transition:none}}
  @media (max-width:900px){
    .st{display:flex;flex-direction:column;background:#fff}
    .st-l{border:0;padding:calc(8px + env(safe-area-inset-top)) 18px 10px;overflow:visible;flex:none;gap:6px!important}
    .st-l .st-in{gap:8px!important}
    .st-l h1{font-size:19px}
    .st-text,.st-hide{display:none!important}
    .st-r{flex:1;min-height:0;padding:0;align-items:stretch;position:relative}
    .st-p{position:absolute;inset:0;opacity:0;visibility:hidden;transform:none!important;gap:0}
    .st-p.show{opacity:1;visibility:visible}
    .st-ph{padding:0;border-radius:0!important;box-shadow:none!important;width:100%;height:100%;background:#fff}
    .st-sc{border-radius:0}
    .st-cap{display:none}
    .st-tabs{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px solid var(--line);border-bottom:1px solid var(--line);flex:none;background:#fff}
    .st-tabs button{border:0;background:none;height:42px;font-size:13px;font-weight:600;color:var(--ink-soft);display:flex;align-items:center;justify-content:center;gap:6px;border-bottom:2.5px solid transparent}
    .st-tabs button.on{color:var(--ink);border-bottom-color:var(--ink)}
  }`;
  document.head.appendChild(css);

  function useBox(ref) { const [b, setB] = useState({ w: 0, h: 0 }); useLayoutEffect(() => { const f = () => ref.current && setB({ w: ref.current.clientWidth, h: ref.current.clientHeight }); f(); const ro = new ResizeObserver(f); ro.observe(ref.current); return () => ro.disconnect(); }, []); return b; }

  function Phone({ role, target, nonce, on, show, box, small }) {
    const fr = useRef(); const cur = useRef(null);
    const [app, path] = [target.slice(0, target.indexOf(':')), target.slice(target.indexOf(':') + 1)];
    useEffect(() => {
      const f = fr.current; if (!f) return;
      const win = f.contentWindow;
      if (cur.current === app && win && win.EM && win.EM.go) { win.EM.closeAll(); win.EM.dismissPush(); win.EM.go(path); } else { cur.current = app; f.src = APP[app] + '?embed#' + path; }
    }, [target, nonce]);
    let k, W, H;
    if (small) { W = box.w || 390; H = box.h || 600; k = 1; } else { const each = (box.w - 40 - 2 * Math.min(34, Math.max(14, innerWidth * 0.018))) / 3 - 14, hh = box.h - 20 - 44 - 14; k = Math.min(1, each / 390, hh / 836); W = 390; H = 836; }
    return html`<div class=${'st-p ' + (on ? 'on ' : 'off ') + (show ? 'show' : '')}><div class="st-ph"><div class="st-sc" style=${`width:${W * k}px;height:${H * k}px`}><iframe ref=${fr} title=${WHO[role].what} style=${`width:${W}px;height:${H}px;transform:scale(${k})`}></iframe></div></div>
      <div class="st-cap col" style="align-items:center;gap:1px"><span class="small strong">${WHO[role].what}</span><span class="tiny muted">${WHO[role].name}</span></div></div>`;
  }

  function Story() {
    const s = EM.useStore();
    const real = TX.storyIndex(s);
    const [i, setI] = useState(real); const [nonce, setNonce] = useState(0); const [ok, setOk] = useState(false); const [tab, setTab] = useState(null);
    const stage = useRef(); const box = useBox(stage);
    const small = window.innerWidth <= 900;
    const step = TX.STORY[i], last = i === TX.STORY.length - 1;
    /* a tap on any phone finished the step: show it for a moment, then move on */
    useEffect(() => { if (real <= i) return; setOk(true); const t = setTimeout(() => { setOk(false); setI(real); setTab(null); }, 1500); return () => clearTimeout(t); }, [real]);
    const jump = (n) => { n = EM.clamp(n, 0, TX.STORY.length - 1); TX.setStory(n); setOk(false); setTab(null); setI(n); setNonce((x) => x + 1); };
    const doIt = () => EM.set((x) => { step.run(x); });
    useEffect(() => { const f = (e) => { if (e.target.closest && e.target.closest('input,textarea')) return; if (e.key === 'ArrowRight' && !last && !ok) doIt(); if (e.key === 'ArrowLeft' && i > 0) jump(i - 1); }; window.addEventListener('keydown', f); return () => window.removeEventListener('keydown', f); });
    const shown = tab || step.who;
    return html`<main class="st">
      <section class="st-l" style="gap:16px" aria-label="The story">
        <div class="row between gap-12"><a href="../index.html" class="row gap-8 small strong" style="color:var(--ink-soft)">${EM.icon('chevron-left', 18)}All demos</a><span class="small muted tnum">${i + 1} of ${TX.STORY.length}</span></div>
        <div class="st-steps" role="tablist" aria-label="Steps">${TX.STORY.map((x, n) => html`<button type="button" key=${x.id} role="tab" aria-selected=${n === i} aria-label=${'Step ' + (n + 1) + ', ' + x.title} title=${x.title} class=${n < i ? 'past' : n === i ? 'now' : ''} onClick=${() => jump(n)}><i></i></button>`)}</div>
        <div class="col gap-12 st-in" key=${step.id}>
          <span class="small muted st-hide tnum">${step.at}</span><h1>${step.title}</h1><p class="body muted st-text" style="margin:0">${step.text}</p>
          ${ok ? html`<div class="row gap-10" style="background:var(--ok-bg);color:var(--ok);border-radius:14px;padding:13px 16px;font-weight:600">${EM.icon('circle-check', 20)}Done. Look at the other phones.</div>`
            : step.todo ? html`<div class="row gap-12" style="background:#F6F6F4;border-radius:14px;padding:11px 12px 11px 16px"><span class="col gap-2 grow"><span class="tiny muted">${'On ' + { guest: 'the guest\u2019s phone', office: 'the office phone', driver: 'the chauffeur\u2019s phone' }[step.who]}</span><span class="small strong" style="font-size:15px;line-height:21px">${step.todo}</span></span>${small && html`<button type="button" class="btn btn-secondary btn-sm" onClick=${doIt}>Do it for me</button>`}</div>` : null}
          ${last && !ok && html`<div class="col gap-8"><a class="btn btn-primary btn-lg btn-block" href=${'../admin/index.html#/bookings/' + G}>Open it in the admin panel</a><a class="btn btn-secondary btn-block" href="../index.html#apps">Try the apps on your own</a><button type="button" class="btn btn-ghost btn-block" onClick=${() => jump(0)}>Play it again</button></div>`}
        </div>
        <span class="grow st-hide"></span>
        ${!last && !small && html`<div class="row gap-8"><button type="button" class="btn btn-secondary btn-icon" aria-label="Back one step" disabled=${!i} onClick=${() => jump(i - 1)}>${EM.icon('arrow-left', 18)}</button><button type="button" class="btn btn-secondary grow" disabled=${ok} onClick=${doIt}>Do this step for me</button></div>`}
      </section>
      <div class="st-tabs" role="tablist" aria-label="Phones">${ROLES.map((r) => html`<button type="button" key=${r} role="tab" aria-selected=${shown === r} class=${shown === r ? 'on' : ''} onClick=${() => setTab(r)}>${WHO[r].short}${step.who === r && !last ? html`<span class="live-dot red"></span>` : null}</button>`)}</div>
      <section class="st-r" ref=${stage} aria-label="Three phones">${box.w > 0 && ROLES.map((r, n) => html`<${Phone} key=${r} role=${r} target=${AT[step.id][n]} nonce=${nonce} on=${last || step.who === r} show=${shown === r} box=${box} small=${small} />`)}</section></main>`;
  }
  EM.screen('/', Story, { code: 'T01', title: 'The full story', flow: 'story' });

  /* start at step 1, unless this tab is already in the middle of the story */
  let started = false; try { started = sessionStorage.getItem('tour-story') === EM.TODAY; sessionStorage.setItem('tour-story', EM.TODAY); } catch (e) { /* ignore */ }
  EM.start({ id: 'tour-story', version: 1, name: 'EasyMove, the full story', layout: 'web', home: '/', dock: false, onInit: (s) => { if (!started) TX.replace(s, TX.storyState(0)); } });
})();
