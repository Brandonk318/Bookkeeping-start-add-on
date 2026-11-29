// Market-door content model — Route 1 of the marketing routes playbook
// (owner-stamped 2026-11-19). One entry per market face, IN QUEUE ORDER:
// US (default) → GB → CA (en, fr) → IE → AU → NZ. Markets line up behind
// the UK build in exactly this order; do not reorder without an owner stamp.
//
// Every face is pre-launch: it says "Coming soon" (or the French
// equivalent), the CTA is "Sign up now for pre-launch", and NO face shows
// a price or a launch date. Tax facts stated are the market's own public
// facts (VAT rates, MTD thresholds, BAS cadence) — information, not offers.
//
// Accent colors come from the market packs (backend/markets/*.yaml) so a
// door wears the same face as the app.

const EN_GATE = {
  heading: 'Be first in line when it opens',
  nameLabel: 'Your name',
  emailLabel: 'Email',
  namePh: 'Jane Alvarez',
  emailPh: 'jane@yourbusiness.com',
  cta: 'Sign up now for pre-launch',
  fineprint:
    'Coming soon — no launch date promised, no card, nothing to buy today. ' +
    'We will email you once, when it opens. Your email stays with Mind At Ease Solutions and is never sold.',
  errMsg: 'Please add your name and a valid email so we can reach you at launch.',
  okMsg: 'You are on the list. Watch your inbox when we open.',
  dupMsg: 'You are already on the pre-launch list for this face — we have you.',
  failMsg: 'Something went wrong saving that. Please try again in a moment.',
};

const SHARED_CARDS_EN = [
  {
    type: 'Job costing',
    h: 'See what every job actually made',
    p: 'Labor, materials, and margin tracked against each job as you go — not rebuilt from memory at month-end.',
  },
  {
    type: 'Invoicing',
    h: 'Invoices clients can pay from a link',
    p: 'Send the invoice, the client pays from the link, and the payment lands back on the books automatically.',
  },
  {
    type: 'Receipts & bank feeds',
    h: 'Snap receipts; bank activity flows in',
    p: 'Photograph a receipt and the numbers come off it. Bank transactions flow in and get categorized as they arrive.',
  },
];

