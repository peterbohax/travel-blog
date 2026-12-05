export const langs = ['en', 'hu'] as const;
export type Lang = (typeof langs)[number];

export const ui = {
  en: {
    siteTitle: 'Péter Bohács',
    tagline: 'Working remotely, slowly. A few notes and a lot of photos.',
    stories: 'Stories',
    noStories: 'The first stories are on their way.',
    route: 'The route so far',
    nights: (n: number) => `${n} ${n === 1 ? 'night' : 'nights'}`,
    now: 'now',
    back: 'All stories',
    draft: 'draft',
    other: 'Magyarul',
    footer: 'Written somewhere between two flights.',
  },
  hu: {
    siteTitle: 'Bohács Péter',
    tagline: 'Távmunka, lassú utazás. Pár jegyzet és sok fotó.',
    stories: 'Történetek',
    noStories: 'Az első történetek hamarosan jönnek.',
    route: 'Az eddigi útvonal',
    nights: (n: number) => `${n} éj`,
    now: 'most',
    back: 'Összes történet',
    draft: 'piszkozat',
    other: 'English',
    footer: 'Valahol két járat között írva.',
  },
} as const;

export const otherLang = (lang: Lang): Lang => (lang === 'en' ? 'hu' : 'en');
export const countryName = (cc: string, lang: Lang) => new Intl.DisplayNames([lang], { type: 'region' }).of(cc) ?? cc;
