/* One live business shared by every app: a booking made on the website appears in the admin panel, the job
   reaches the chauffeur's phone, and the guest sees every change. Kept in this browser (localStorage), synced
   between open tabs and the journey page by storage events. Loaded after tourism.js, before the app's data. */
(function () {
  'use strict';
  const EM = window.EM;
  const TX = window.TX;
  const fmt = EM.fmt;
  const LKEY = 'em-tour-live-v3';
  const KEYS = ['day', 'clock', 'bookings', 'chat', 'alerts', 'feed', 'inbox', 'rates'];
  const G = TX.GOLDEN;

  /* ---------------------------------------------------------------- prices the admin can change */
  TX.baseRates = () => ({
    v: Object.fromEntries(TX.VEHICLES.map((v) => [v.id, { airport: v.airport, trip: v.trip, hour: v.hour }])),
    t: Object.fromEntries(TX.TIERS.map((t) => [t.id, { airportAdd: t.airportAdd, tripAdd: t.tripAdd, hourAdd: t.hourAdd }])),
    a: Object.fromEntries(TX.ADDONS.map((a) => [a.id, a.price])),
    guide: TX.GUIDE_PER_HOUR,
  });
  const BASE = TX.baseRates();
  TX.applyRates = (r) => {
    if (!r) return;
    TX.VEHICLES.forEach((v) => Object.assign(v, r.v[v.id]));
    TX.TIERS.forEach((t) => Object.assign(t, r.t[t.id]));
    TX.ADDONS.forEach((a) => { if (r.a[a.id] != null) a.price = r.a[a.id]; });
    TX.GUIDE_PER_HOUR = r.guide;
  };

  /* ---------------------------------------------------------------- bookings */
  const finish = (b) => { if (!b.lines) { const q = TX.quoteOf(b); b.lines = q.lines; b.total = q.total; } b.log = b.log || []; return b; };
  TX.linesOf = (b) => (b.lines || TX.quoteOf(b).lines).concat(b.extra && b.extra.status === 'approved' ? [[b.extra.label, b.extra.amount]] : []);
  TX.totalOf = (b) => EM.sum(TX.linesOf(b), (l) => l[1]);
  /* chauffeur's share: 60% of the ride, plus all of the tip. Tickets and add-ons are passed through. */
  TX.payOf = (b) => EM.round2(EM.sum(TX.linesOf(b).filter((l) => !/ticket|eSIM|fast track|flowers|seat|Porter/i.test(l[0])), (l) => l[1]) * 0.6);
  TX.minsOf = (b) => (b.kind === 'tour' || b.kind === 'hourly' ? (b.hours || 4) * 60 : b.kind === 'transfer' ? 45 : 80);
  TX.guestName = (b) => (b.guest ? b.guest.name : 'Guest');
  TX.isMine = (b) => b.guestId === 'chen';

  const seedBooking = (n, kind, day, time, guest, country, lang, pax, route, tier, vehicle, chauffeur, stage, channel, paid, more) => {
    const b = Object.assign({ id: 'EM-' + n, auto: !!chauffeur, kind, date: TX.day(day), time, guest: { name: guest, country }, lang, adults: pax[0], children: pax[1], bags: pax[2] || 0,
      from: { name: route[0], sub: '' }, to: { name: route[1], sub: '' }, tier, vehicle, chauffeur, stage, channel, paid, addons: {}, bookedOn: TX.day(day - 2) }, more || {});
    b.title = b.title || { airport: 'Airport pickup', drop: 'Airport drop-off', transfer: 'Point to point', hourly: 'Chauffeur by the hour' }[kind] || (b.tourId && TX.tour(b.tourId).name);
    if (b.tourId) { const t = TX.tour(b.tourId); b.hours = t.hours; b.stops = t.stops.slice(); }
    b.log = [{ t: '09:00', title: 'Booked on ' + channel, sub: 'Paid with ' + paid, who: 'guest' }];
    return finish(b);
  };
  const others = () => [
    seedBooking(570291, 'airport', 0, '08:25', 'Rohan Mehta', 'India', 'Hindi', [2, 0, 3], ['Changi Airport T2', 'Orchard Lane Hotel'], 'signature', 'sedan', 'arjun', 'done', 'WhatsApp', 'Visa', { flight: { no: 'AI2380', from: 'Delhi (DEL)', sched: '08:25', est: '08:31', terminal: 'T2', status: 'landed' }, review: { stars: 5, tip: 0, text: 'Smooth from the gate to the hotel.' } }),
    seedBooking(570294, 'tour', 0, '09:00', 'Wijaya family', 'Indonesia', 'Bahasa Indonesia', [4, 2], ['Harbour View Suites', 'Harbour View Suites'], 'signature', 'van', 'weiling', 'done', 'Harbour View Suites', 'Hotel account', { tourId: 'heritage', guide: true, review: { stars: 5, tip: 20, text: 'Wei Ling knew every shophouse. The kids loved Haji Lane.' } }),
    seedBooking(570296, 'drop', 0, '10:00', 'Liu Yang', 'China', 'Mandarin', [2, 0, 3], ['Harbour View Suites', 'Changi Airport T3'], 'signature', 'mpv', 'daniel', 'done', 'WhatsApp', 'WeChat Pay', { flight: { no: 'CZ354', to: 'Guangzhou (CAN)', sched: '13:10', terminal: 'T3' }, review: { stars: 5, tip: 10, text: 'Very careful driver, and early.' } }),
    seedBooking(570299, 'drop', 0, '10:15', 'Olivia Brown', 'Australia', 'English', [2, 1, 4], ['Orchard Lane Hotel', 'Changi Airport T1'], 'classic', 'mpv', 'faizal', 'done', 'Website', 'Mastercard', { flight: { no: 'QF82', to: 'Sydney (SYD)', sched: '13:20', terminal: 'T1' }, addons: { booster: 1 }, review: { stars: 4, tip: 0, text: 'Good car, a little early for us.' } }),
    seedBooking(570303, 'hourly', 0, '11:00', 'Kenji Sato', 'Japan', 'Japanese', [3, 0], ['Sentosa Palm Resort', 'Sentosa Palm Resort'], 'prestige', 'mpv', 'kenji', 'in_progress', 'Sentosa Palm Resort', 'Hotel account', { hours: 5 }),
    seedBooking(570307, 'airport', 0, '13:05', 'Budi Santoso', 'Indonesia', 'Bahasa Indonesia', [2, 3, 5], ['Changi Airport T3', 'Marina Grove Hotel'], 'signature', 'van', 'siti', 'met', 'WhatsApp', 'QRIS', { flight: { no: 'GA824', from: 'Jakarta (CGK)', sched: '13:05', est: '13:52', terminal: 'T3', status: 'landed' }, addons: { booster: 2 } }),
    seedBooking(570321, 'airport', 0, '16:40', 'Zhang Min', 'China', 'Mandarin', [2, 0, 2], ['Changi Airport T3', 'Orchard Lane Hotel'], 'signature', 'sedan', null, 'confirmed', 'Klook', 'Klook', { flight: { no: 'MU567', from: 'Shanghai Pudong (PVG)', sched: '16:40', est: '16:25', terminal: 'T3', status: 'early' } }),
    seedBooking(570325, 'airport', 0, '17:50', 'Emma Walker', 'Australia', 'English', [2, 2, 4], ['Changi Airport T1', 'Harbour View Suites'], 'classic', 'mpv', 'faizal', 'assigned', 'Website', 'Visa', { flight: { no: 'QF81', from: 'Sydney (SYD)', sched: '17:50', est: '18:35', terminal: 'T1', status: 'delayed' } }),
    seedBooking(570327, 'transfer', 0, '18:30', 'Park Ji-woo', 'Korea', 'Korean', [2, 0], ['Marina Grove Hotel', 'Clarke Quay'], 'signature', 'sedan', 'marcus', 'assigned', 'Marina Grove Hotel', 'Hotel account', { note: 'Dinner reservation at 19:00.' }),
    seedBooking(570330, 'tour', 0, '18:30', 'Priya Nair', 'India', 'English', [2, 1], ['Orchard Lane Hotel', 'Orchard Lane Hotel'], 'signature', 'mpv', null, 'confirmed', 'Website', 'Visa', { tourId: 'night', guide: true, addons: { booster: 1 } }),
    seedBooking(570333, 'airport', 0, '21:20', 'Lau family', 'Hong Kong', 'Cantonese', [4, 0, 6], ['Changi Airport T1', 'Sentosa Palm Resort'], 'signature', 'van', 'weiling', 'assigned', 'WhatsApp', 'Alipay+', { flight: { no: 'CX735', from: 'Hong Kong (HKG)', sched: '21:20', est: '21:20', terminal: 'T1', status: 'on time' } }),
    seedBooking(570336, 'drop', 0, '22:00', 'James Carter', 'United Kingdom', 'English', [1, 0, 2], ['Marina Grove Hotel', 'Changi Airport T3'], 'prestige', 'sedan', 'arjun', 'assigned', 'Marina Grove Hotel', 'Hotel account', { flight: { no: 'SQ322', to: 'London (LHR)', sched: '23:45', terminal: 'T3' } }),
    seedBooking(570344, 'airport', 1, '09:40', 'Guangzhou trade group', 'China', 'Mandarin', [22, 0, 24], ['Changi Airport T3', 'Orchard Lane Hotel'], 'classic', 'coach', null, 'confirmed', 'Travel agent', 'Invoice', { flight: { no: 'CZ353', from: 'Guangzhou (CAN)', sched: '09:40', est: '09:40', terminal: 'T3', status: 'scheduled' } }),
    seedBooking(570347, 'tour', 1, '08:30', 'Nguyen family', 'Vietnam', 'English', [2, 2], ['Harbour View Suites', 'Harbour View Suites'], 'signature', 'mpv', 'faizal', 'assigned', 'Klook', 'Klook', { tourId: 'wildlife' }),
    seedBooking(570349, 'tour', 2, '09:00', 'Huang family', 'China', 'Mandarin', [3, 1], ['Orchard Lane Hotel', 'Orchard Lane Hotel'], 'signature', 'mpv', 'daniel', 'assigned', 'WhatsApp', 'WeChat Pay', { tourId: 'heritage', guide: true }),
    seedBooking(570350, 'airport', 3, '11:30', 'Sun Li', 'China', 'Mandarin', [2, 0, 2], ['Changi Airport T2', 'Marina Grove Hotel'], 'signature', 'mpv', 'daniel', 'assigned', 'App', 'Alipay+', { flight: { no: 'TR101', from: 'Guangzhou (CAN)', sched: '11:30', est: '11:30', terminal: 'T2', status: 'scheduled' } }),
    seedBooking(570351, 'hourly', 1, '14:00', 'Hannah Schmidt', 'Germany', 'English', [2, 0], ['Sentosa Palm Resort', 'Sentosa Palm Resort'], 'prestige', 'mpv', 'kenji', 'assigned', 'Sentosa Palm Resort', 'Hotel account', { hours: 4 }),
  ];
  const chen = { guestId: 'chen', guest: { name: 'Chen Wei', country: 'China' }, lang: 'Mandarin', adults: 2, children: 2, tier: 'signature', vehicle: 'mpv', addons: { childseat: 1, booster: 1 }, paid: 'Alipay+' };
  const goldenBase = () => Object.assign({}, chen, { id: G, kind: 'airport', title: 'Airport pickup', date: EM.TODAY, time: '14:05', bags: 4,
    flight: { no: 'SQ833', from: 'Shanghai Pudong (PVG)', sched: '14:05', est: '14:16', status: 'scheduled', terminal: 'T3', belt: '45' },
    from: { name: 'Changi Airport T3', sub: 'Arrival Hall, meet at Door 4' }, to: { name: 'Marina Grove Hotel', sub: 'Raffles Boulevard' },
    chauffeur: null, stage: 'confirmed', bookedOn: EM.TODAY, note: 'Two children and a folding stroller.' });
  const chenLater = () => [
    finish(Object.assign({}, chen, { id: 'EM-570342', kind: 'tour', title: 'Singapore highlights', tourId: 'highlights', date: TX.day(1), time: '09:00', hours: 8, bags: 0,
      from: { name: 'Marina Grove Hotel', sub: 'Hotel lobby' }, to: { name: 'Marina Grove Hotel', sub: 'Back by 17:00' }, stops: ['merlion', 'gardens', 'chinatown', 'sentosa'], guide: true,
      tickets: [{ stop: 'gardens', adults: 2, children: 2 }], chauffeur: 'daniel', stage: 'assigned', channel: 'App', bookedOn: TX.day(-1), log: [{ t: '21:40', title: 'Booked in the app', sub: 'Paid with Alipay+', who: 'guest' }, { t: '21:52', title: 'Daniel Tan accepted', sub: 'Licensed guide, speaks Mandarin', who: 'driver' }] })),
    finish(Object.assign({}, chen, { id: 'EM-570355', kind: 'drop', title: 'Airport drop-off', date: TX.day(4), time: '10:30', bags: 5, flight: { no: 'SQ830', to: 'Shanghai Pudong (PVG)', sched: '13:25', terminal: 'T3' },
      from: { name: 'Marina Grove Hotel', sub: 'Hotel lobby' }, to: { name: 'Changi Airport T3', sub: 'Departure Hall' }, chauffeur: null, stage: 'confirmed', channel: 'WhatsApp', bookedOn: TX.day(-2), log: [{ t: '20:11', title: 'Booked on WhatsApp', sub: 'Paid with Alipay+', who: 'guest' }] })),
  ];

  /* ---------------------------------------------------------------- the front desk inbox */
  const inbox = () => [
    { id: 'w1', name: 'Li Fang', country: 'China', lang: 'Chinese', phone: '+86 139 •• 2210', t: '14:29', unread: 2, mode: 'ai', status: 'Quoting', msgs: [
      { me: false, t: '14:27', zh: '你好，后天想包车去圣淘沙，6个人，可以吗？', en: 'Hello, we want a car to Sentosa the day after tomorrow, 6 people. Possible?' },
      { ai: true, t: '14:27', zh: '您好！可以的。6位建议丰田 Alphard，6小时包车含讲中文的司机：S$480，全包价。需要几点出发？', en: 'Hello. Yes. For 6 people we suggest a Toyota Alphard, 6 hours with a Mandarin-speaking chauffeur: S$480 all-in. What time would you like to leave?' },
      { me: false, t: '14:29', zh: '上午10点。可以用微信支付吗？', en: '10 in the morning. Can we pay with WeChat Pay?' }] },
    { id: 'w2', name: 'Dewi Lestari', country: 'Indonesia', lang: 'Bahasa', phone: '+62 812 •• 7741', t: '14:12', unread: 0, mode: 'ai', status: 'Booked', msgs: [
      { me: false, t: '14:03', zh: 'Halo, jemput dari Changi besok jam 4 sore, 2 orang ke Orchard. Berapa?', en: 'Hi, a pickup from Changi tomorrow at 4 pm, 2 people to Orchard. How much?' },
      { ai: true, t: '14:03', zh: 'Halo Kak Dewi! Mercedes E-Class: S$78, harga sudah termasuk tol dan parkir. Nomor penerbangannya apa?', en: 'Hello Dewi. Mercedes E-Class: S$78, tolls and parking included. What is your flight number?' },
      { me: false, t: '14:10', zh: 'GA830. Oke, saya bayar pakai QRIS.', en: 'GA830. OK, I will pay with QRIS.' },
      { ai: true, t: '14:12', zh: 'Pembayaran diterima. Kode booking EM-570358. Detail sopir dikirim malam ini.', en: 'Payment received. Your booking is EM-570358. Chauffeur details arrive tonight.' }] },
    { id: 'w3', name: 'Tom Harris', country: 'Australia', lang: 'English', phone: '+61 4 •• 318', t: '13:48', unread: 1, mode: 'human', status: 'Needs a person', msgs: [
      { me: false, t: '13:40', en: 'We left a blue backpack in the car this morning. Booking EM-570299.' },
      { ai: true, t: '13:40', en: 'Sorry to hear that, Tom. I have asked your chauffeur, Faizal, to check the car now. A colleague will reply here shortly.' },
      { me: false, t: '13:48', en: 'Thanks. Our flight is at 13:20 so it may need to be sent on.' }] },
    { id: 'w4', name: 'Aisha Rahman', country: 'Malaysia', lang: 'English', phone: '+60 12 •• 556', t: '12:20', unread: 0, mode: 'ai', status: 'Answered', msgs: [
      { me: false, t: '12:19', en: 'Can your car take us to Johor Bahru?' },
      { ai: true, t: '12:20', en: 'Our cars cannot carry guests across the border. We can drive you to Woodlands Checkpoint, where our licensed partner in Johor meets you. Would you like a price for both?' }] },
  ];

  /* ---------------------------------------------------------------- actions: one function per thing people do */
  const find = (s, id) => s.bookings.find((b) => b.id === id);
  /* the other trips of the day move with the clock, so the office always looks like that hour */
  const follow = (s, hm) => { const m = fmt.toMins(hm); s.bookings.forEach((b) => { if (!b.auto || b.date !== EM.TODAY) return; const t = fmt.toMins((b.kind === 'airport' && b.flight && b.flight.est) || b.time);
    b.stage = m < t - 45 ? 'assigned' : m < t ? 'on_way' : m < t + (b.kind === 'airport' ? 30 : 5) ? 'waiting' : m < t + TX.minsOf(b) ? (b.kind === 'tour' || b.kind === 'hourly' ? 'in_progress' : 'met') : 'done'; }); };
  const at = (s, hm) => { s.clock = { hm, n: ((s.clock && s.clock.n) || 0) + 1 }; TX.applyClock(s.clock); follow(s, hm); };
  const now = (s) => EM.nowHM();
  const log = (s, b, title, sub, who) => { const t = now(s); b.log.push({ t, title, sub, who }); s.feed.unshift({ id: EM.uid('f'), t, title, sub: sub || '', who, bid: b.id, guest: TX.guestName(b) }); s.feed = s.feed.slice(0, 40); };
  const alert = (s, to, icon, title, body, href) => { s.alerts.unshift({ id: EM.uid('n'), to, icon, title, body, href, date: EM.TODAY, time: now(s), unread: true }); s.alerts = s.alerts.slice(0, 60); };
  const golden = (b, hm) => b && b.id === G && hm;
  const A = (TX.A = {
    create(s, b, channel) {
      if (b.id === G && !s.story) at(s, '08:12');
      b.channel = channel; b.log = [];
      finish(b); s.bookings.push(b);
      log(s, b, 'Booked on ' + (channel === 'App' ? 'the app' : channel === 'Website' ? 'the website' : channel), 'Paid ' + fmt.money(b.total) + ' with ' + b.paid, 'guest');
      alert(s, 'office', 'calendar-plus', 'New booking: ' + TX.guestName(b), b.title + ', ' + fmt.money(b.total) + '. Needs a chauffeur.', '/bookings/' + b.id);
      if (b.guestId === 'chen') alert(s, 'guest', 'circle-check', b.title + ' is confirmed', fmt.dayShort(b.date) + ', ' + b.time + ' · ' + b.id, '/trips/' + b.id);
    },
    offer(s, id, cid) {
      const b = find(s, id); if (!b) return; if (golden(b, 1)) at(s, '08:14');
      const c = TX.chauffeur(cid); b.offerTo = cid; b.stage = 'offered';
      log(s, b, 'Job sent to ' + c.name, c.langs.slice(0, 2).join(', ') + ' · ' + c.car.model, 'office');
      if (cid === 'daniel') alert(s, 'driver', 'briefcase', 'New job: ' + b.title, TX.whenLabel(b) + ' · you earn ' + fmt.money(TX.payOf(b)), '/offer/' + b.id);
    },
    accept(s, id) {
      const b = find(s, id); if (!b) return; if (golden(b, 1)) at(s, '08:15');
      b.chauffeur = b.offerTo || b.chauffeur || 'daniel'; b.stage = 'assigned'; const c = TX.chauffeur(b.chauffeur);
      log(s, b, c.name + ' accepted the job', c.car.colour + ' ' + c.car.model + ' · ' + c.car.plate, 'driver');
      alert(s, 'office', 'user-round-check', c.first + ' accepted', b.title + ' for ' + TX.guestName(b), '/bookings/' + b.id);
      if (b.guestId === 'chen') alert(s, 'guest', 'user-round-check', 'Meet your chauffeur, ' + c.first, 'Speaks ' + b.lang + '. ' + c.car.colour + ' ' + c.car.model + ', ' + c.car.plate, '/trips/' + b.id);
    },
    decline(s, id, why) {
      const b = find(s, id); if (!b) return; const c = TX.chauffeur(b.offerTo || 'daniel');
      b.declined = (b.declined || []).concat([c.id]); b.offerTo = null; b.stage = 'confirmed';
      log(s, b, c.name + ' declined', why || 'Not available', 'driver');
      alert(s, 'office', 'user-round-x', c.first + ' declined ' + b.id, 'Pick another chauffeur', '/dispatch?b=' + b.id);
    },
    setoff(s, id) {
      const b = find(s, id); if (!b) return; if (golden(b, 1)) at(s, '13:25');
      b.stage = 'on_way'; const c = TX.chauffeur(b.chauffeur);
      log(s, b, c.first + ' is on the way', 'To ' + b.from.name, 'driver');
      if (b.guestId === 'chen') alert(s, 'guest', 'car-front', c.first + ' is on the way to ' + (b.flight && b.kind === 'airport' ? 'Changi' : 'you'), b.flight && b.kind === 'airport' ? b.flight.no + ' lands ' + b.flight.est + '. He will be there first.' : c.car.model + ' · ' + c.car.plate, '/trips/' + b.id);
    },
    arrive(s, id) {
      const b = find(s, id); if (!b) return; if (golden(b, 1)) at(s, '14:24');
      if (b.flight) b.flight.status = 'landed'; b.stage = 'waiting'; b.waitingSince = now(s); const c = TX.chauffeur(b.chauffeur);
      const place = b.kind === 'airport' ? 'Door 4' : b.from.name;
      log(s, b, c.first + ' is waiting at ' + place, b.kind === 'airport' ? 'Name sign up, free waiting for 60 min' : 'Free waiting for 15 min', 'driver');
      if (b.guestId === 'chen') alert(s, 'guest', 'id-card', c.first + ' is waiting at ' + place, 'Look for your name on the sign. Free waiting until ' + TX.freeUntil(b) + '.', '/trips/' + b.id + '/meet');
    },
    board(s, id, who) {
      const b = find(s, id); if (!b) return; if (golden(b, 1)) at(s, '14:41');
      b.stage = b.kind === 'tour' || b.kind === 'hourly' ? 'in_progress' : 'met'; b.boardedAt = now(s); const c = TX.chauffeur(b.chauffeur);
      log(s, b, 'Guests on board', 'Heading to ' + b.to.name, who || 'guest');
      alert(s, 'office', 'car-front', TX.guestName(b) + ' is on board', c.first + ' · to ' + b.to.name, '/bookings/' + b.id);
      if (who !== 'driver') alert(s, 'driver', 'users', 'Your guests found you', 'Start the drive to ' + b.to.name, '/trip/' + b.id);
    },
    askExtra(s, id, x) {
      const b = find(s, id); if (!b) return; if (golden(b, 1)) at(s, '14:52');
      b.extra = Object.assign({ status: 'pending' }, x); const c = TX.chauffeur(b.chauffeur);
      log(s, b, 'Extra requested: ' + x.label, fmt.money(x.amount) + ', waiting for the guest', 'driver');
      if (b.guestId === 'chen') alert(s, 'guest', 'receipt', c.first + ' asks: ' + x.label + '?', fmt.money(x.amount) + ' if you say yes. Nothing is charged without you.', '/trips/' + b.id + '/live');
    },
    answerExtra(s, id, yes) {
      const b = find(s, id); if (!b || !b.extra) return; if (golden(b, 1)) at(s, '14:53');
      b.extra.status = yes ? 'approved' : 'declined';
      log(s, b, yes ? 'Guest approved: ' + b.extra.label : 'Guest said no to the extra', yes ? fmt.money(b.extra.amount) + ' charged to ' + b.paid : 'Nothing charged', 'guest');
      alert(s, 'driver', yes ? 'circle-check' : 'circle-x', yes ? 'Approved: ' + b.extra.label : 'The guest said no', yes ? fmt.money(b.extra.amount) + ' added to the booking' : 'Carry on to ' + b.to.name, '/trip/' + b.id);
    },
    complete(s, id) {
      const b = find(s, id); if (!b) return; if (golden(b, 1)) at(s, '15:12');
      if (b.extra && b.extra.status === 'pending') b.extra.status = 'declined';
      b.stage = 'done'; b.doneAt = now(s); const c = TX.chauffeur(b.chauffeur);
      log(s, b, 'Trip completed', 'At ' + b.to.name, 'driver');
      alert(s, 'office', 'flag', b.id + ' completed', TX.guestName(b) + ' · ' + fmt.money(TX.totalOf(b)), '/bookings/' + b.id);
      if (b.guestId === 'chen') alert(s, 'guest', 'star', 'You have arrived', 'How was your ride with ' + c.first + '?', '/trips/' + b.id + '/done');
    },
    rate(s, id, r) {
      const b = find(s, id); if (!b) return; if (golden(b, 1)) at(s, '15:15');
      b.review = r; b.stage = 'done'; const c = TX.chauffeur(b.chauffeur) || TX.CHAUFFEURS[0];
      log(s, b, r.stars + ' stars from ' + TX.guestName(b), (r.tags || []).slice(0, 2).join(', ') + (r.tip ? ' · ' + fmt.money(r.tip) + ' tip' : ''), 'guest');
      alert(s, 'driver', 'star', r.stars + ' stars from ' + TX.guestName(b), r.tip ? fmt.money(r.tip) + ' tip, all yours' : 'Well done, ' + c.first, '/earnings');
      alert(s, 'office', 'star', r.stars + ' stars for ' + c.first, TX.guestName(b) + ' · ' + b.title, '/reviews');
    },
    cancel(s, id) {
      const b = find(s, id); if (!b) return; b.stage = 'cancelled';
      log(s, b, 'Booking cancelled', 'Refund ' + fmt.money(TX.totalOf(b)) + ' to ' + b.paid, 'guest');
      alert(s, 'office', 'circle-x', b.id + ' cancelled', TX.guestName(b), '/bookings/' + b.id);
    },
    message(s, id, from, zh, en) {
      (s.chat[id] = s.chat[id] || []).push({ id: EM.uid('c'), from, t: now(s), zh: zh || en, en: en || zh });
      const b = find(s, id);
      if (b && from === 'driver') alert(s, 'guest', 'message-circle', TX.chauffeur(b.chauffeur || 'daniel').name, en || zh, '/trips/' + id + '/chat');
      if (b && from === 'me') alert(s, 'driver', 'message-circle', TX.guestName(b), en || zh, '/chat/' + id);
    },
  });
  /* TX.act.accept(id) runs the action on the live state and syncs it to every open app */
  TX.act = Object.fromEntries(Object.keys(A).map((k) => [k, (...args) => EM.set((s) => { A[k](s, ...args); })]));
  TX.freeUntil = (b) => (b.kind === 'airport' && b.flight ? fmt.hm(fmt.toMins(b.flight.est || b.flight.sched) + 60) : fmt.hm(fmt.toMins(b.time) + 15));

  /* ---------------------------------------------------------------- who should drive: the dispatch suggestion */
  TX.busy = (s, cid, b) => {
    const a0 = fmt.toMins(b.time), a1 = a0 + TX.minsOf(b);
    return s.bookings.find((x) => x.id !== b.id && x.date === b.date && (x.chauffeur === cid || x.offerTo === cid) && x.stage !== 'done' && x.stage !== 'cancelled' && fmt.toMins(x.time) < a1 && fmt.toMins(x.time) + TX.minsOf(x) > a0);
  };
  TX.suggest = (s, b) => TX.CHAUFFEURS.map((c) => {
    const v = TX.vehicle(c.car.vehicle), pax = b.adults + b.children;
    const fits = v.pax >= pax && (b.kind !== 'airport' && b.kind !== 'drop' ? true : v.bags >= b.bags);
    const clash = TX.busy(s, c.id, b);
    const checks = [
      { ok: fits, label: fits ? 'Car fits ' + pax + (b.bags ? ' and ' + b.bags + ' bags' : '') : 'Car too small' },
      { ok: c.langs.includes(b.lang), label: c.langs.includes(b.lang) ? 'Speaks ' + b.lang : 'No ' + b.lang },
      !!b.guide && { ok: c.guide, label: c.guide ? 'Licensed guide' : 'Not a guide' },
      { ok: !clash, label: clash ? 'Busy, ' + clash.id : 'Free at ' + b.time },
      { ok: TX.docsOf(c.id).every((d) => d.days > 0), label: 'Licences valid' },
    ].filter(Boolean);
    const can = fits && !clash && (!b.guide || c.guide) && !(b.declined || []).includes(c.id);
    const score = (can ? 100 : 0) + (c.langs.includes(b.lang) ? 30 : 0) + (c.car.vehicle === b.vehicle ? 20 : 0) + (c.guide && b.guide ? 10 : 0) + c.rating;
    return { c, checks, can, score };
  }).sort((x, y) => y.score - x.score);

  /* ---------------------------------------------------------------- clock: moves with the story, not with the wall clock */
  EM.nowMins = () => clock.base + Math.min(6, (Date.now() - clock.t0) / 60000);
  const clock = { base: fmt.toMins('14:31'), t0: Date.now(), n: -1 };
  TX.applyClock = (c) => { if (c && c.n !== clock.n) { clock.base = fmt.toMins(c.hm); clock.t0 = Date.now(); clock.n = c.n; } };

  /* ---------------------------------------------------------------- the story, step by step (journey page and hub) */
  const RANK = { confirmed: 0, offered: 1, assigned: 2, on_way: 3, waiting: 4, met: 5, in_progress: 5, done: 6 };
  const rank = (s) => { const b = find(s, G); return b ? RANK[b.stage] : -1; };
  TX.STORY = [
    { id: 'book', who: 'guest', at: '08:12', title: 'A family in Shanghai books', text: 'Chen Wei books an airport pickup on your website before boarding. One price, paid with Alipay+.', todo: 'Check the ride and tap Pay', done: (s) => rank(s) >= 0, run: (s) => A.create(s, goldenBase(), 'Website'), guest: 'web:/book?demo=sq833' },
    { id: 'assign', who: 'office', at: '08:14', title: 'The booking lands in your office', text: 'No typing. The system has already picked Daniel: right car, speaks Mandarin, free at 14:05.', todo: 'Tap Send job to Daniel', done: (s) => rank(s) >= 1, run: (s) => A.offer(s, G, 'daniel') },
    { id: 'accept', who: 'driver', at: '08:15', title: 'Daniel gets the job on his phone', text: 'Flight, guests, child seats, language and his pay, all in one place. No briefing on WhatsApp.', todo: 'Tap Accept job', done: (s) => rank(s) >= 2, run: (s) => A.accept(s, G) },
    { id: 'setoff', who: 'driver', at: '13:25', title: 'Landing day: Daniel sets off', text: 'The app tracks SQ833. It is 11 minutes late, so his pickup moved by itself.', todo: 'Tap Leave for Changi', done: (s) => rank(s) >= 3, run: (s) => A.setoff(s, G) },
    { id: 'meet', who: 'driver', at: '14:24', title: 'At Changi, with their name', text: 'His phone becomes the name sign. The family gets his photo, plate and Door 4 on their phone.', todo: 'Tap I am at Door 4', done: (s) => rank(s) >= 4, run: (s) => A.arrive(s, G) },
    { id: 'board', who: 'guest', at: '14:41', title: 'The family finds Daniel', text: 'Steps to Door 4, the sign to look for, and a free waiting clock. No calls, no worry.', todo: 'Tap I am with Daniel', done: (s) => rank(s) >= 5, run: (s) => A.board(s, G) },
    { id: 'extra', who: 'driver', at: '14:52', title: 'They want a quick stop', text: 'The children are hungry. Daniel adds a 20 minute stop, with the price, instead of asking for cash.', todo: 'Tap Add an extra, then send it', done: (s) => rank(s) >= 6 || !!(find(s, G) && find(s, G).extra), run: (s) => A.askExtra(s, G, TX.EXTRAS[0]) },
    { id: 'approve', who: 'guest', at: '14:53', title: 'The guest decides', text: 'The price is on the screen before anything is charged. This is where cash arguments disappear.', todo: 'Tap Approve', done: (s) => { const b = find(s, G); return rank(s) >= 6 || !!(b && b.extra && b.extra.status !== 'pending'); }, run: (s) => A.answerExtra(s, G, true) },
    { id: 'arrive', who: 'driver', at: '15:12', title: 'Arrived at the hotel', text: 'One tap ends the trip. The receipt goes to the guest and Daniel sees what he earned.', todo: 'Tap Complete trip', done: (s) => rank(s) >= 6, run: (s) => A.complete(s, G) },
    { id: 'rate', who: 'guest', at: '15:15', title: 'Five stars, and a tip', text: 'The rating lands in your reviews. The app then suggests a tour for tomorrow: your next sale.', todo: 'Tap Send rating', done: (s) => !!(find(s, G) && find(s, G).review), run: (s) => A.rate(s, G, { stars: 5, tags: ['On time', 'Spoke our language', 'Great with kids'], tip: 10 }) },
    { id: 'end', who: 'office', at: '15:15', title: 'Everything is already recorded', text: 'Payment, chauffeur pay, times and review are in one booking. Nobody typed any of it twice.', todo: '', done: () => false, run: () => {} },
  ];
  TX.EXTRAS = [
    { id: 'stop', label: 'Supermarket stop, 20 min', amount: 15, icon: 'shopping-basket' },
    { id: 'wait', label: 'Extra waiting, 30 min', amount: 25, icon: 'hourglass' },
    { id: 'detour', label: 'Drop at a second hotel', amount: 20, icon: 'map-pin-plus' },
    { id: 'hour', label: 'Keep the car one more hour', amount: 80, icon: 'clock-3' },
  ];
  TX.storyIndex = (s) => { for (let i = 0; i < TX.STORY.length; i++) if (!TX.STORY[i].done(s)) return i; return TX.STORY.length - 1; };

  /* ---------------------------------------------------------------- a fresh business */
  const blank = () => ({ day: EM.TODAY, clock: { hm: '08:10', n: Date.now() % 1e6 }, bookings: others(), chat: {}, alerts: [], feed: [], inbox: inbox(), rates: EM.clone(BASE) });
  TX.storyState = (upTo) => { const s = blank(); TX.applyClock(s.clock); for (let i = 0; i < upTo; i++) TX.STORY[i].run(s); if (upTo === 0) at(s, '08:10'); return s; };
  const fresh = () => {
    const s = TX.storyState(5); /* Daniel is waiting at Door 4: every app has something happening */
    const b = find(s, G); b.channel = 'WhatsApp'; b.log[0].title = 'Booked on WhatsApp';
    s.bookings = s.bookings.concat(chenLater());
    s.chat[G] = [
      { id: 'c1', from: 'driver', t: '13:52', zh: '陈先生您好，我是Daniel，今天负责接您一家。航班显示14:16落地，我会准时在4号门等您。', en: 'Hello Mr Chen, I am Daniel and I will pick up your family today. Your flight shows landing at 14:16. I will be at Door 4 on time.' },
      { id: 'c2', from: 'me', t: '13:58', zh: '好的，谢谢！我们有一辆折叠婴儿车。', en: 'Great, thank you. We have a folding stroller.' },
      { id: 'c3', from: 'driver', t: '14:01', zh: '没问题，后备箱有足够空间。两个儿童座椅也已经装好了。', en: 'No problem, there is room in the boot. Both child seats are fitted.' },
      { id: 'c4', from: 'driver', t: '14:24', zh: '我已经在4号门了，举着写有您名字的牌子。', en: 'I am at Door 4 now, holding a sign with your name.' },
    ];
    at(s, '14:31');
    s.alerts.forEach((a, i) => { a.unread = i < 3; });
    return s;
  };

  /* ---------------------------------------------------------------- storage and sync */
  let last = '';
  const pick = (s) => { const o = {}; KEYS.forEach((k) => { o[k] = s[k]; }); return o; };
  const write = () => { const t = JSON.stringify(pick(EM.state())); if (t !== last) { last = t; try { localStorage.setItem(LKEY, t); } catch (e) { /* storage unavailable */ } } };
  const read = () => { try { const o = JSON.parse(localStorage.getItem(LKEY)); return o && o.day === EM.TODAY && KEYS.every((k) => k in o) ? o : null; } catch (e) { return null; } };
  const merge = (s, o) => { KEYS.forEach((k) => { s[k] = o[k]; }); TX.applyRates(s.rates); TX.applyClock(s.clock); };
  KEYS.forEach((k) => EM.seed(k, null));

  const set0 = EM.set, start0 = EM.start, reset0 = EM.resetDemo;
  EM.set = (fn) => { set0((s) => { if (typeof fn === 'function') fn(s); else if (fn) Object.assign(s, fn); TX.applyRates(s.rates); }); write(); };
  let role = null;
  EM.start = (cfg) => {
    role = cfg.role || null;
    const init = cfg.onInit;
    start0(Object.assign({}, cfg, { onInit: (s) => { merge(s, read() || fresh()); write(); if (init) init(s); } }));
  };
  TX.replace = (s, o) => { merge(s, o); last = JSON.stringify(pick(s)); try { localStorage.setItem(LKEY, last); } catch (e) { /* ignore */ } };
  TX.setStory = (i) => { const o = TX.storyState(i); EM.set((s) => { merge(s, o); }); };
  TX.freshStart = () => { const o = fresh(); EM.set((s) => { merge(s, o); }); };
  EM.resetDemo = (path) => {
    try { Object.keys(localStorage).filter((k) => k === LKEY || k.startsWith('em-mockup-tour-')).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
    reset0(path);
  };
  window.addEventListener('storage', (e) => {
    if (e.key !== LKEY) return;
    if (!e.newValue) { location.reload(); return; }
    let o; try { o = JSON.parse(e.newValue); } catch (x) { return; }
    const s = EM.state(); if (!s || !s.alerts) return;
    const known = new Set(s.alerts.map((a) => a.id));
    last = e.newValue;
    set0((st) => { merge(st, o); });
    const fresh1 = o.alerts.find((a) => a.to === role && a.unread && !known.has(a.id));
    if (fresh1 && role && known.size && location.hash.slice(1).split('?')[0] !== fresh1.href) EM.push({ title: fresh1.title, body: fresh1.body, href: fresh1.href, ms: EM.embed ? 3800 : 6000 });
    window.dispatchEvent(new CustomEvent('tx-live'));
  });
  TX.myAlerts = (s, to) => s.alerts.filter((a) => a.to === to);
})();