export const FACES = [
  {
    queue: 0,
    slug: 'en-us',
    hreflang: 'en-US',
    lang: 'en-US',
    market: 'US',
    flag: '🇺🇸',
    accent: '#3c3b6e',
    switcherLabel: 'United States',
    magnet: 'door-en-us',
    brandSuffix: 'Bookkeeping',
    pill: 'Coming soon',
    title: 'Bookkeeping for small shops — Coming soon | Mind At Ease Solutions',
    description:
      'Bookkeeping, job costing, and invoicing for small shops and crews — sales tax tracked in the flow, 1099 prep without the scramble. Coming soon — sign up now for pre-launch.',
    h1: 'Bookkeeping that keeps itself <em>caught up</em>.',
    lede:
      'We are finishing a bookkeeping service for small businesses that are tired of the shoebox, ' +
      'the spreadsheet, and the tax-season scramble. It is not open yet — join the pre-launch list ' +
      'and we will email you once when it opens.',
    cards: [
      ...SHARED_CARDS_EN,
      {
        type: 'Tax, in your words',
        h: 'Sales tax, tracked in the flow',
        p: 'Sales tax is tracked on every invoice and job as you work, and 1099 prep stops being a January scramble — the records are already there.',
      },
    ],
    noteTitle: 'Built for how US shops run',
    noteBody:
      'Sole proprietor or a crew of twelve, the face is the one your accountant asks for at year-end: ' +
      'profit &amp; loss, balance sheet, and a cash forecast — kept current while you work, not rebuilt ' +
      'at tax time. The US tax year ends December 31, and books that never fell behind make it a non-event.',
    gate: { ...EN_GATE, blurb: 'Join the United States pre-launch list. One email when bookkeeping opens — plus the free tools as they are ready.' },
    faceNote:
      'You are on the <strong>United States</strong> face of this page — sales-tax wording, US tax ' +
      'calendar. This is the default face. Switch faces any time:',
    footerNote: 'Mind At Ease Solutions · Bookkeeping is coming soon. General information only — not tax advice.',
  },
  {
    queue: 1,
    slug: 'en-gb',
    hreflang: 'en-GB',
    lang: 'en-GB',
    market: 'GB',
    flag: '🇬🇧',
    accent: '#012169',
    switcherLabel: 'United Kingdom',
    magnet: 'door-en-gb',
    brandSuffix: 'Bookkeeping',
    pill: 'Coming soon',
    title: 'Bookkeeping for sole traders & small firms — Coming soon | Mind At Ease Solutions',
    description:
      'Bookkeeping, job costing, and invoicing for UK sole traders and small businesses — VAT tracked as you invoice, records kept the Making Tax Digital way. Coming soon — sign up now for pre-launch.',
    h1: 'Bookkeeping that keeps itself <em>caught up</em>.',
    lede:
      'We are finishing a bookkeeping service for sole traders and small businesses — job costing, ' +
      'invoicing, and real books without the big-suite learning curve. It is not open yet — join the ' +
      'UK pre-launch list and we will email you once when it opens.',
    cards: [
      {
        type: 'Job costing',
        h: 'See what every job actually made',
        p: 'Labour, materials, and margin tracked against each job as you go — not rebuilt from memory at month-end.',
      },
      {
        type: 'Invoicing',
        h: 'Invoices clients can pay from a link',
        p: 'Send the invoice, the client pays from the link, and the payment lands back on the books automatically.',
      },
      {
        type: 'Receipts & bank feeds',
        h: 'Snap receipts; bank activity flows in',
        p: 'Photograph a receipt and the numbers come off it. Bank transactions flow in and get categorised as they arrive.',
      },
      {
        type: 'Tax, in your words',
        h: 'VAT, tracked as you invoice',
        p: 'VAT at 20% is tracked on every invoice and job, so the return reads out of books that are already current — not a quarterly rebuild.',
      },
    ],
    noteTitle: 'Making Tax Digital is widening — be standing ready',
    noteBody:
      'MTD for Income Tax is already live for sole traders and landlords with qualifying income over ' +
      '£50,000. From April 2027 the threshold falls to £30,000, and from April 2028 to £20,000 — each ' +
      'step brings more sole traders into digital record-keeping with quarterly updates to HMRC, ahead ' +
      'of Self Assessment. Books kept in software, updated as you go, are the simple way to be ready ' +
      'before your threshold arrives. Stated plainly: Mind At Ease bookkeeping is in pre-launch and is ' +
      'not yet on HMRC’s recognised-software list; this page is general information, not tax advice.',
    gate: { ...EN_GATE, blurb: 'Join the United Kingdom pre-launch list. One email when bookkeeping opens — plus the free tools as they are ready.' },
    faceNote:
      'You are on the <strong>United Kingdom</strong> face of this page — VAT wording, pounds, the UK ' +
      'tax calendar (year ends 5 April). Switch faces any time:',
    footerNote: 'Mind At Ease Solutions · Bookkeeping is coming soon. General information only — not tax advice.',
  },
  {
    queue: 2,
    slug: 'en-ca',
    hreflang: 'en-CA',
    lang: 'en-CA',
    market: 'CA',
    flag: '🇨🇦',
    accent: '#d80621',
    switcherLabel: 'Canada (English)',
    magnet: 'door-en-ca',
    brandSuffix: 'Bookkeeping',
    pill: 'Coming soon',
    title: 'Bookkeeping for Canadian small businesses — Coming soon | Mind At Ease Solutions',
    description:
      'Bookkeeping, job costing, and invoicing for Canadian small businesses — GST/HST tracked as you invoice, Québec served in French. Coming soon — sign up now for pre-launch.',
    h1: 'Bookkeeping that keeps itself <em>caught up</em>.',
    lede:
      'We are finishing a bookkeeping service for Canadian small businesses — job costing, invoicing, ' +
      'and real books without the big-suite learning curve. It is not open yet — join the Canada ' +
      'pre-launch list and we will email you once when it opens.',
    cards: [
      ...SHARED_CARDS_EN,
      {
        type: 'Tax, in your words',
        h: 'GST/HST, tracked as you invoice',
        p: 'The 5% federal GST and HST in the participating provinces are tracked on every invoice and job; PST and Québec’s QST are handled in the same flow, so filing season reads from books that are already current.',
      },
    ],
    noteTitle: 'From sole proprietor to small corporation',
    noteBody:
      'Whether you file with the CRA as a sole proprietor or run a small corporation with a December 31 ' +
      'year-end, the records stay current as you work — profit &amp; loss, balance sheet, and a cash ' +
      'forecast your accountant can read straight off. In Québec? Our <a href="/fr-ca/">French face</a> ' +
      'carries the same books with TPS/TVQ wording — French is a first-class face here, not an afterthought.',
    gate: { ...EN_GATE, blurb: 'Join the Canada pre-launch list. One email when bookkeeping opens — plus the free tools as they are ready.' },
    faceNote:
      'You are on the <strong>Canada (English)</strong> face of this page — GST/HST wording, the ' +
      'Canadian tax calendar. Switch faces any time:',
    footerNote: 'Mind At Ease Solutions · Bookkeeping is coming soon. General information only — not tax advice.',
  },
  {
    queue: 2,
    slug: 'fr-ca',
    hreflang: 'fr-CA',
    lang: 'fr-CA',
    market: 'CA',
    flag: '🇨🇦',
    accent: '#d80621',
    switcherLabel: 'Canada (Français)',
    magnet: 'door-fr-ca',
    brandSuffix: 'Tenue de livres — Canada (français)',
    pill: 'Bientôt disponible',
    title: 'Tenue de livres pour petites entreprises — Bientôt disponible | Mind At Ease Solutions',
    description:
      'Tenue de livres, coûts par chantier et facturation pour les petites entreprises du Québec — TPS et TVQ suivies à chaque facture. Bientôt disponible — inscrivez-vous dès maintenant au prélancement.',
    h1: 'Une tenue de livres qui se tient <em>à jour</em>, toute seule.',
    lede:
      'Nous terminons un service de tenue de livres pensé pour les petites entreprises et les ' +
      'travailleurs autonomes : coûts par chantier, facturation et de vrais livres, sans la courbe ' +
      'd’apprentissage des grandes suites. Le service n’est pas encore ouvert — inscrivez-vous à la ' +
      'liste de prélancement et nous vous écrirons une seule fois, à l’ouverture.',
    cards: [
      {
        type: 'Coûts par chantier',
        h: 'Voyez ce que chaque chantier a vraiment rapporté',
        p: 'Main-d’œuvre, matériaux et marge suivis chantier par chantier, au fur et à mesure — pas reconstitués de mémoire en fin de mois.',
      },
      {
        type: 'Facturation',
        h: 'Des factures que vos clients paient par lien',
        p: 'Envoyez la facture, le client paie à partir du lien, et le paiement revient tout seul dans vos livres.',
      },
      {
        type: 'Reçus et banque',
        h: 'Photographiez vos reçus; vos opérations entrent',
        p: 'Prenez le reçu en photo et les chiffres s’en extraient. Vos opérations bancaires entrent et se classent au fur et à mesure.',
      },
      {
        type: 'Taxes, dans vos mots',
        h: 'TPS et TVQ suivies à chaque facture',
        p: 'La TPS de 5 % et la TVQ de 9,975 % au Québec sont suivies sur chaque facture et chaque chantier, pour que vos déclarations se lisent à partir de livres déjà à jour.',
      },
    ],
    noteTitle: 'Pensé pour le Québec, en français d’ici',
    noteBody:
      'Cette page est la face française du Canada : les mêmes livres, dans votre langue, avec les mots ' +
      'd’ici — travailleur autonome, l’ARC et Revenu Québec. Au Québec, le français est la langue ' +
      'normale du commerce; nos livres le traitent comme tel dès le départ, pas comme une traduction ' +
      'ajoutée après coup. La plupart des entreprises ferment leur année le 31 décembre — des livres ' +
      'qui ne prennent jamais de retard rendent cette date sans histoire.',
    gate: {
      heading: 'Soyez le premier informé à l’ouverture',
      blurb: 'Rejoignez la liste de prélancement du Canada français. Un seul courriel lorsque le service ouvrira — et les nouveaux outils gratuits, à mesure qu’ils sont prêts.',
      nameLabel: 'Votre nom',
      emailLabel: 'Courriel',
      namePh: 'Marie Tremblay',
      emailPh: 'marie@votreentreprise.ca',
      cta: 'Inscrivez-vous maintenant au prélancement',
      fineprint:
        'Bientôt disponible — aucune date de lancement n’est promise, aucune carte requise, rien à ' +
        'acheter aujourd’hui. Nous vous écrirons une fois, à l’ouverture. Votre courriel reste chez ' +
        'Mind At Ease Solutions et n’est jamais vendu.',
      errMsg: 'Ajoutez votre nom et un courriel valide pour que nous puissions vous joindre au lancement.',
      okMsg: 'Vous êtes sur la liste. Surveillez votre boîte à l’ouverture.',
      dupMsg: 'Vous êtes déjà sur la liste de prélancement pour cette face — c’est noté.',
      failMsg: 'Un problème est survenu en enregistrant cela. Réessayez dans un moment.',
    },
    faceNote:
      'Vous regardez la face <strong>Canada — français</strong> de cette page : mots TPS/TVQ, ' +
      'calendrier fiscal canadien. Changez de face à tout moment :',
    footerNote: 'Mind At Ease Solutions · La tenue de livres arrive bientôt. Information générale seulement — pas un avis fiscal.',
  },
  {
    queue: 3,
    slug: 'en-ie',
    hreflang: 'en-IE',
    lang: 'en-IE',
    market: 'IE',
    flag: '🇮🇪',
    accent: '#169b62',
    switcherLabel: 'Ireland',
    magnet: 'door-en-ie',
    brandSuffix: 'Bookkeeping',
    pill: 'Coming soon',
    title: 'Bookkeeping for Irish sole traders & small companies — Coming soon | Mind At Ease Solutions',
    description:
      'Bookkeeping, job costing, and invoicing for Irish sole traders and small companies — VAT tracked as you invoice, records in the shape Revenue expects. Coming soon — sign up now for pre-launch.',
    h1: 'Bookkeeping that keeps itself <em>caught up</em>.',
    lede:
      'We are finishing a bookkeeping service for Irish sole traders and small companies — job costing, ' +
      'invoicing, and real books without the big-suite learning curve. It is not open yet — join the ' +
      'Ireland pre-launch list and we will email you once when it opens.',
    cards: [
      ...SHARED_CARDS_EN,
      {
        type: 'Tax, in your words',
        h: 'VAT, tracked as you invoice',
        p: 'VAT at 23% is tracked on every invoice and job, so your records sit in the shape Revenue and your accountant expect — kept current as you work.',
      },
    ],
    noteTitle: 'Records Revenue can read, all year round',
    noteBody:
      'Returns filed through the Revenue Online Service read best from books that never fell behind. ' +
      'Kept current as you go, your profit &amp; loss, balance sheet, and cash forecast are simply there ' +
      'when your accountant asks — for sole traders and small limited companies alike.',
    gate: { ...EN_GATE, blurb: 'Join the Ireland pre-launch list. One email when bookkeeping opens — plus the free tools as they are ready.' },
    faceNote:
      'You are on the <strong>Ireland</strong> face of this page — VAT wording, euro, the Irish tax ' +
      'calendar. Switch faces any time:',
    footerNote: 'Mind At Ease Solutions · Bookkeeping is coming soon. General information only — not tax advice.',
  },
  {
    queue: 4,
    slug: 'en-au',
    hreflang: 'en-AU',
    lang: 'en-AU',
    market: 'AU',
    flag: '🇦🇺',
    accent: '#00843d',
    switcherLabel: 'Australia',
    magnet: 'door-en-au',
    brandSuffix: 'Bookkeeping',
    pill: 'Coming soon',
    title: 'Job costing & bookkeeping for Australian small business — Coming soon | Mind At Ease Solutions',
    description:
      'Bookkeeping built around the job for Australian small businesses — GST tracked for your BAS, job costing that shows what every job actually made. Coming soon — sign up now for pre-launch.',
    h1: 'Job costing and books that keep themselves <em>caught up</em>.',
    lede:
      'We are finishing a bookkeeping service built around the job: see what every job actually made — ' +
      'labour, materials, and margin — while the books keep themselves current behind it. It is not ' +
      'open yet — join the Australia pre-launch list and we will email you once when it opens.',
    cards: [
      {
        type: 'Job costing — the wedge',
        h: 'See what every job actually made',
        p: 'Labour, materials, and margin tracked against each job as you go. Most bookkeeping software treats the job as an afterthought; here it is the organising idea.',
      },
      {
        type: 'Invoicing',
        h: 'Invoices clients can pay from a link',
        p: 'Send the invoice, the client pays from the link, and the payment lands back on the books automatically.',
      },
      {
        type: 'Receipts & bank feeds',
        h: 'Snap receipts; bank activity flows in',
        p: 'Photograph a receipt and the numbers come off it. Bank transactions flow in and get categorised as they arrive.',
      },
      {
        type: 'Tax, in your words',
        h: 'GST and your BAS, handled in the flow',
        p: 'GST at 10% is tracked on every invoice and job, so your quarterly BAS reads from books that are already current. Wages and superannuation are tracked in the same flow.',
      },
    ],
    noteTitle: 'Ready for 30 June, every year',
    noteBody:
      'The Australian financial year ends 30 June, and Single Touch Payroll means wages are reported ' +
      'as you pay them. Books that stay current as you work make both a non-event — for sole traders ' +
      'and small companies alike, your BAS and your year-end read straight off records that never fell behind.',
    gate: { ...EN_GATE, blurb: 'Join the Australia pre-launch list. One email when bookkeeping opens — plus the free tools as they are ready.' },
    faceNote:
      'You are on the <strong>Australia</strong> face of this page — GST and BAS wording, the ' +
      '30 June year-end. Switch faces any time:',
    footerNote: 'Mind At Ease Solutions · Bookkeeping is coming soon. General information only — not tax advice.',
  },
  {
    queue: 5,
    slug: 'en-nz',
    hreflang: 'en-NZ',
    lang: 'en-NZ',
    market: 'NZ',
    flag: '🇳🇿',
    accent: '#00247d',
    switcherLabel: 'New Zealand',
    magnet: 'door-en-nz',
    brandSuffix: 'Bookkeeping',
    pill: 'Coming soon',
    title: 'Job costing & bookkeeping for NZ small business — Coming soon | Mind At Ease Solutions',
    description:
      'Bookkeeping built around the job for New Zealand small businesses — GST tracked as you invoice, job costing that shows what every job actually made. Coming soon — sign up now for pre-launch.',
    h1: 'Job costing and books that keep themselves <em>caught up</em>.',
    lede:
      'We are finishing a bookkeeping service built around the job: see what every job actually made — ' +
      'labour, materials, and margin — while the books keep themselves current behind it. It is not ' +
      'open yet — join the New Zealand pre-launch list and we will email you once when it opens.',
    cards: [
      {
        type: 'Job costing — the wedge',
        h: 'See what every job actually made',
        p: 'Labour, materials, and margin tracked against each job as you go. Most bookkeeping software treats the job as an afterthought; here it is the organising idea.',
      },
      {
        type: 'Invoicing',
        h: 'Invoices clients can pay from a link',
        p: 'Send the invoice, the client pays from the link, and the payment lands back on the books automatically.',
      },
      {
        type: 'Receipts & bank feeds',
        h: 'Snap receipts; bank activity flows in',
        p: 'Photograph a receipt and the numbers come off it. Bank transactions flow in and get categorised as they arrive.',
      },
      {
        type: 'Tax, in your words',
        h: 'GST, tracked as you invoice',
        p: 'GST at 15% is tracked on every invoice and job, so your return to Inland Revenue reads from books that are already current.',
      },
    ],
    noteTitle: 'Ready for 31 March, every year',
    noteBody:
      'The tax year ends 31 March for most New Zealand businesses. Books that stay current as you work ' +
      'make year-end a non-event — for sole traders and small companies alike, your GST returns and ' +
      'your annual accounts read straight off records that never fell behind.',
    gate: { ...EN_GATE, blurb: 'Join the New Zealand pre-launch list. One email when bookkeeping opens — plus the free tools as they are ready.' },
    faceNote:
      'You are on the <strong>New Zealand</strong> face of this page — GST wording, the 31 March ' +
      'year-end. Switch faces any time:',
    footerNote: 'Mind At Ease Solutions · Bookkeeping is coming soon. General information only — not tax advice.',
  },
];

// The default face (x-default target + the market-face law's fallback).
export const DEFAULT_FACE = FACES.find((f) => f.slug === 'en-us');
