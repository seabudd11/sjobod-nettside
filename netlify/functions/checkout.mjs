// Lager en betalingsøkt hos Stripe (Checkout) og sender gjesten videre dit.
// Den hemmelige Stripe-nøkkelen ligger bare her på serveren (miljøvariabel hos Netlify),
// aldri i nettsiden.
import Stripe from 'stripe';
import { PLACES, NAMES, buildLines, nightsBetween } from './lib/catalog.mjs';

const LOCALES = { no: 'nb', de: 'de', en: 'en' };
const STAY = { no: 'Opphold', de: 'Aufenthalt', en: 'Stay' };

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const clean = (v, max) => String(v || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

function fmtDate(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method' });

  let body;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'json' });
  }

  const placeId = body.place;
  const place = PLACES[placeId];
  if (!place) return json(400, { error: 'place' });

  const lang = ['no', 'de', 'en'].includes(body.lang) ? body.lang : 'de';
  const arr = clean(body.arr, 10);
  const dep = clean(body.dep, 10);
  const nights = nightsBetween(arr, dep);
  if (!nights || nights > 90) return json(400, { error: 'dates' });

  const name = clean(body.name, 120);
  const email = clean(body.email, 200);
  const phone = clean(body.phone, 40);
  const bookingName = clean(body.bookingName, 120);
  const message = clean(body.message, 480);
  if (!name) return json(400, { error: 'name' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(400, { error: 'email' });

  const secret = process.env[place.keyEnv];
  if (!secret) return json(500, { error: 'config' });
  const stripe = new Stripe(secret);

  const origin = new URL(req.url).origin;
  const stayText = `${STAY[lang]} ${fmtDate(arr)}–${fmtDate(dep)}`;
  const metadata = {
    sted: place.name,
    ankomst: arr,
    avreise: dep,
    netter: String(nights),
    navn: name,
    telefon: phone || '-',
    booking: bookingName || '-',
    sprak: lang,
    melding: message || '-'
  };

  // Depositum for båt: egen betaling i euro
  if (body.kind === 'deposit') {
    if (!place.depositEur) return json(400, { error: 'deposit' });
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      locale: LOCALES[lang],
      customer_email: email,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'eur',
          unit_amount: place.depositEur * 100,
          product_data: { name: NAMES.deposit[lang], description: `${place.name} · ${stayText}` }
        }
      }],
      metadata: { ...metadata, type: 'depositum' },
      payment_intent_data: { description: `Depositum båt – ${place.name} – ${name}`, metadata: { ...metadata, type: 'depositum' } },
      success_url: `${origin}/bestill/takk.html?sted=${placeId}&lang=${lang}&type=depositum&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/bestill/?sted=${placeId}&lang=${lang}`
    });
    return json(200, { url: session.url });
  }

  const lines = buildLines(placeId, body.items, nights, lang);
  if (!lines.length) return json(400, { error: 'items' });

  // Kort oversikt over varene til e-posten som går til utleier
  metadata.varer = lines.map((l) => `${l.id}: ${l.summary}`).join('; ').slice(0, 480);

  const wantsDeposit = !!(place.depositEur && body.deposit);
  const successParams = new URLSearchParams({ sted: placeId, lang, type: 'bestilling' });
  if (wantsDeposit) successParams.set('depositum', '1');

  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    locale: LOCALES[lang],
    customer_email: email,
    line_items: lines.map((l) => ({
      quantity: l.quantity,
      price_data: {
        currency: 'nok',
        unit_amount: l.unitAmount * 100,
        product_data: { name: l.label, description: `${place.name} · ${stayText}` }
      }
    })),
    metadata: { ...metadata, type: 'bestilling' },
    payment_intent_data: { description: `Bestilling – ${place.name} – ${name} – ${fmtDate(arr)}–${fmtDate(dep)}`, metadata: { ...metadata, type: 'bestilling' } },
    success_url: `${origin}/bestill/takk.html?${successParams}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/bestill/?sted=${placeId}&lang=${lang}`
  });

  return json(200, { url: session.url });
};

export const config = { path: '/api/checkout' };
