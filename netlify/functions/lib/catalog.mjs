// Priser og varer per sted. Serveren regner alltid ut summen selv ut fra denne listen,
// slik at ingen kan endre prisen i nettleseren.
// Beløp i hele kroner (NOK). Depositum er i euro og tas som egen betaling.

export const NAMES = {
  boat: { no: 'Leie av båt', de: 'Bootsmiete', en: 'Boat rental' },
  kayak: { no: 'Leie av kajakk', de: 'Kajakmiete', en: 'Kayak rental' },
  sauna: { no: 'Badstue', de: 'Sauna', en: 'Sauna' },
  wood: { no: 'Vedsekk', de: 'Brennholz (Sack)', en: 'Bag of firewood' },
  linen: { no: 'Leie av sengetøy', de: 'Bettwäsche (Miete)', en: 'Bed linen rental' },
  clean: { no: 'Utvask', de: 'Endreinigung', en: 'Final cleaning' },
  power: { no: 'Strøm', de: 'Strom', en: 'Electricity' },
  deposit: { no: 'Depositum for båt (betales tilbake)', de: 'Bootskaution (wird erstattet)', en: 'Boat deposit (refundable)' }
};

export const PLACES = {
  hag: {
    name: 'Hagerstrand',
    // Navn på miljøvariablene hos Netlify for denne Stripe-kontoen (privat konto)
    keyEnv: 'STRIPE_SECRET_KEY_HAGERSTRAND',
    webhookEnv: 'STRIPE_WEBHOOK_SECRET_HAGERSTRAND',
    ownerEmails: ['espen.vaular@gmail.com', 'tvaular@gmail.com'],
    items: {
      boat: { price: 500, perDay: true, max: 1 },
      kayak: { price: 75, perDay: true, max: 2 },
      sauna: { price: 500, max: 1 },
      wood: { price: 150, max: 20 },
      linen: { price: 300, max: 9 },
      clean: { price: 1500, max: 1 },
      power: { price: 2, kwh: true, maxKwh: 5000 }
    }
  },
  kvalheim: {
    name: 'Kvalheim Sjøbod',
    // Selskapets Stripe-konto
    keyEnv: 'STRIPE_SECRET_KEY_KVALHEIM',
    webhookEnv: 'STRIPE_WEBHOOK_SECRET_KVALHEIM',
    ownerEmails: ['seabudd11@gmail.com'],
    depositEur: 500,
    items: {
      boat: { price: 1000, perDay: true, max: 3 },
      linen: { price: 300, max: 10 },
      clean: { price: 1500, max: 1 },
      power: { price: 2, kwh: true, maxKwh: 5000 }
    }
  }
};

const DAY = { no: ['dag', 'dager'], de: ['Tag', 'Tage'], en: ['day', 'days'] };

export function dayWord(n, lang) {
  return n === 1 ? DAY[lang][0] : DAY[lang][1];
}

export function nightsBetween(arr, dep) {
  const a = Date.parse(arr + 'T12:00:00Z');
  const d = Date.parse(dep + 'T12:00:00Z');
  if (!Number.isFinite(a) || !Number.isFinite(d)) return 0;
  const n = Math.round((d - a) / 86400000);
  return n > 0 ? n : 0;
}

function int(v, min, max) {
  const n = parseInt(v, 10);
  if (!Number.isFinite(n)) return 0;
  return Math.min(max, Math.max(min, n));
}

// Gjør om en bestilling fra nettsiden til linjer med pris, og sjekker alle tall.
export function buildLines(placeId, rawItems, nights, lang) {
  const place = PLACES[placeId];
  const lines = [];
  for (const [id, def] of Object.entries(place.items)) {
    const q = (rawItems && rawItems[id]) || {};
    if (def.kwh) {
      const kwh = int(q.k, 0, def.maxKwh);
      if (kwh > 0) {
        lines.push({ id, label: `${NAMES[id][lang]} · ${kwh} kWh`, unitAmount: def.price * kwh, quantity: 1, summary: `${kwh} kWh` });
      }
      continue;
    }
    const units = int(q.u, 0, def.max);
    if (!units) continue;
    if (def.perDay) {
      const days = int(q.d || nights, 1, Math.max(1, nights || 1) + 30);
      const label = `${NAMES[id][lang]} · ${days} ${dayWord(days, lang)}`;
      lines.push({ id, label, unitAmount: def.price * days, quantity: units, summary: `${units} × ${days} ${dayWord(days, 'no')}` });
    } else {
      const label = NAMES[id][lang];
      lines.push({ id, label, unitAmount: def.price, quantity: units, summary: `${units} stk` });
    }
  }
  return lines;
}
