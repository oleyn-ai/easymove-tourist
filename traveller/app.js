/* Customer app: tabs, demo controls and start-up. Loaded after all screen files. */
(function () {
  'use strict';
  const EM = window.EM;
  const TX = window.TX;
  const G = TX.GOLDEN;
  const NEXT = { confirmed: () => TX.act.offer(G, 'daniel'), offered: () => TX.act.accept(G), assigned: () => TX.act.setoff(G), on_way: () => { TX.act.arrive(G); EM.go('/trips/' + G + '/meet'); }, waiting: () => { TX.act.board(G, 'guest'); EM.go('/trips/' + G + '/live'); }, met: () => { TX.act.complete(G); EM.go('/trips/' + G + '/done'); } };

  EM.demoAction({ label: 'Next step of the airport pickup', sub: 'On the way, at Door 4, on board, arrived', icon: 'step-forward', run: () => { const b = EM.state().bookings.find((x) => x.id === G); if (b && NEXT[b.stage]) NEXT[b.stage](); else EM.toast('This pickup is finished', { tone: 'info', sub: 'Use Reset data to play it again' }); } });
  EM.demoAction({ label: 'Daniel asks for an extra stop', sub: 'You approve the price before anything is charged', icon: 'receipt', run: () => { const b = EM.state().bookings.find((x) => x.id === G); if (b && b.stage === 'waiting') TX.act.board(G, 'guest'); TX.act.askExtra(G, TX.EXTRAS[0]); EM.go('/trips/' + G + '/live'); } });
  EM.demoAction({ label: 'Daniel sends a message', sub: 'In Chinese, translated to English', icon: 'message-circle', run: () => { TX.act.message(G, 'driver', '我看到您了，穿蓝色外套的是您吗？', 'I think I see you. Is that you in the blue jacket?'); EM.go('/trips/' + G + '/chat'); } });

  EM.start({
    id: 'tour-guest', version: 2, role: 'guest', name: 'EasyMove Traveller', tagline: 'The customer app. The Chen family from Shanghai books, meets their chauffeur at Changi and plans days out.',
    layout: 'phone', home: '/home',
    tabs: [
      { id: 'home', label: 'Home', icon: 'house', href: '/home' },
      { id: 'trips', label: 'Trips', icon: 'calendar-check', href: '/trips', badge: (s) => s.bookings.filter((b) => TX.isMine(b) && b.stage !== 'done' && b.stage !== 'cancelled').length },
      { id: 'tours', label: 'Tours', icon: 'map', href: '/tours' },
      { id: 'account', label: 'Account', icon: 'circle-user', href: '/account' },
    ],
    flows: [
      { id: 'start', label: 'Get started' }, { id: 'book', label: 'Book a ride' }, { id: 'trip', label: 'Arrive and ride' },
      { id: 'tours', label: 'Day tours' }, { id: 'account', label: 'Trips, account and help' },
    ],
  });
})();
