#!/usr/bin/env node
// Estimate helper. Holds every line item behind every trip budget, then:
//   1. writes ESTIMATES.md (the full workings), and
//   2. updates `budget` and `breakdown` in data/trips.json (nothing else is touched).
//
// Usage: node scripts/estimates.mjs
// To change an estimate, edit the line items below and re-run.

import { readFileSync, writeFileSync } from 'node:fs';
import { RATES, BUFFER, CATEGORIES, budgetFromBreakdown } from './budget-rules.mjs';

const ESTIMATE_DATE = '2026-12-05';

// Sources checked for this plan. Keys are referenced from line items as [S:key].
const SOURCES = {
  fx: 'EUR/USD ≈ 1.147 on 2026-09-16 (longforecast.com); USD/MAD ≈ 9.33 on 2026-09-01 (poundsterlinglive.com/history/USD-MAD-2026); GBP/USD ≈ 1.33 (derived from GBP/MAD ÷ USD/MAD, late Jul–Sep 2026)',
  ouigo: 'Ouigo Madrid–Barcelona from €9, with a reported Sept 2026 minimum-fare rise to €19 (ouigo.com/es/en/barcelona-madrid-train; nomadlawyer.org); Iryo from ~£34 on Omio',
  alhambra: 'Alhambra general admission €21 + €1.27 online fee = €22.27 (lovegranada.com/alhambra/prices, 2026)',
  colosseum: 'Colosseum standard ticket €18 + €2 booking fee (untoldItaly / romewise, 2026)',
  uffizi: 'Uffizi €29 booked in advance, €25 on the day (uffizi.it official fares)',
  hostels: 'Dorm beds: W/S Europe €18–40 a night; Feb is the cheapest month (hostelz.com, eurovistatrips.com, 2026)',
  expedia: 'Expedia, 2026-12-05: Ryanair BCN ⇄ OPO about $68 round trip; Vueling BCN ⇄ RAK about $132; TAP BCN ⇄ FNC via Lisbon $244.60; Vueling BCN ⇄ FAO about $90; 109 Funchal Hostel $118 for 3 nights',
  civitatis: 'Civitatis "3-Day Merzouga Desert Tour from Marrakech", from $114 (transport, 2 nights, breakfasts and dinners, camel rides; lunches and kasbah fees extra), checked 2026-11-30',
  pr1: 'PR1 Pico do Areeiro–Pico Ruivo: one-way, slot booked on the SIMplifica portal €10.50, plus €4.50 for the first stretch to Pedra Rija (2026 rules: thisismadeiraisland.com, visitmadeira.com)',
  kayak: 'Kayak, Nov 2026: BCN ⇄ Asturias about $147 on average',
  plan: 'Spring 2027 Trip Plan assumptions (Nov 30, 2026): rooms about $65 a night in the Gulf and $45 in Cairo, food $36 a day in the Gulf and $20 in Cairo',
  egyptair: 'EgyptAir Cairo → Kigali nonstop, from $380 one way (Expedia, 2026-11-30); flies 3 times a week (flightconnections.com)',
  typical: 'Typical 2026 figure, not individually spot-checked — labelled as an estimate',
};

