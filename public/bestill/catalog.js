// Tekster og priser til visning på bestillingssiden.
// NB: Serveren (netlify/functions/lib/catalog.mjs) har sin egen prisliste og regner ut summen.
// Endres en pris, må den endres begge steder.
window.BESTILL = {
  UI: {
    no: { back: 'Tilbake', title: 'Bestill og betal', lead: 'Bestill båt, utvask og annet til oppholdet ditt – også om du har booket via Airbnb. Du betaler trygt med kort, Apple Pay eller Google Pay.', s1: 'Hvor bor du?', s2: 'Når er oppholdet?', arrive: 'Ankomst', depart: 'Avreise', night: 'natt', nights: 'netter', bookingName: 'Navn på bookingen, f.eks. på Airbnb (valgfritt)', s3: 'Hva vil du bestille?', qty: 'Antall', days: 'Dager', day1: 'dag', dayN: 'dager', powerNote: 'Strøm betales etter oppholdet: fyll inn forbruket når måleren er lest av ved avreise, og betal da. Du kan bestille resten nå og komme tilbake hit for strømmen.', s4: 'Dine opplysninger', name: 'Navn', email: 'E-post', phone: 'Telefon', note: 'Melding til oss (valgfritt)', s5: 'Oppsummering', total: 'Totalt', empty: 'Ingenting valgt ennå.', pay: 'Gå til betaling', paying: 'Et øyeblikk …', payInfo: 'Du sendes videre til en sikker betalingsside hos Stripe. Kvittering kommer på e-post.', errDates: 'Velg ankomst og avreise (avreise må være etter ankomst).', errItems: 'Velg minst én ting å bestille.', errName: 'Fyll inn navnet ditt.', errEmail: 'Fyll inn en gyldig e-postadresse.', errServer: 'Noe gikk galt. Prøv igjen, eller kontakt oss.', minus: 'Færre', plus: 'Flere', fewerDays: 'Færre dager', moreDays: 'Flere dager', depositAfter: 'Depositumet (500 €) betales i et eget steg rett etter.' },
    de: { back: 'Zurück', title: 'Bestellen & bezahlen', lead: 'Bestellen Sie Boot, Endreinigung und weitere Extras für Ihren Aufenthalt – auch wenn Sie über Airbnb gebucht haben. Sie bezahlen sicher mit Karte, Apple Pay oder Google Pay.', s1: 'Wo wohnen Sie?', s2: 'Wann ist Ihr Aufenthalt?', arrive: 'Anreise', depart: 'Abreise', night: 'Nacht', nights: 'Nächte', bookingName: 'Name der Buchung, z. B. bei Airbnb (optional)', s3: 'Was möchten Sie bestellen?', qty: 'Anzahl', days: 'Tage', day1: 'Tag', dayN: 'Tage', powerNote: 'Strom wird nach dem Aufenthalt bezahlt: Tragen Sie den Verbrauch ein, sobald der Zähler bei der Abreise abgelesen wurde, und bezahlen Sie dann. Den Rest können Sie schon jetzt bestellen und für den Strom später hierher zurückkommen.', s4: 'Ihre Angaben', name: 'Name', email: 'E-Mail', phone: 'Telefon', note: 'Nachricht an uns (optional)', s5: 'Zusammenfassung', total: 'Gesamt', empty: 'Noch nichts ausgewählt.', pay: 'Zur Zahlung', paying: 'Einen Moment …', payInfo: 'Sie werden zu einer sicheren Zahlungsseite von Stripe weitergeleitet. Die Quittung erhalten Sie per E-Mail.', errDates: 'Bitte Anreise und Abreise wählen (Abreise nach der Anreise).', errItems: 'Bitte mindestens eine Leistung wählen.', errName: 'Bitte geben Sie Ihren Namen an.', errEmail: 'Bitte geben Sie eine gültige E-Mail-Adresse an.', errServer: 'Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut oder kontaktieren Sie uns.', minus: 'Weniger', plus: 'Mehr', fewerDays: 'Weniger Tage', moreDays: 'Mehr Tage', depositAfter: 'Die Kaution (500 €) wird direkt danach in einem eigenen Schritt bezahlt.' },
    en: { back: 'Back', title: 'Order & pay', lead: 'Order a boat, final cleaning and other extras for your stay – even if you booked via Airbnb. Pay securely by card, Apple Pay or Google Pay.', s1: 'Where are you staying?', s2: 'When is your stay?', arrive: 'Arrival', depart: 'Departure', night: 'night', nights: 'nights', bookingName: 'Name on the booking, e.g. on Airbnb (optional)', s3: 'What would you like to order?', qty: 'Quantity', days: 'Days', day1: 'day', dayN: 'days', powerNote: 'Electricity is paid after your stay: enter the usage once the meter has been read at departure, and pay then. You can order everything else now and come back here for the electricity.', s4: 'Your details', name: 'Name', email: 'Email', phone: 'Phone', note: 'Message to us (optional)', s5: 'Summary', total: 'Total', empty: 'Nothing selected yet.', pay: 'Go to payment', paying: 'One moment …', payInfo: 'You will be taken to a secure Stripe payment page. Your receipt will be sent by email.', errDates: 'Choose arrival and departure (departure must be after arrival).', errItems: 'Choose at least one item.', errName: 'Enter your name.', errEmail: 'Enter a valid email address.', errServer: 'Something went wrong. Please try again or contact us.', minus: 'Fewer', plus: 'More', fewerDays: 'Fewer days', moreDays: 'More days', depositAfter: 'The deposit (500 €) is paid in a separate step right after.' }
  },
  NAMES: {
    boat: { no: 'Leie av båt', de: 'Bootsmiete', en: 'Boat rental' },
    kayak: { no: 'Leie av kajakk', de: 'Kajakmiete', en: 'Kayak rental' },
    sauna: { no: 'Badstue', de: 'Sauna', en: 'Sauna' },
    wood: { no: 'Vedsekk', de: 'Brennholz (Sack)', en: 'Bag of firewood' },
    linen: { no: 'Leie av sengetøy', de: 'Bettwäsche (Miete)', en: 'Bed linen rental' },
    clean: { no: 'Utvask', de: 'Endreinigung', en: 'Final cleaning' },
    power: { no: 'Strøm', de: 'Strom', en: 'Electricity' },
    deposit: { no: 'Depositum for båt', de: 'Bootskaution', en: 'Boat deposit' }
  },
  UNITS: {
    perDay: { no: 'per dag', de: 'pro Tag', en: 'per day' },
    perKayakDay: { no: 'per kajakk per dag', de: 'pro Kajak und Tag', en: 'per kayak per day' },
    perBoatDay: { no: 'per båt per dag', de: 'pro Boot und Tag', en: 'per boat per day' },
    perStay: { no: 'per opphold', de: 'pro Aufenthalt', en: 'per stay' },
    perBag: { no: 'per sekk', de: 'pro Sack', en: 'per bag' },
    perSet: { no: 'per sett', de: 'pro Set', en: 'per set' },
    fixed: { no: 'fast pris', de: 'Pauschale', en: 'fixed price' },
    perKwh: { no: 'per kWh', de: 'pro kWh', en: 'per kWh' },
    refund: { no: 'betales tilbake', de: 'wird erstattet', en: 'refunded' }
  },
  PLACES: {
    hag: { name: 'Hagerstrand', where: 'Garnes', back: '/', items: [
      { id: 'boat', price: 500, unit: 'perDay', perDay: true, max: 1, noteAlways: true, note: { no: 'Ryds 465 R (15 fot) med 10 hk Mercury påhengsmotor. Anbefalt maks 5 personer.', de: 'Ryds 465 R (15 Fuß) mit 10-PS-Mercury-Außenborder. Empfohlen für höchstens 5 Personen.', en: 'Ryds 465 R (15 ft) with a 10 hp Mercury outboard. Recommended for up to 5 people.' } },
      { id: 'kayak', price: 75, unit: 'perKayakDay', perDay: true, max: 2, noteAlways: true, note: { no: 'To kajakker med ror og oppbevaringsrom. Redningsvest følger med.', de: 'Zwei Kajaks mit Steuer und Staufach. Schwimmweste inklusive.', en: 'Two kayaks with rudder and storage hatch. Life jacket included.' } },
      { id: 'sauna', price: 500, unit: 'perStay', max: 1, noteAlways: true, note: { no: 'Vedfyrt badstue ved sjøkanten. Plass til maks 6 personer.', de: 'Holzbefeuerte Sauna am Ufer. Platz für höchstens 6 Personen.', en: 'Wood-fired sauna by the water. Room for up to 6 people.' } },
      { id: 'wood', price: 150, unit: 'perBag', max: 20 },
      { id: 'linen', price: 300, unit: 'perSet', max: 9 },
      { id: 'clean', price: 1500, unit: 'fixed', max: 1 },
      { id: 'power', price: 2, unit: 'perKwh', kwh: true }
    ] },
    kvalheim: { name: 'Kvalheim Rorbu', where: 'Bøvågen', back: '/kvalheim/', items: [
      { id: 'boat', price: 1000, unit: 'perBoatDay', perDay: true, max: 3, note: { no: 'Depositum for båt (500 €) kan betales under, eller ordnes ved overlevering.', de: 'Die Bootskaution (500 €) können Sie unten bezahlen oder bei der Übergabe regeln.', en: 'The boat deposit (500 €) can be paid below or arranged at handover.' } },
      { id: 'deposit', eur: 500, unit: 'refund', max: 1, noteAlways: true, note: { no: 'Valgfritt. Kan også ordnes ved overlevering. Betales tilbake når båten er levert i orden.', de: 'Optional. Kann auch bei der Übergabe geregelt werden. Wird erstattet, wenn das Boot in Ordnung zurückgegeben wurde.', en: 'Optional. Can also be arranged at handover. Refunded once the boat has been returned in good order.' } },
      { id: 'linen', price: 300, unit: 'perSet', max: 10 },
      { id: 'clean', price: 1500, unit: 'fixed', max: 1 },
      { id: 'power', price: 2, unit: 'perKwh', kwh: true }
    ] }
  }
};
