// Kalles fra takkesiden etter betaling. Sjekker hos Stripe at betalingen faktisk er gjennomført,
// og sender så e-post med bestillingen til utleier og en bekreftelse til gjesten.
// E-posten sendes bare én gang per betaling (merkes på betalingen hos Stripe).
import Stripe from 'stripe';
import { PLACES } from './lib/catalog.mjs';
import { sendMail, layout, emailConfigured } from './lib/email.mjs';

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

const LOC = { no: 'nb-NO', de: 'de-DE', en: 'en-GB' };

function money(amountMinor, currency, lang) {
  const n = (amountMinor / 100).toLocaleString(LOC[lang] || 'nb-NO', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  if (currency === 'eur') return lang === 'en' ? `€${n}` : `${n} €`;
  if (lang === 'no') return `${n} kr`;
  if (lang === 'de') return `${n} NOK`;
  return `NOK ${n}`;
}

function fmtDate(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '';
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

const GUEST = {
  no: {
    subject: (p) => `Bekreftelse på bestilling – ${p}`,
    subjectDep: (p) => `Depositum mottatt – ${p}`,
    title: 'Takk for bestillingen!',
    titleDep: 'Depositumet er mottatt',
    hello: (n) => `Hei ${n}, takk for bestillingen. Her er det du har betalt for:`,
    helloDep: (n) => `Hei ${n}, vi har mottatt depositumet for båten. Det betales tilbake når båten er levert i orden.`,
    place: 'Sted', dates: 'Opphold', paid: 'Betalt',
    outro: 'Har du spørsmål, svar på denne e-posten. Vi gleder oss til å ha deg på besøk!\nKvittering fra Stripe kommer i en egen e-post.'
  },
  de: {
    subject: (p) => `Bestellbestätigung – ${p}`,
    subjectDep: (p) => `Kaution erhalten – ${p}`,
    title: 'Vielen Dank für Ihre Bestellung!',
    titleDep: 'Die Kaution ist eingegangen',
    hello: (n) => `Hallo ${n}, vielen Dank für Ihre Bestellung. Folgendes haben Sie bezahlt:`,
    helloDep: (n) => `Hallo ${n}, wir haben die Kaution für das Boot erhalten. Sie wird erstattet, wenn das Boot in Ordnung zurückgegeben wurde.`,
    place: 'Ort', dates: 'Aufenthalt', paid: 'Bezahlt',
    outro: 'Bei Fragen antworten Sie einfach auf diese E-Mail. Wir freuen uns auf Ihren Besuch!\nDie Quittung von Stripe kommt in einer separaten E-Mail.'
  },
  en: {
    subject: (p) => `Order confirmation – ${p}`,
    subjectDep: (p) => `Deposit received – ${p}`,
    title: 'Thank you for your order!',
    titleDep: 'Your deposit has been received',
    hello: (n) => `Hello ${n}, thank you for your order. Here is what you paid for:`,
    helloDep: (n) => `Hello ${n}, we have received the deposit for the boat. It is refunded once the boat has been returned in good order.`,
    place: 'Place', dates: 'Stay', paid: 'Paid',
    outro: 'If you have any questions, just reply to this email. We look forward to welcoming you!\nThe receipt from Stripe arrives in a separate email.'
  }
};

export default async (req) => {
  const url = new URL(req.url);
  const placeId = url.searchParams.get('sted');
  const sessionId = url.searchParams.get('session_id') || '';
  const place = PLACES[placeId];
  if (!place || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return json(400, { error: 'params' });

  const secret = process.env[place.keyEnv];
  if (!secret) return json(500, { error: 'config' });
  if (!emailConfigured()) return json(200, { ok: true, sent: false, reason: 'email-not-configured' });

  const stripe = new Stripe(secret);
  const session = await stripe.checkout.sessions.retrieve(sessionId, { expand: ['payment_intent'] });
  if (session.payment_status !== 'paid') return json(200, { ok: false, reason: 'not-paid' });

  const pi = session.payment_intent;
  if (pi && pi.metadata && pi.metadata.epost_sendt === '1') return json(200, { ok: true, sent: false, reason: 'already-sent' });

  const m = session.metadata || {};
  const lang = ['no', 'de', 'en'].includes(m.sprak) ? m.sprak : 'de';
  const isDeposit = m.type === 'depositum';
  const guestEmail = (session.customer_details && session.customer_details.email) || session.customer_email;
  const items = await stripe.checkout.sessions.listLineItems(sessionId, { limit: 50 });
  const currency = session.currency;
  const dates = `${fmtDate(m.ankomst)} – ${fmtDate(m.avreise)}`;

  // --- E-post til utleier (alltid på norsk) ---
  const ownerLines = items.data.map((li) => [`${li.quantity > 1 ? li.quantity + ' × ' : ''}${li.description}`, money(li.amount_total, currency, 'no')]);
  const testMode = secret.startsWith('sk_test_');
  const owner = layout({
    title: `${isDeposit ? 'Depositum betalt' : 'Ny bestilling'} – ${place.name}`,
    intro: testMode ? 'TEST – dette er en testbetaling, ingen ekte penger.' : '',
    rows: [
      ['Datoer', `${dates} (${m.netter || '?'} netter)`],
      ['Navn', m.navn],
      ['E-post', guestEmail],
      ['Telefon', m.telefon],
      ['Booking', m.booking],
      ['Språk', { no: 'Norsk', de: 'Tysk', en: 'Engelsk' }[lang]],
      ['Melding', m.melding]
    ],
    lines: ownerLines,
    totalLabel: 'Betalt',
    total: money(session.amount_total, currency, 'no'),
    outro: `Se betalingen i Stripe: https://dashboard.stripe.com/${testMode ? 'test/' : ''}payments/${pi ? pi.id : ''}\nSvar på denne e-posten for å svare gjesten direkte.`
  });
  await sendMail({
    fromName: `${place.name} – bestilling`,
    to: place.ownerEmails,
    replyTo: guestEmail,
    subject: `${testMode ? '[TEST] ' : ''}${isDeposit ? 'Depositum' : 'Ny bestilling'} – ${place.name} – ${money(session.amount_total, currency, 'no')} – ${fmtDate(m.ankomst)}`,
    ...owner
  });

  // --- Bekreftelse til gjesten (på gjestens språk) ---
  if (guestEmail) {
    const g = GUEST[lang];
    const guest = layout({
      title: isDeposit ? g.titleDep : g.title,
      intro: isDeposit ? g.helloDep(m.navn) : g.hello(m.navn),
      rows: [[g.place, place.name], [g.dates, dates]],
      lines: items.data.map((li) => [`${li.quantity > 1 ? li.quantity + ' × ' : ''}${li.description}`, money(li.amount_total, currency, lang)]),
      totalLabel: g.paid,
      total: money(session.amount_total, currency, lang),
      outro: g.outro
    });
    await sendMail({
      fromName: place.name,
      to: guestEmail,
      replyTo: place.ownerEmails,
      subject: isDeposit ? g.subjectDep(place.name) : g.subject(place.name),
      ...guest
    });
  }

  if (pi) await stripe.paymentIntents.update(pi.id, { metadata: { epost_sendt: '1' } });
  return json(200, { ok: true, sent: true });
};

export const config = { path: '/api/confirm' };