// [label, amount, currency, sourceKey, note]
const ESTIMATES = {
  lanzarote: {
    gettingThere: [
      ['Vueling/Ryanair BCN ⇄ Arrecife incl. cabin bag', 170, 'USD', 'typical'],
      ['Rental car, 3 days', 100, 'USD', 'typical', 'needed: buses barely reach Timanfaya'],
      ['Fuel and parking', 30, 'USD', 'typical'],
    ],
    staying: [['Hostel or budget room, 3 nights × $40', 120, 'USD', 'typical']],
    eating: [['4 days × $25', 100, 'USD', 'typical']],
    doing: [
      ['Timanfaya National Park (Montañas del Fuego + bus route)', 20, 'EUR', 'typical'],
      ['Jameos del Agua', 15, 'EUR', 'typical'],
      ['Cueva de los Verdes', 15, 'EUR', 'typical'],
    ],
  },
  madrid: {
    gettingThere: [
      ['Ouigo/Iryo train BCN ⇄ Madrid, round trip booked ~3 weeks out', 60, 'EUR', 'ouigo', '~€30 each way'],
      ['Bus Madrid ⇄ Segovia day trip', 16, 'EUR', 'typical'],
      ['Metro 10-trip card', 12, 'EUR', 'typical'],
    ],
    staying: [['Hostel dorm, 2 nights × €30 (Sol/La Latina)', 60, 'EUR', 'hostels', 'less if I stay with friends']],
    eating: [['3 days × €32 (bakery breakfast, menú del día, tapas)', 96, 'EUR', 'typical']],
    doing: [
      ['Alcázar of Segovia', 10, 'EUR', 'typical', 'the aqueduct is free'],
      ['Royal Palace', 14, 'EUR', 'typical', 'Prado & Reina Sofía are free for students under 25'],
    ],
  },
  tromso: {
    gettingThere: [
      ['Flights BCN ⇄ Tromsø via Oslo incl. cabin bag', 330, 'USD', 'typical'],
      ['Airport bus both ways', 15, 'USD', 'typical'],
    ],
    staying: [['Hostel dorm, 3 nights × $55', 165, 'USD', 'typical', 'Norway is the priciest stop']],
    eating: [['4 days × $40 (supermarket breakfasts and lunches)', 160, 'USD', 'typical']],
    doing: [['Small-group northern lights chase', 130, 'USD', 'typical', 'lights not guaranteed']],
  },
  granada: {
    gettingThere: [
      ['Vueling BCN ⇄ GRX incl. cabin bag', 100, 'EUR', 'typical'],
      ['Airport bus, both ways', 7, 'EUR', 'typical'],
      ['Bus to the Alpujarras villages and back', 12, 'EUR', 'typical'],
    ],
    staying: [['Hostel dorm, 3 nights × €24 (Albaicín/centre)', 72, 'EUR', 'hostels']],
    eating: [['4 days × €26 (free tapas with drinks helps)', 104, 'EUR', 'typical']],
    doing: [
      ['Alhambra general admission (Nasrid Palaces + Generalife)', 22.27, 'EUR', 'alhambra'],
      ['Sacromonte/Albaicín walking tour (tip)', 10, 'EUR', 'typical'],
    ],
  },
  porto: {
    gettingThere: [
      ['Ryanair BCN ⇄ Porto', 68, 'USD', 'expedia'],
      ['Airport metro + Andante transit card', 15, 'EUR', 'typical'],
      ['Train Porto ⇄ Pinhão up the Douro', 25, 'EUR', 'typical'],
    ],
    staying: [['Hostel dorm, 3 nights × €28', 84, 'EUR', 'hostels']],
    eating: [['4 days × €28', 112, 'EUR', 'typical']],
    doing: [
      ['Port cellar tour + tasting in Gaia', 20, 'EUR', 'typical'],
      ['Tasting at a Douro quinta', 25, 'EUR', 'typical'],
      ['Six-bridges river cruise', 18, 'EUR', 'typical'],
      ['Livraria Lello', 10, 'EUR', 'typical'],
    ],
  },
  morocco: {
    gettingThere: [['Vueling BCN ⇄ Marrakech (Thu 5:10 PM out, Mon 8:55 PM back)', 132, 'USD', 'expedia']],
    staying: [['Riad in Marrakech, Thu and Sun nights × $35', 70, 'USD', 'typical', 'tour covers the other 2 nights']],
    eating: [['Lunches, drinks and Marrakech meals', 66, 'USD', 'typical', 'tour includes breakfasts and dinners']],
    doing: [
      ['3-day Merzouga desert tour (Civitatis)', 114, 'USD', 'civitatis'],
      ['Aït Benhaddou + Taourirt Kasbah entry fees', 10, 'USD', 'typical'],
    ],
  },
  cappadocia: {
    gettingThere: [
      ['Flights BCN ⇄ Kayseri/Nevşehir via Istanbul incl. cabin bag', 270, 'USD', 'typical'],
      ['Airport shuttle both ways', 30, 'USD', 'typical'],
    ],
    staying: [['Cave hostel in Göreme, 3 nights × $35', 105, 'USD', 'typical']],
    eating: [['4 days × $20', 80, 'USD', 'typical']],
    doing: [
      ['Sunrise hot-air balloon flight', 250, 'USD', 'typical', 'can be grounded by wind; ~$550 trip without it'],
      ['Göreme Open-Air Museum', 20, 'USD', 'typical'],
    ],
  },
  italy: {
    gettingThere: [
      ['Flight BCN → Naples (one way) incl. cabin bag', 60, 'EUR', 'typical'],
      ['Flight Rome → BCN (one way) incl. cabin bag', 60, 'EUR', 'typical'],
      ['SITA buses + ferries on the Amalfi Coast', 30, 'EUR', 'typical'],
      ['Train Naples/Salerno → Florence', 40, 'EUR', 'typical'],
      ['Val d\'Orcia day trip by bus', 35, 'EUR', 'typical'],
      ['Train Florence → Rome, booked ahead', 30, 'EUR', 'typical'],
      ['Local buses and metro', 30, 'EUR', 'typical'],
    ],
    staying: [
      ['Hostel Amalfi Coast, 3 nights × €40', 120, 'EUR', 'hostels', 'before high season'],
      ['Hostel Florence, 4 nights × €35', 140, 'EUR', 'hostels'],
      ['Hostel Rome over Easter, 4 nights × €40', 160, 'EUR', 'hostels', 'book first: Easter is busy'],
      ['City tourist taxes', 30, 'EUR', 'typical'],
    ],
    eating: [['12 days × €28 (pizza al taglio, trattorie, gelato)', 336, 'EUR', 'typical']],
    doing: [
      ['Colosseum + Forum + Palatine', 20, 'EUR', 'colosseum'],
      ['Uffizi Galleries (advance)', 29, 'EUR', 'uffizi'],
      ['Vatican Museums', 25, 'EUR', 'typical'],
    ],
  },
  madeira: {
    gettingThere: [
      ['TAP BCN ⇄ Funchal via Lisbon', 244.6, 'USD', 'expedia'],
      ['Airport bus both ways', 15, 'USD', 'typical'],
    ],
    staying: [['109 Funchal Hostel, 3 nights', 118, 'USD', 'expedia']],
    eating: [['4 days × €23', 92, 'EUR', 'typical']],
    doing: [
      ['Sunrise taxi up to Pico do Areeiro', 45, 'EUR', 'typical', 'almost no buses go up'],
      ['Taxi back from Achada do Teixeira', 35, 'EUR', 'typical', 'the trail is one-way'],
      ['PR1 trail slot + Pedra Rija stretch', 15, 'EUR', 'pr1'],
    ],
  },
  algarve: {
    gettingThere: [
      ['Vueling BCN ⇄ Faro, nonstop', 90, 'USD', 'expedia'],
      ['Airport transfer + local buses', 20, 'USD', 'typical'],
    ],
    staying: [['Hostel dorm in Lagos, 3 nights × $29', 86, 'USD', 'typical']],
    eating: [['4 days × €28', 112, 'EUR', 'typical']],
    doing: [
      ['Benagil cave boat or kayak tour', 30, 'EUR', 'typical', 'winter swell cancels more tours'],
      ['Ponta da Piedade grotto boat', 25, 'EUR', 'typical'],
    ],
  },
  picos: {
    gettingThere: [
      ['Flight BCN ⇄ Asturias incl. cabin bag', 147, 'USD', 'kayak'],
      ['Rental car, 3 days', 120, 'USD', 'typical'],
      ['Fuel', 40, 'USD', 'typical'],
    ],
    staying: [['Hostel/albergue, 3 nights × €30', 90, 'EUR', 'typical']],
    eating: [['4 days × €28', 112, 'EUR', 'typical']],
    doing: [['Fuente Dé cable car, return', 21, 'EUR', 'typical', 'Cares gorge and Covadonga lakes are free']],
  },
  'business-trip': {
    gettingThere: [
      ['Flight BCN → Dubai (one way)', 450, 'USD', 'typical'],
      ['Bus Dubai → Abu Dhabi', 10, 'USD', 'typical'],
      ['Flight Abu Dhabi → Riyadh', 150, 'USD', 'typical'],
      ['Flight Riyadh → Jeddah', 80, 'USD', 'typical'],
      ['Flight Jeddah → Cairo', 120, 'USD', 'typical', 'visas not included'],
    ],
    staying: [
      ['Rooms in Dubai, Abu Dhabi, Riyadh and Jeddah, 11 nights × $65', 715, 'USD', 'plan'],
      ['Room in Cairo, 6 nights × $45', 270, 'USD', 'plan'],
    ],
    eating: [
      ['Gulf, 11 days × $36', 396, 'USD', 'plan'],
      ['Cairo, 6 days × $20', 120, 'USD', 'plan'],
    ],
    doing: [
      ['Edge of the World day tour from Riyadh', 110, 'USD', 'typical'],
      ['Diriyah (At-Turaif)', 30, 'USD', 'typical'],
      ['Burj Khalifa observation deck', 50, 'USD', 'typical'],
      ['Giza pyramids plateau', 35, 'USD', 'typical'],
      ['Grand Egyptian Museum', 30, 'USD', 'typical'],
      ['Saqqara', 20, 'USD', 'typical'],
    ],
  },
  rwanda: {
    gettingThere: [['EgyptAir Cairo → Kigali nonstop (one way)', 380, 'USD', 'egyptair', 'flight home to the US not included']],
    staying: [['Place to stay in Kigali, already arranged', 0, 'USD', 'typical']],
    eating: [['3 days of meals', 75, 'USD', 'typical', 'everything else there is covered']],
    doing: [['Mountain gorilla trek, through my arrangement', 200, 'USD', 'typical']],
  },
};

