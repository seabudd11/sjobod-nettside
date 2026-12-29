# Nettside for Hagerstrand og Kvalheim Sjøbod

Gjester som har booket opphold på Airbnb kan bestille og betale for ekstrautstyr og tjenester her:
båt, kajakk, badstue, ved, sengetøy, utvask, strøm og depositum for båt.

## Hva som ligger hvor

| Mappe / fil | Hva det er |
|---|---|
| `public/bestill/` | Bestillingssiden gjestene ser (tysk, norsk og engelsk) |
| `public/bestill/catalog.js` | Priser og tekster som **vises** på siden |
| `netlify/functions/lib/catalog.mjs` | Priser serveren **regner ut** summen med, og hvilken Stripe-konto som brukes |
| `netlify/functions/checkout.mjs` | Lager betalingen hos Stripe og sender gjesten videre |

Endres en pris, må den endres i begge `catalog`-filene.

## To Stripe-kontoer

- **Kvalheim Sjøbod** → selskapets Stripe-konto
- **Hagerstrand** → privat Stripe-konto

Hver konto har sin egen hemmelige nøkkel. Nøklene legges **bare** inn hos Netlify
(Site configuration → Environment variables), aldri i koden og aldri i en chat:

| Navn | Verdi |
|---|---|
| `STRIPE_SECRET_KEY_KVALHEIM` | Hemmelig nøkkel (`sk_test_…`) fra selskapets Stripe-konto |
| `STRIPE_SECRET_KEY_HAGERSTRAND` | Hemmelig nøkkel (`sk_test_…`) fra den private Stripe-kontoen |

Start med testnøklene (`sk_test_…`). Bytt til de ekte (`sk_live_…`) først ved lansering.

## E-post

Etter betaling sendes to e-poster: bestillingen til utleier (norsk) og en bekreftelse til gjesten (gjestens språk).
De sendes fra en Gmail-konto med et **app-passord** (ikke det vanlige passordet). Legg inn hos Netlify:

| Navn | Verdi |
|---|---|
| `GMAIL_USER` | Gmail-adressen e-postene sendes fra |
| `GMAIL_APP_PASSWORD` | App-passordet (16 tegn) fra Google-kontoen |

Bestillinger går til: Kvalheim Sjøbod → seabudd11@gmail.com · Hagerstrand → espen.vaular@gmail.com og tvaular@gmail.com
(endres i `netlify/functions/lib/catalog.mjs`). Svar fra gjesten går til utleier for riktig sted.

Sjekk oppsettet på `/api/status`.

## Depositum og strøm

- Depositum for båt (500 €) er valgfritt og betales som en egen betaling i euro rett etter bestillingen.
  Det betales tilbake fra Stripe (Betalinger → velg betalingen → Refunder).
- Strøm betales i etterkant: gjesten kommer tilbake til siden etter avlesning og fyller inn kWh.
