/* Customer app: the family's own settings. Trips, chat and alerts come from the shared live store (shared/live.js). */
(function () {
  'use strict';
  const EM = window.EM;
  const TX = window.TX;
  EM.seed('user', () => TX.FAMILY.lead);
  EM.seed('party', () => TX.FAMILY.party);
  EM.seed('hotel', () => TX.FAMILY.hotel);
  EM.seed('draft', null);
  EM.seed('prefs', { lang: 'English', currency: 'SGD', chauffeurLang: 'Mandarin', translate: true });
  EM.seed('payments', [{ id: 'alipay', label: 'Alipay+' }, { id: 'wechat', label: 'WeChat Pay' }, { id: 'visa', label: 'Visa •• 8821' }]);
})();