const CAT_LABEL = { gettingThere: 'Getting there', staying: 'Staying', eating: 'Eating', doing: 'Doing' };
const usd = (amt, cur) => amt * RATES[cur];
const fmt = (n) => '$' + Math.round(n).toLocaleString('en-US');
const fmtLocal = (amt, cur) => (cur === 'MAD' ? `${amt} MAD` : cur === 'GBP' ? `£${amt}` : cur === 'USD' ? `$${amt}` : `€${amt}`);

const dataPath = new URL('../data/trips.json', import.meta.url);
const data = JSON.parse(readFileSync(dataPath, 'utf8'));

let md = `# Trip budget estimates

_Estimated on ${ESTIMATE_DATE}. Every number on the site comes from this file, generated by \`node scripts/estimates.mjs\`._

## Method

- **Style:** budget airlines (Vueling, Ryanair, TAP) booked a few weeks out with a personal item + cabin bag; well-rated hostel dorm beds in good locations (not the cheapest); cheap restaurants and street food; public transport, or a rental car where buses don't reach (Lanzarote, the Picos); one or two paid headline activities per trip.\n- **Each trip is priced as its own round trip from Barcelona.** The flight home to the US isn't included.
- **Categories:** Getting there (incl. airport transfers and local transit), Staying, Eating, Doing.
- **Exchange rates (USD per unit):** €1 = $${RATES.EUR.toFixed(2)}, £1 = $${RATES.GBP.toFixed(2)}, 1 MAD = $${RATES.MAD.toFixed(4)} (9.30 MAD per $1).
  The brief suggested €1 = $1.08, but current data says otherwise: ${SOURCES.fx}.
- **Per category:** line items converted to USD and rounded to whole dollars.
- **Trip total:** sum of the four categories + ${BUFFER * 100}% buffer, rounded to the nearest $25.
- Items marked _estimate_ are typical 2026–27 figures that weren't individually spot-checked. Items marked with a source were spot-checked on the estimate date.

## Sources

${Object.entries(SOURCES).filter(([k]) => k !== 'typical').map(([k, v]) => `- **${k}**: ${v}`).join('\n')}

`;

