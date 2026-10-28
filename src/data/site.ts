import type { Locale } from '../lib/content';

export const routes = {
  en: {
    home: '/',
    products: '/products',
    about: '/about-us',
    contact: '/contactus',
    privacy: '/privacy',
    protection: '/protection',
    imprint: '/imprint',
  },
  de: {
    home: '/de',
    products: '/de/products',
    about: '/de/about-us',
    contact: '/de/contactus',
    privacy: '/de/privacy',
    protection: '/de/protection',
    imprint: '/de/impressum',
  },
} as const;

export const copy = {
  en: {
    nav: { home: 'Home', products: 'Products', about: 'About us', contact: 'Contact' },
    footer: {
      strapline: 'Connecting products with the people who need them.',
      explore: 'Explore',
      contact: 'Get in touch',
      legal: 'Legal',
      privacy: 'Privacy',
      protection: 'Data protection',
      imprint: 'Imprint',
      rights: 'All rights reserved.',
    },
    cta: 'Talk to our team',
    contactShort: 'Contact us',
    categories: [
      { number: '01', slug: 'sports-fitness', title: 'Sports & fitness', description: 'Training equipment and products for active lives.' },
      { number: '02', slug: 'outdoor', title: 'Outdoor', description: 'Thoughtful essentials for open-air adventures and travel.' },
      { number: '03', slug: 'hunting', title: 'Hunting', description: 'Purpose-built equipment for the field.' },
      { number: '04', slug: 'caravans', title: 'Caravans & motorhomes', description: 'Caravans and motorhomes for life on the move.' },
    ],
  },
  de: {
    nav: { home: 'Startseite', products: 'Produkte', about: 'Über uns', contact: 'Kontakt' },
    footer: {
      strapline: 'Wir bringen Produkte zu den Menschen, die sie brauchen.',
      explore: 'Entdecken',
      contact: 'Kontakt aufnehmen',
      legal: 'Rechtliches',
      privacy: 'Datenschutz',
      protection: 'Datenschutzrechte',
      imprint: 'Impressum',
      rights: 'Alle Rechte vorbehalten.',
    },
    cta: 'Sprechen Sie mit unserem Team',
    contactShort: 'Kontakt',
    categories: [
      { number: '01', slug: 'sports-fitness', title: 'Sport & Fitness', description: 'Trainingsausrüstung und Produkte für einen aktiven Alltag.' },
      { number: '02', slug: 'outdoor', title: 'Outdoor', description: 'Durchdachte Ausrüstung für Abenteuer im Freien und unterwegs.' },
      { number: '03', slug: 'hunting', title: 'Jagd', description: 'Zweckmäßige Ausrüstung für den Einsatz im Revier.' },
      { number: '04', slug: 'caravans', title: 'Wohnmobile & Caravans', description: 'Wohnmobile und Caravans für das Leben unterwegs.' },
    ],
  },
} satisfies Record<Locale, unknown>;

export function getRoute(locale: Locale, route: keyof (typeof routes)['en']): string {
  return routes[locale][route];
}
