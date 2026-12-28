/* F03 · Help: the AI front desk on WhatsApp answers in the traveller's language, staff take over when needed. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html, useState } = EM;

  const THREAD = [
    { me: true, zh: '你好，我们今天下午坐SQ833到樟宜机场，一家四口，需要接机到酒店。', en: 'Hello, we land at Changi this afternoon on SQ833, a family of four. We need a pickup to our hotel.' },
    { me: false, zh: '您好陈先生！SQ833预计14:05抵达3号航站楼。去滨海林荫酒店，丰田Alphard，含举牌接机和讲中文的司机，S$118，全包价。需要儿童座椅吗？', en: 'Hello Mr Chen. SQ833 is due at 14:05, Terminal 3. To Marina Grove Hotel in a Toyota Alphard, with a name sign and a Mandarin-speaking chauffeur: S$118 all-in. Do you need child seats?', bot: true },
    { me: true, zh: '需要，孩子8岁和4岁。', en: 'Yes, the children are 8 and 4.' },
    { me: false, zh: '已加上两个儿童座椅，免费。付款链接支持支付宝和微信支付：pay.easymove.example/EM-570318', en: 'Two child seats added, free of charge. Your payment link takes Alipay+ and WeChat Pay: pay.easymove.example/EM-570318', bot: true },
  ];

  function Help() {
    const [human, setHuman] = useState(false);
    return html`<${EM.Screen} title="Help" sub="Replies in under a minute" back="/home" bodyStyle="background:#ECE5DD"
      footer=${html`<div class="col gap-8"><a class="btn btn-ok btn-lg btn-block" href="#/help" onClick=${(e) => { e.preventDefault(); EM.toast('Opening WhatsApp (demo)', { tone: 'success', sub: 'EasyMove Singapore' }); }}>${EM.icon('message-circle', 18)}Continue on WhatsApp</a>
        <button type="button" class="btn btn-ghost btn-block" onClick=${() => { setHuman(true); EM.toast('Sarah from our team will join the chat', { tone: 'info', sub: 'Operations, 24/7' }); }}>Talk to a person</button></div>`}>
      <div class="col gap-10">
        <div class="note neutral" style="background:rgba(255,255,255,.7)">${EM.icon('bot', 18)}<span>This is how your booking was made: our assistant answers in your language on WhatsApp, quotes the exact price and sends a payment link. A person from our team checks every booking.</span></div>
        <span class="micro muted center-t">Today, 08:06</span>
        ${THREAD.map((m, i) => html`<div key=${i} class="col gap-4" style=${'max-width:84%;align-self:' + (m.me ? 'flex-end' : 'flex-start')}>
          <div style=${'padding:9px 11px;border-radius:12px;box-shadow:0 1px 1px rgba(0,0,0,.08);background:' + (m.me ? '#DCF8C6' : '#fff')}>
            ${m.bot && html`<div class="micro strong" style="color:var(--ok);margin-bottom:3px">EasyMove assistant</div>`}
            <div style="font-size:14px;line-height:20px">${m.zh}</div>
            <div class="tiny muted" style="margin-top:5px;padding-top:5px;border-top:1px solid rgba(0,0,0,.08)">${m.en}</div>
          </div></div>`)}
        ${human && html`<div class="col gap-4" style="max-width:84%"><div style="padding:9px 11px;border-radius:12px;background:#fff;box-shadow:0 1px 1px rgba(0,0,0,.08)"><div class="micro strong" style="color:var(--info);margin-bottom:3px">Sarah Lim · Operations</div><div style="font-size:14px;line-height:20px">Hi Mr Chen, Sarah here. How can I help with your stay?</div></div></div>`}
      </div>
    </${EM.Screen}>`;
  }
  EM.screen('/help', Help, { code: 'F03', title: 'Help on WhatsApp', flow: 'account', surface: 'app' });
})();