let grand = 0;
const summary = [];
for (const trip of data.trips) {
  const est = ESTIMATES[trip.id];
  if (!est) throw new Error(`No estimate for ${trip.id}`);
  const breakdown = {};
  md += `## ${trip.name} (${trip.id}) — ${trip.tentativeDate}, ${trip.nights} nights\n\n| Category | Item | Local | USD | Source / assumption |\n|---|---|---|---|---|\n`;
  for (const cat of CATEGORIES) {
    let catTotal = 0;
    for (const [label, amt, cur, src, note] of est[cat]) {
      const u = usd(amt, cur);
      catTotal += u;
      const srcText = src === 'typical' ? '_estimate_' : `spot-checked: ${src}`;
      md += `| ${CAT_LABEL[cat]} | ${label} | ${fmtLocal(amt, cur)} | ${fmt(u)} | ${srcText}${note ? ` — ${note}` : ''} |\n`;
    }
    breakdown[cat] = Math.round(catTotal);
  }
  const subtotal = CATEGORIES.reduce((s, k) => s + breakdown[k], 0);
  const budget = budgetFromBreakdown(breakdown);
  md += `\n${CATEGORIES.map((c) => `${CAT_LABEL[c]} **${fmt(breakdown[c])}**`).join(' · ')}  \nSubtotal ${fmt(subtotal)} + 10% buffer = ${fmt(subtotal * 1.1)} → **${fmt(budget)}**\n\n`;
  trip.breakdown = breakdown;
  trip.budget = budget;
  grand += budget;
  summary.push(`| ${trip.name} | ${trip.tentativeDate} | ${fmt(budget)} |`);
}

md += `## Summary\n\n| Trip | Tentative dates (2027) | Budget |\n|---|---|---|\n${summary.join('\n')}\n| **Total** | | **${fmt(grand)}** |\n`;

writeFileSync(new URL('../ESTIMATES.md', import.meta.url), md);
writeFileSync(dataPath, JSON.stringify(data, null, 2) + '\n');
console.log(`Updated ${data.trips.length} trips. Total budget ${fmt(grand)}.`);
