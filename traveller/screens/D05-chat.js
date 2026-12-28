/* D05 · Chat with your chauffeur: messages translated both ways, quick replies. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, useState, useRef, useEffect } = EM;
  const TX = window.TX;

  const QUICK = [
    ['我们出来了', 'We are coming out now'], ['还在等行李', 'Still waiting for our bags'], ['您在哪里？', 'Where are you exactly?'], ['谢谢！', 'Thank you'],
  ];
  const REPLIES = { 'We are coming out now': ['好的，我在4号门等您。', 'Great, I am at Door 4.'], 'Still waiting for our bags': ['不着急，我会一直等您。', 'No rush, I will wait for you.'], 'Where are you exactly?': ['4号门出口右边，举着红黑色的牌子。', 'To the right of the Door 4 exit, holding a red and black sign.'], 'Thank you': ['不客气！', 'You are welcome.'] };

  function Chat({ params }) {
    const s = EM.useStore();
    const b = s.bookings.find((x) => x.id === params.id) || s.bookings[0];
    const c = TX.chauffeur(b.chauffeur) || TX.CHAUFFEURS[0];
    const list = s.chat[b.id] || [];
    const [text, setText] = useState('');
    const [typing, setTyping] = useState(false);
    const tr = s.prefs.translate;
    const ref = useRef();
    useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [list.length, typing]);
    const send = async (zh, en) => {
      if (!zh && !en) return;
      TX.act.message(b.id, 'me', zh, en);
      setText('');
      if (EM.embed) return; /* on the journey page a person answers from the chauffeur's phone */
      setTyping(true);
      await EM.sleep(1400);
      const r = REPLIES[en] || ['收到，谢谢。', 'Got it, thank you.'];
      TX.act.message(b.id, 'driver', r[0], r[1]);
      setTyping(false);
    };
    return html`<${EM.Screen} title=${c.name} sub=${'Chauffeur · ' + b.id} back=${'/trips/' + b.id} bodyRef=${ref} bodyStyle="background:#F3F3F3"
      right=${html`<button type="button" class="icon-btn" aria-label="Call" onClick=${() => EM.toast('Calling ' + c.first + ' through the app', { tone: 'info' })}>${EM.icon('phone', 22)}</button>`}
      footer=${html`<div class="col gap-8">
        <div class="row gap-6 scroll-x" style="scrollbar-width:none">${QUICK.map(([zh, en]) => html`<button type="button" key=${en} class="chip" onClick=${() => send(zh, en)}>${zh}</button>`)}</div>
        <form class="row gap-8" onSubmit=${(e) => { e.preventDefault(); send(text.trim(), text.trim()); }}>
          <input class="input grow" value=${text} onInput=${(e) => setText(e.target.value)} placeholder="Write in any language" aria-label="Message" />
          <button type="submit" class="btn btn-primary btn-icon" aria-label="Send" disabled=${!text.trim()}>${EM.icon('send', 18)}</button>
        </form></div>`}>
      <div class="col gap-10">
        <div class="row between"><span class="tiny muted">Messages are translated automatically</span>${EM.h(EM.Switch, { on: tr, onChange: (v) => EM.set((st) => { st.prefs.translate = v; }), label: '' })}</div>
        ${!list.length && html`<div class="note neutral" style="background:#fff">${EM.icon('languages', 18)}<span>Write in Chinese or English. ${c.first} reads it in either.</span></div>`}
        ${list.map((m) => { const me = m.from === 'me'; return html`<div key=${m.id} class="col gap-4" style=${'max-width:82%;align-self:' + (me ? 'flex-end' : 'flex-start')}>
          <div style=${'padding:10px 12px;border-radius:16px;' + (me ? 'background:#212121;color:#fff;border-bottom-right-radius:6px' : 'background:#fff;border-bottom-left-radius:6px')}>
            <div style="font-size:14.5px;line-height:21px">${m.zh}</div>
            ${tr && m.en !== m.zh && html`<div class="tiny" style=${'margin-top:6px;padding-top:6px;border-top:1px solid ' + (me ? 'rgba(255,255,255,.18)' : 'var(--line-soft)') + ';color:' + (me ? 'rgba(255,255,255,.7)' : 'var(--ink-soft)')}>${m.en}</div>`}
          </div>
          <span class="micro muted" style=${me ? 'text-align:right' : ''}>${m.t}</span></div>`; })}
        ${typing && html`<span class="tiny muted">${c.first} is typing…</span>`}
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/trips/:id/chat', Chat, { code: 'D05', title: 'Chat with your chauffeur', flow: 'trip', surface: 'app', demo: '/trips/EM-570318/chat' });
})();
