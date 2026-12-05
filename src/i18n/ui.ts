export const langs = ['en', 'hu'] as const;
export type Lang = (typeof langs)[number];

export const ui = {
  en: {
    siteTitle: 'Péter on the road',
    tagline: 'Working remotely, slowly. A few notes and a lot of photos.',
    stories: 'Stories',
    noStories: 'The first stories are on their way.',
    route: 'The route so far',
    days: (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`,
    back: 'All stories',
    draft: 'draft',
    other: 'Magyarul',
    footer: 'Written somewhere between two flights.',
  },
  hu: {
    siteTitle: 'Péter úton',
    tagline: 'Távmunka, lassú utazás. Pár jegyzet és sok fotó.',
    stories: 'Történetek',
    noStories: 'Az első történetek hamarosan jönnek.',
    route: 'Az eddigi útvonal',
    days: (n: number) => `${n} nap`,
    back: 'Összes történet',
    draft: 'piszkozat',
    other: 'English',
    footer: 'Valahol két járat között írva.',
  },
} as const;

export const otherLang = (lang: Lang): Lang => (lang === 'en' ? 'hu' : 'en');
export const countryName = (cc: string, lang: Lang) => new Intl.DisplayNames([lang], { type: 'region' }).of(cc) ?? cc;
