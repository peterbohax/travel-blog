export const langs = ['en', 'hu'] as const;
export type Lang = (typeof langs)[number];

export const ui = {
  en: {
    siteTitle: 'Péter Bohács',
    tagline: 'Working remotely, slowly. A few notes and a lot of photos.',
    home: 'Blog',
    noStories: 'No posts yet.',
    nights: (n: number) => `${n} ${n === 1 ? 'night' : 'nights'}`,
    now: 'now',
    dayTrip: 'day trip',
    back: 'All stories',
    draft: 'draft',
    other: 'Magyarul',
    routeLink: 'Route',
  },
  hu: {
    siteTitle: 'Bohács Péter',
    tagline: 'Távmunka, lassú utazás. Pár jegyzet és sok fotó.',
    home: 'Blog',
    noStories: 'Még nincs bejegyzés.',
    nights: (n: number) => `${n} éj`,
    now: 'most',
    dayTrip: 'egynapos kirándulás',
    back: 'Összes történet',
    draft: 'piszkozat',
    other: 'English',
    routeLink: 'Útvonal',
  },
} as const;

export const otherLang = (lang: Lang): Lang => (lang === 'en' ? 'hu' : 'en');
export const countryName = (cc: string, lang: Lang) => (cc ? new Intl.DisplayNames([lang], { type: 'region' }).of(cc) ?? cc : '');
