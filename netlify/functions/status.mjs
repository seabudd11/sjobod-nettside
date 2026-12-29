// Viser om Stripe-nøklene er lagt inn hos Netlify – uten å vise selve nøklene.
// Åpne /api/status i nettleseren for å sjekke.
import { PLACES } from './lib/catalog.mjs';

export default async () => {
  const out = {};
  for (const [id, place] of Object.entries(PLACES)) {
    const key = process.env[place.keyEnv] || '';
    out[place.name] = !key
      ? 'mangler nøkkel'
      : key.startsWith('sk_test_') ? 'testnøkkel OK'
      : key.startsWith('sk_live_') ? 'ekte nøkkel (live) OK'
      : key.startsWith('rk_') ? 'begrenset nøkkel – OK hvis den har tilgang til Checkout'
      : 'ukjent format – sjekk at du kopierte den hemmelige nøkkelen';
  }
  out['E-post'] = process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD
    ? `OK – sendes fra ${process.env.GMAIL_USER}`
    : 'ikke satt opp ennå (GMAIL_USER og GMAIL_APP_PASSWORD mangler)';
  return new Response(JSON.stringify(out, null, 2), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
};

export const config = { path: '/api/status' };
