/* EasyMove for tourist transport: catalogue and sample data shared by every app
   (traveller app, booking website, driver app, admin panel, admin app). Loaded after map.js. */
(function () {
  'use strict';
  const EM = window.EM;
  const { html } = EM;
  const fmt = EM.fmt;
  const TX = (window.TX = window.TX || {});

  /* the demo always happens today, so the dates never go stale */
  (() => { const d = new Date(); EM.TODAY = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
  TX.day = (n) => EM.addDays(EM.TODAY, n);

  /* ---------- places used by tourists (added to the kit's map) ---------- */
  Object.assign(EM.geo.places, {
    'Changi Airport T3': [1.3557, 103.9866],
    'Marina Grove Hotel': [1.2912, 103.859],
    'Orchard Lane Hotel': [1.3042, 103.8325], 'Harbour View Suites': [1.2668, 103.8215], 'Sentosa Palm Resort': [1.2532, 103.8238], 'Changi Airport T1': [1.3615, 103.9902], 'Changi Airport T2': [1.3553, 103.9889],
    'Merlion Park': [1.2868, 103.8545],
    'Gardens by the Bay': [1.2816, 103.8636],
    'Sentosa': [1.2494, 103.8303],
    'Kampong Glam': [1.3022, 103.859],
    'Little India': [1.3066, 103.8518],
    'Clarke Quay': [1.2906, 103.8465],
    'Jewel Changi': [1.3602, 103.9898],
    'Singapore Zoo': [1.4043, 103.793],
    'Botanic Gardens': [1.3138, 103.8159],
    'Woodlands Checkpoint': [1.4456, 103.769],
  });

  /* ---------- road paths: airport trips follow the East Coast Parkway, Sentosa trips the coast road ---------- */
  const ECP = [[1.355, 103.99], [1.34, 103.985], [1.32, 103.96], [1.308, 103.93], [1.3, 103.905], [1.295, 103.88], [1.29, 103.862]];
  const COAST = [[1.278, 103.862], [1.272, 103.85], [1.27, 103.838], [1.2653, 103.822]];
  TX.path = (names) => {
    const pts = names.map(EM.geo.pt);
    let out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const air = (p) => p[1] > 103.975, mid = (p) => p[1] < 103.89, sen = (p) => p[0] < 1.256;
      if (air(a) && mid(b)) out = out.concat(ECP, sen(b) ? COAST : [], [b]);
      else if (mid(a) && air(b)) out = out.concat(sen(a) ? COAST.slice().reverse() : [], ECP.slice().reverse(), [b]);
      else if (sen(b) && !sen(a)) out = out.concat(COAST, [b]);
      else if (sen(a) && !sen(b)) out = out.concat(COAST.slice().reverse(), [b]);
      else out = out.concat(EM.geo.route([a, b]).slice(1));
    }
    return out;
  };

  /* ---------- experience tiers ---------- */
  TX.TIERS = [
    { id: 'classic', name: 'Classic', line: 'A spotless car and a licensed chauffeur', airportAdd: 0, tripAdd: 0, hourAdd: 0,
      perks: ['Fixed all-in price, nothing to pay on the day', 'Licensed private-hire chauffeur', '60 min free waiting after landing', 'Bottled water'] },
    { id: 'signature', name: 'Signature', line: 'Met by name, driven in your language', airportAdd: 30, tripAdd: 20, hourAdd: 10, popular: true,
      perks: ['Meet and greet with your name sign', 'A chauffeur who speaks your language', 'Wi-Fi, water and phone chargers', 'Child seats included, fitted before pickup', '60 min free waiting after landing'] },
    { id: 'prestige', name: 'Prestige', line: 'Fast track at Changi and a host for your stay', airportAdd: 240, tripAdd: 60, hourAdd: 40,
      perks: ['Fast track through immigration', 'A porter for your bags', 'Lexus LM or Mercedes V-Class VIP', 'Cold towels and a welcome amenity', 'A host on WhatsApp for your whole stay'] },
  ];
  TX.tier = (id) => TX.TIERS.find((t) => t.id === id) || TX.TIERS[1];

  /* ---------- vehicles (prices: Classic tier, SGD) ---------- */
  TX.VEHICLES = [
    { id: 'sedan', name: 'Executive sedan', model: 'Mercedes-Benz E-Class or similar', prestige: 'Mercedes-Benz S-Class', pax: 3, bags: 2, airport: 78, trip: 62, hour: 60 },
    { id: 'mpv', name: 'Luxury MPV', model: 'Toyota Alphard or similar', prestige: 'Lexus LM', pax: 6, bags: 4, airport: 88, trip: 72, hour: 70 },
    { id: 'van', name: 'Executive van', model: 'Mercedes-Benz V-Class or similar', prestige: 'Mercedes-Benz V-Class VIP', pax: 7, bags: 6, airport: 118, trip: 96, hour: 85 },
    { id: 'minibus', name: 'Minibus', model: 'Toyota Hiace Commuter or similar', pax: 13, bags: 10, airport: 165, trip: 140, hour: 110 },
    { id: 'coach', name: 'Coach', model: '40-seat coach', pax: 40, bags: 30, airport: 360, trip: 320, hour: 180 },
  ];
  TX.CAR_PHOTOS = { sedan: 'car-sedan.jpg', mpv: 'car-mpv.jpg', van: 'car-van.jpg' };
  TX.carPhoto = (id) => TX.CAR_PHOTOS[id] || null;
  TX.vehicle = (id) => TX.VEHICLES.find((v) => v.id === id) || TX.VEHICLES[1];
  TX.vehicleFor = (pax, bags) => TX.VEHICLES.find((v) => v.pax >= pax && v.bags >= bags) || TX.VEHICLES[TX.VEHICLES.length - 1];
  TX.prestigeOk = (vid) => !!TX.vehicle(vid).prestige;

  /* ---------- add-ons ---------- */
  TX.ADDONS = [
    { id: 'childseat', name: 'Child seat', sub: 'Ages 0 to 3, fitted before pickup', price: 15, unit: 'seat', icon: 'baby', max: 3, count: true },
    { id: 'booster', name: 'Booster seat', sub: 'Ages 4 to 7, fitted before pickup', price: 10, unit: 'seat', icon: 'baby', max: 3, count: true },
    { id: 'porter', name: 'Porter', sub: 'Takes your bags from the belt to the car', price: 40, icon: 'luggage', prestige: true, airport: true },
    { id: 'fasttrack', name: 'Changi fast track', sub: 'Skip the immigration queue, up to 4 people', price: 190, icon: 'zap', prestige: true, airport: true },
    { id: 'esim', name: 'Singapore eSIM, 10 GB', sub: 'Sent by email, ready when you land', price: 18, unit: 'traveller', icon: 'smartphone', count: true, max: 6 },
    { id: 'flowers', name: 'Welcome flowers', sub: 'A fresh bouquet waiting in the car', price: 65, icon: 'flower-2' },
  ];
  /* child seats come with Signature and Prestige; the porter and fast track come with Prestige */
  TX.addonFree = (a, tier) => (a.prestige && tier === 'prestige') || ((a.id === 'childseat' || a.id === 'booster') && tier !== 'classic');
  TX.addon = (id) => TX.ADDONS.find((a) => a.id === id);

  /* ---------- the stop library and day tours ---------- */
  TX.STOPS = [
    { id: 'merlion', photo: 'merlion-day.jpg', name: 'Merlion Park', place: 'Merlion Park', mins: 30, icon: 'landmark', desc: 'Photos with the Merlion and the Marina Bay skyline' },
    { id: 'gardens', photo: 'gardens.jpg', name: 'Gardens by the Bay', place: 'Gardens by the Bay', mins: 120, icon: 'tree-palm', desc: 'Cloud Forest, Flower Dome and the Supertrees', ticket: { adult: 53, child: 40, name: 'Cloud Forest and Flower Dome' } },
    { id: 'chinatown', photo: 'chinatown.jpg', name: 'Chinatown and lunch', place: 'Chinatown', mins: 75, icon: 'utensils', desc: 'Buddha Tooth Relic Temple, then lunch at Maxwell Food Centre' },
    { id: 'sentosa', photo: 'sentosa.jpg', name: 'Sentosa', place: 'Sentosa', mins: 120, icon: 'sun', desc: 'Beaches, the cable car and Resorts World' },
    { id: 'kampong', photo: 'kampong-glam.jpg', name: 'Kampong Glam', place: 'Kampong Glam', mins: 45, icon: 'landmark', desc: 'Sultan Mosque and the shops of Haji Lane' },
    { id: 'littleindia', photo: 'little-india.jpg', name: 'Little India', place: 'Little India', mins: 45, icon: 'flower-2', desc: 'Temples, spice shops and Tekka Centre' },
    { id: 'clarkequay', photo: 'clarke-quay.jpg', name: 'Clarke Quay', place: 'Clarke Quay', mins: 45, icon: 'ship', desc: 'A walk along the Singapore River' },
    { id: 'spectra', photo: 'marina-bay-night.jpg', name: 'Spectra light show', place: 'Marina Bay', mins: 30, icon: 'sparkle', desc: 'Light and water show at the Marina Bay Sands promenade', evening: true },
    { id: 'rhapsody', photo: 'gardens-night.jpg', name: 'Garden Rhapsody', place: 'Gardens by the Bay', mins: 30, icon: 'moon-star', desc: 'The Supertrees light show', evening: true },
    { id: 'botanic', photo: 'botanic.jpg', name: 'Botanic Gardens', place: 'Botanic Gardens', mins: 60, icon: 'trees', desc: 'Singapore\u2019s UNESCO garden and the Orchid Garden' },
    { id: 'jewel', photo: 'jewel.jpg', name: 'Jewel Changi', place: 'Jewel Changi', mins: 60, icon: 'droplets', desc: 'The Rain Vortex, the tallest indoor waterfall' },
    { id: 'zoo', photo: 'zoo.jpg', name: 'Singapore Zoo', place: 'Singapore Zoo', mins: 180, icon: 'paw-print', desc: 'Open-concept zoo in the Mandai rainforest', ticket: { adult: 49, child: 34, name: 'Zoo admission' } },
  ];
  TX.stop = (id) => TX.STOPS.find((x) => x.id === id);
  TX.TOURS = [
    { id: 'highlights', name: 'Singapore highlights', hours: 8, stops: ['merlion', 'gardens', 'chinatown', 'sentosa'], photo: 'merlion-day.jpg', tag: 'Most booked', blurb: 'The skyline, the Gardens, lunch in Chinatown and an afternoon on Sentosa, in one easy day.' },
    { id: 'heritage', photo: 'chinatown.jpg', name: 'Heritage and food trail', hours: 5, stops: ['chinatown', 'kampong', 'littleindia'], blurb: 'Three neighbourhoods, three cultures, and the hawker food that ties them together.' },
    { id: 'night', name: 'Singapore by night', hours: 4, stops: ['clarkequay', 'spectra', 'rhapsody'], photo: 'merlion-night.jpg', blurb: 'The river at dusk, then the two light shows that end the day on the bay.' },
    { id: 'family', photo: 'sentosa.jpg', name: 'Family day on Sentosa', hours: 6, stops: ['sentosa'], blurb: 'Door to door to the island, with your chauffeur waiting while you play.' },
    { id: 'wildlife', photo: 'zoo.jpg', name: 'Wildlife morning at Mandai', hours: 5, stops: ['zoo'], blurb: 'An early start at the zoo, before the heat and the crowds.' },
    { id: 'gardens', photo: 'jewel.jpg', name: 'Gardens and Jewel', hours: 4, stops: ['botanic', 'jewel'], blurb: 'Orchids in the Botanic Gardens and the Rain Vortex on your way east.' },
  ];
  TX.tour = (id) => TX.TOURS.find((t) => t.id === id);

  /* ---------- prices ---------- */
  TX.GUIDE_PER_HOUR = 20; /* chauffeur who also holds an STB tourist guide licence */
  TX.airportFare = (vid, tid) => TX.vehicle(vid).airport + TX.tier(tid).airportAdd;
  TX.hourRate = (vid, tid) => TX.vehicle(vid).hour + TX.tier(tid).hourAdd;
  TX.paidHours = (hours) => (hours >= 8 ? hours - 1 : hours); /* full day: 8 hours for the price of 7 */
  /* the price a family of four really pays: luxury MPV, Signature, guide included */
  TX.tourFamily = (tour) => TX.quote({ kind: 'tour', vehicle: 'mpv', tier: 'signature', hours: tour.hours, guide: true, addons: {} }).total;
  TX.tourFrom = (tour) => TX.paidHours(tour.hours) * TX.hourRate('sedan', 'classic');
  /* d: { kind: 'airport'|'drop'|'hourly'|'tour', vehicle, tier, hours, addons: {id: count}, guide, tickets: [{stop, adults, children}], promo } */
  TX.quote = (d) => {
    const lines = [];
    const v = TX.vehicle(d.vehicle), t = TX.tier(d.tier);
    if (d.kind === 'airport' || d.kind === 'drop') {
      lines.push([(d.kind === 'airport' ? 'Airport pickup' : 'Airport drop-off') + ' · ' + v.name, v.airport]);
      if (t.airportAdd) lines.push([t.name + ' experience', t.airportAdd]);
    } else if (d.kind === 'transfer') {
      lines.push(['Point to point · ' + v.name, v.trip]);
      if (t.tripAdd) lines.push([t.name + ' experience', t.tripAdd]);
    } else {
      const hrs = d.hours || 4, paid = TX.paidHours(hrs);
      lines.push([v.name + ' · ' + hrs + ' hours' + (paid < hrs ? ' (pay for ' + paid + ')' : ''), paid * v.hour]);
      if (t.hourAdd) lines.push([t.name + ' experience', paid * t.hourAdd]);
      if (d.guide) lines.push(['Licensed guide-chauffeur · ' + hrs + ' h', hrs * TX.GUIDE_PER_HOUR]);
    }
    Object.entries(d.addons || {}).forEach(([id, n]) => {
      const a = TX.addon(id); if (!a || !n) return;
      const free = TX.addonFree(a, d.tier);
      if (free) { lines.push([a.name + (a.count && n > 1 ? ' × ' + n : ''), 0, 'Included']); return; }
      lines.push([a.name + (a.count && n > 1 ? ' × ' + n : ''), a.price * (a.count ? n : 1)]);
    });
    (d.tickets || []).forEach((tk) => {
      const s = TX.stop(tk.stop); if (!s || !s.ticket) return;
      const amt = s.ticket.adult * (tk.adults || 0) + s.ticket.child * (tk.children || 0);
      if (amt) lines.push([s.ticket.name + ' tickets', amt]);
    });
    if (d.promo) lines.push([d.promo.label, -d.promo.amount]);
    const total = EM.round2(EM.sum(lines, (l) => l[1]));
    return { lines, total };
  };

  /* ---------- people ---------- */
  TX.CHAUFFEURS = [
    { id: 'daniel', name: 'Daniel Tan', first: 'Daniel', langs: ['English', 'Mandarin', 'Hokkien'], rating: 4.9, reviews: 386, trips: 1240, since: 2019, guide: true,
      car: { model: 'Toyota Alphard', colour: 'Black', plate: 'SNB 6218 K', vehicle: 'mpv' }, phone: '+65 9••• ••••',
      quote: 'I grew up in Tiong Bahru. Ask me where the locals eat.' },
    { id: 'siti', name: 'Siti Rahman', first: 'Siti', langs: ['English', 'Malay', 'Bahasa Indonesia'], rating: 4.9, reviews: 212, trips: 690, since: 2021, guide: false,
      car: { model: 'Mercedes-Benz V-Class', colour: 'Black', plate: 'SNF 4402 C', vehicle: 'van' }, phone: '+65 9••• ••••' },
    { id: 'arjun', name: 'Arjun Pillai', first: 'Arjun', langs: ['English', 'Tamil', 'Hindi'], rating: 4.8, reviews: 154, trips: 510, since: 2022, guide: true,
      car: { model: 'Mercedes-Benz E-Class', colour: 'Obsidian black', plate: 'SNG 7781 E', vehicle: 'sedan' }, phone: '+65 9••• ••••' },
    { id: 'kenji', name: 'Ken Lim', first: 'Ken', langs: ['English', 'Mandarin', 'Japanese'], rating: 4.8, reviews: 98, trips: 302, since: 2023, guide: false,
      car: { model: 'Lexus LM', colour: 'Sonic titanium', plate: 'SNM 1088 A', vehicle: 'mpv' }, phone: '+65 9••• ••••' },
  ];
  TX.CHAUFFEURS.push(
    { id: 'faizal', name: 'Faizal Osman', first: 'Faizal', langs: ['English', 'Malay'], rating: 4.8, reviews: 131, trips: 420, since: 2022, guide: false,
      car: { model: 'Toyota Alphard', colour: 'White', plate: 'SNJ 3390 T', vehicle: 'mpv' }, phone: '+65 9••• ••••' },
    { id: 'weiling', name: 'Tan Wei Ling', first: 'Wei Ling', langs: ['English', 'Mandarin', 'Cantonese'], rating: 4.9, reviews: 176, trips: 560, since: 2021, guide: true,
      car: { model: 'Mercedes-Benz V-Class', colour: 'Black', plate: 'SNH 9025 M', vehicle: 'van' }, phone: '+65 9••• ••••' },
    { id: 'marcus', name: 'Marcus Lee', first: 'Marcus', langs: ['English', 'Mandarin'], rating: 4.7, reviews: 88, trips: 265, since: 2024, guide: false,
      car: { model: 'Mercedes-Benz E-Class', colour: 'Black', plate: 'SNK 5570 B', vehicle: 'sedan' }, phone: '+65 9••• ••••' });
  /* days until each document expires */
  TX.DOCS = { daniel: [430, 235, 160], siti: [690, null, 95], arjun: [310, 150, 210], kenji: [540, null, 300], faizal: [18, null, 120], weiling: [260, 400, 75], marcus: [610, null, 330] };
  TX.docsOf = (id) => { const d = TX.DOCS[id] || [400, null, 200]; return [['Private hire licence (PDVL)', d[0]], d[1] != null && ['Tourist guide licence (STB)', d[1]], ['Vehicle insurance', d[2]]].filter(Boolean).map(([name, n]) => ({ name, days: n, date: EM.addDays(EM.TODAY, n) })); };
  TX.chauffeur = (id) => TX.CHAUFFEURS.find((c) => c.id === id);

  TX.FAMILY = {
    lead: { name: 'Chen Wei', first: 'Wei', phone: '+86 138 •••• 4409', email: 'chenwei.travel@example.com', city: 'Shanghai', lang: 'Mandarin' },
    party: [
      { name: 'Chen Wei', kind: 'Adult' }, { name: 'Li Na', kind: 'Adult' },
      { name: 'Chen Yuxuan', kind: 'Child, 8' }, { name: 'Chen Mia', kind: 'Child, 4' },
    ],
    hotel: { name: 'Marina Grove Hotel', address: 'Raffles Boulevard, Marina Bay', partner: true },
  };

  TX.GOLDEN = 'EM-570318';
  TX.quoteOf = (b) => TX.quote({ kind: b.kind, vehicle: b.vehicle, tier: b.tier, hours: b.hours, addons: b.addons, guide: b.guide, tickets: b.tickets });

  /* stages of a booking, from the traveller's point of view */
  TX.STAGES = {
    confirmed: { label: 'Confirmed', tone: 'info' },
    offered: { label: 'Confirmed', tone: 'info' },
    assigned: { label: 'Chauffeur assigned', tone: 'info' },
    on_way: { label: 'Chauffeur on the way', tone: 'info', live: true },
    waiting: { label: 'Chauffeur waiting', tone: 'ok', live: true },
    met: { label: 'On board', tone: 'ok', live: true },
    in_progress: { label: 'In progress', tone: 'ok', live: true },
    done: { label: 'Completed', tone: 'neutral' },
    cancelled: { label: 'Cancelled', tone: 'danger' },
  };
  TX.stage = (b) => TX.STAGES[b.stage] || TX.STAGES.confirmed;
  TX.isLive = (b) => ['on_way', 'waiting', 'met', 'in_progress'].includes(b.stage);
  TX.paxLabel = (b) => fmt.plural(b.adults, 'adult') + (b.children ? ', ' + fmt.plural(b.children, 'child').replace('childs', 'children') : '');
  TX.whenLabel = (b) => (b.date === EM.TODAY ? 'Today' : b.date === EM.addDays(EM.TODAY, 1) ? 'Tomorrow' : fmt.dayShort(b.date)) + ', ' + b.time;
  TX.kindIcon = (k) => ({ airport: 'plane-landing', drop: 'plane-takeoff', hourly: 'clock-3', tour: 'map', transfer: 'route' }[k] || 'car-front');

  /* ---------- vehicle drawings (side view, black luxury finish) ---------- */
  const BODY = {
    sedan: 'M10,44 C10,38 13,35 20,34 L44,30 C53,22 61,17 73,16 L100,16 C111,16 119,22 127,30 L143,33 C149,34 152,38 152,43 L152,47 C152,49 150,50 148,50 L137,50 A12,12 0 0 0 113,50 L51,50 A12,12 0 0 0 27,50 L14,50 C11,50 10,48 10,46 Z',
    mpv: 'M8,45 L8,31 C8,26 10,23 15,21 L33,12 C37,10 42,9 47,9 L139,9 C146,9 150,12 151,18 L153,40 L153,47 C153,49 151,50 149,50 L138,50 A12,12 0 0 0 114,50 L49,50 A12,12 0 0 0 25,50 L12,50 C9,50 8,48 8,45 Z',
    van: 'M6,45 L6,33 C6,28 9,25 14,24 L28,21 L42,11 C45,9 49,8 54,8 L142,8 C149,8 152,11 153,17 L154,40 L154,47 C154,49 152,50 150,50 L139,50 A12,12 0 0 0 115,50 L47,50 A12,12 0 0 0 23,50 L10,50 C7,50 6,48 6,45 Z',
    minibus: 'M5,45 L5,30 C5,25 7,21 11,18 L19,10 C22,7 26,6 31,6 L146,6 C152,6 155,9 155,15 L155,47 C155,49 153,50 151,50 L140,50 A12,12 0 0 0 116,50 L44,50 A12,12 0 0 0 20,50 L9,50 C6,50 5,48 5,45 Z',
    coach: 'M4,46 L4,12 C4,7 7,4 12,4 L150,4 C154,4 156,6 156,10 L156,47 C156,49 154,50 152,50 L141,50 A11,11 0 0 0 119,50 L41,50 A11,11 0 0 0 19,50 L8,50 C5,50 4,48 4,46 Z',
  };
  const GLASS = {
    sedan: ['M54,30 C59,24 65,20 74,20 L85,20 L85,30 Z', 'M89,20 L100,20 C108,20 114,24 120,30 L89,30 Z'],
    mpv: ['M22,27 C26,20 31,15 39,13 L58,12 L58,27 Z', 'M62,12 L95,12 L95,27 L62,27 Z', 'M99,12 L131,12 L131,27 L99,27 Z', 'M135,12 L143,12 C146,12 147.5,14 147.8,17 L148.5,27 L135,27 Z'],
    van: ['M30,24 L45,13 C47,12 49,11.5 52,11.5 L62,11.5 L62,25 Z', 'M66,11.5 L98,11.5 L98,25 L66,25 Z', 'M102,11.5 L134,11.5 L134,25 L102,25 Z', 'M138,11.5 L146,11.5 C148,11.5 149.5,13 149.7,15.5 L150.3,25 L138,25 Z'],
    minibus: ['M10,24 L13,15 C15,11 19,9.5 24,9.5 L38,9.5 L38,24 Z', 'M42,9.5 L70,9.5 L70,24 L42,24 Z', 'M74,9.5 L102,9.5 L102,24 L74,24 Z', 'M106,9.5 L134,9.5 L134,24 L106,24 Z', 'M138,9.5 L151,9.5 L151,24 L138,24 Z'],
    coach: ['M8,8 L22,8 L22,26 L8,26 Z', 'M26,8 L50,8 L50,26 L26,26 Z', 'M54,8 L78,8 L78,26 L54,26 Z', 'M82,8 L106,8 L106,26 L82,26 Z', 'M110,8 L134,8 L134,26 L110,26 Z', 'M138,8 L152,8 L152,26 L138,26 Z'],
  };
  const WHEELS = { sedan: [39, 125], mpv: [37, 126], van: [35, 127], minibus: [32, 128], coach: [30, 130] };
  TX.VehicleArt = ({ kind = 'mpv', w = 120, light }) => {
    const id = 'g' + kind + (light ? 'l' : '');
    const body = light ? '#F5F5F5' : '#1F1F1F';
    const wr = kind === 'coach' ? 11 : 12;
    return html`<svg viewBox="0 0 160 64" width=${w} height=${(w * 64) / 160} role="img" aria-label=${TX.vehicle(kind).name} style="display:block;flex:none">
      <defs><linearGradient id=${id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5E6B75"/><stop offset="1" stop-color="#27303A"/></linearGradient></defs>
      <ellipse cx="80" cy="57" rx="70" ry="3.2" fill="#000" opacity=".12"/>
      <path d=${BODY[kind]} fill=${body}/>
      ${GLASS[kind].map((d, i) => html`<path key=${i} d=${d} fill=${'url(#' + id + ')'}/>`)}
      <path d=${BODY[kind]} fill="none" stroke="#fff" stroke-opacity=".10" stroke-width="1"/>
      ${WHEELS[kind].map((x, i) => html`<g key=${i}><circle cx=${x} cy="50" r=${wr - 1} fill="#141414"/><circle cx=${x} cy="50" r=${wr - 5} fill="#9AA0A6"/><circle cx=${x} cy="50" r=${wr - 8} fill="#2A2A2A"/></g>`)}
    </svg>`;
  };

  /* ---------- small shared visuals ---------- */
  TX.Photo = ({ src, h = 160, radius = 14, children, style = '' }) => html`<div style=${`position:relative;height:${h}px;border-radius:${radius}px;overflow:hidden;background:#2B2B2B url(${EM.asset('photos/' + src)}) center/cover no-repeat;${style}`}>${children}</div>`;
  TX.RouteMap = ({ places, height = 140, live, progress, pad = 28, labels = false }) => {
    const pts = places.map((p) => (typeof p === 'string' ? p : p.place));
    return html`<${EM.Map} height=${height} fit=${pts} pad=${pad} labels=${labels}
      routes=${[{ pts: TX.path(pts), color: '#212121', progress: progress == null ? undefined : progress }]}
      pins=${pts.map((p, i) => ({ at: p, type: i === 0 ? 'pickup' : 'drop', n: i === 0 ? undefined : i }))
        .concat(live ? [{ at: live, type: 'rider', icon: 'car' }] : [])} />`;
  };
  TX.Langs = ({ langs, max = 3 }) => html`<span class="row gap-4 wrap">${langs.slice(0, max).map((l) => html`<span key=${l} class="tag">${l}</span>`)}</span>`;
})();
