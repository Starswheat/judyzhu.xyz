// Every word and link on the site lives here. Change copy in this file, not in components.
import garden from './assets/paintings/garden-by-water-scan.jpg';
import fish from './assets/paintings/betta-fish-scan.jpg';
import lagoon from './assets/paintings/palm-lagoon-scan.jpg';
import sunflower from './assets/paintings/sunflower-blue-scan.jpg';
import balloons from './assets/paintings/balloon-sky-scan.jpg';
import horse from './assets/paintings/white-horse-scan.jpg';
import pink from './assets/paintings/pink-currents-scan.jpg';
import metaLogo from './assets/organizations/meta.svg';
import tiveLogo from './assets/organizations/tive.svg';
import elcLogo from './assets/organizations/estee-lauder-companies.png';
import huataiLogo from './assets/organizations/huatai-international.png';
import avexLogo from './assets/organizations/avex.png';
import boschLogo from './assets/organizations/bosch.svg';
import casLogo from './assets/organizations/chinese-academy-of-sciences.png';

export const site = {
  name: 'Judy Xingying Zhu',
  nameZh: '朱星颖',
  homeTitle: 'Things',
  intro: 'Hi :) Judy is now at Meta',
  source: 'https://github.com/Starswheat/judyzhu.xyz',
};

export const appearance = {
  switchToDay: 'Switch to day mode',
  switchToDark: 'Switch to dark mode',
};

export const designSystem = {
  title: 'Design system',
  headings: { color: 'Color', type: 'Type', space: 'Space', rules: 'Rules' },
  columns: { swatch: 'Swatch', name: 'Name and token', token: 'Token', value: 'Value', sample: 'Sample', size: 'Size' },
  colors: [
    ['Page', '--color-page'],
    ['Surface', '--color-surface'],
    ['Raised', '--color-raised'],
    ['Line', '--color-line'],
    ['Text', '--color-ink'],
    ['Muted', '--color-muted'],
    ['Osmanthus', '--color-accent'],
    ['Scrim', '--color-scrim'],
  ],
  type: [['Title', '--text-title', 600], ['Body', '--text-body', 400], ['Small', '--text-small', 400]],
  rules: [
    'Dark by default. Day mode is an explicit choice, remembered on this device.',
    'One gold mark per screen.',
    'Sentence case.',
    'No taglines, helper text or secondary labels. If a screen needs one, change the layout.',
    'Every colour, size and space comes from a token.',
  ],
  source: 'Source on GitHub',
} as const;

export const elsewhere = [
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/xingyzhu/' },
  { label: 'GitHub', href: 'https://github.com/Starswheat' },
  { label: 'Substack', href: 'https://xingyzhu.substack.com/' },
];

export const projects = [
  { id: 'bakery', title: 'Bakery', href: '/bakery.html', source: 'https://github.com/Starswheat/bakery.judyzhu.xyz' },
  { id: 'wishlist', title: 'Wishlist', href: import.meta.env.DEV ? 'http://127.0.0.1:4174/' : 'https://wishlist.judyzhu.xyz/', source: 'https://github.com/Starswheat/wishlist.judyzhu.xyz' },
  { id: 'loop', title: 'Loop', href: '/loop/', source: 'https://github.com/Starswheat/judyzhu.xyz/tree/main/src/audio' },
  { id: 'cognition', title: 'Cognition Lab', href: '/cognition-lab/', source: 'https://github.com/Starswheat/cognition-lab' },
] as const;

export const projectLinks = { source: 'Source on GitHub' };

export const loop = {
  title: 'Eight beats of click, hum, crackle and silence.',
  score: 'An editable eight-beat loop, starting at the top and running clockwise',
  play: 'Play',
  pause: 'Pause',
  starting: 'Starting…',
  reset: 'Reset',
  tempo: 'Tempo',
  bpm: 'BPM',
  beat: 'Beat',
  edit: 'Edit beat',
  close: 'Close sound choices',
  source: 'Source on GitHub',
  sourceUrl: 'https://github.com/Starswheat/judyzhu.xyz/tree/main/src/audio',
  audioError: 'Sound could not start. Press Play to try again.',
  sounds: { click: 'Click', hum: 'Hum', crackle: 'Crackle', silence: 'Silence' },
} as const;

export const paintings = [
  { title: 'Garden by water', image: garden, alt: 'Oil painting of red roofed houses, flowers, and islands beside blue water' },
  { title: 'Betta fish', image: fish, alt: 'A pale betta fish with flowing lavender, blue, and yellow fins on a dark canvas' },
  { title: 'Palm lagoon', image: lagoon, alt: 'The bow of a boat facing palms reflected in still water at sunset' },
  { title: 'Sunflower on blue', image: sunflower, alt: 'A yellow sunflower painted against a bright blue background' },
  { title: 'Balloon sky', image: balloons, alt: 'Colorful hot air balloons and two figures beneath a pink sky' },
  { title: 'White horse', image: horse, alt: 'A white horse with a flowing red and yellow mane against an orange-red background' },
  { title: 'Pink currents', image: pink, alt: 'Sweeping loops of pink paint across the lower part of a deep burgundy canvas' },
];

export const about = {
  intro: 'I’m a data engineer at Meta in Menlo Park. I graduated from UCLA in 2025 with a degree in Data Theory.',
  experience: 'Before Meta, I evaluated the safety of AI agents at a startup called Tive. I’ve also worked in marketing at Estée Lauder, automated manufacturing data workflows at Bosch, and handled music licensing at Avex. My first love was neuroscience. In high school, I studied autism at the Chinese Academy of Sciences. I later traded the lab for investment banking. Over two consecutive summers at Huatai International in Hong Kong, I learned about cross-border deals involving two currencies.',
  personal: [
    'Raised in Suzhou, China, and San Jose, California, I’ve been flying internationally in economy since I was twelve, long enough that I’m pretty sure I’ve evolved past jet lag. I speak Mandarin, Shanghainese, Japanese, and English.',
    'I love chic designs, though my mind still lingers in a 16th-century Suzhou garden, and my palate is shaped by the same forces: terroir and the seasons. Somehow I’m in Beli’s top 1% worldwide. I took a baking course at Le Cordon Bleu, then burned it all off at HYROX Singles.',
  ],
};

export const reading = [
  { title: 'The Emperor of Gladness', author: 'Ocean Vuong' },
  { title: 'Dreams', author: 'C. G. Jung' },
  { title: 'The Future Perfect', author: 'Cay Kim' },
];

export const organizationRotation = {
  label: 'Organizations I’ve worked with',
  pause: 'Pause logo rotation',
  resume: 'Resume logo rotation',
  organizations: [
    { name: 'Meta', logo: metaLogo, style: 'meta', href: 'https://www.meta.com/about/' },
    { name: 'Tive', logo: tiveLogo, style: 'tive', href: 'https://tive.ai/' },
    { name: 'Estée Lauder Companies', logo: elcLogo, style: 'elc', href: 'https://www.elcompanies.com/en/' },
    { name: 'Huatai International', logo: huataiLogo, style: 'huatai', href: 'https://www.htsc.com.hk/en' },
    { name: 'Avex Music Group', logo: avexLogo, style: 'avex', href: 'https://avex.com/us/amg' },
    { name: 'Bosch', logo: boschLogo, style: 'bosch', href: 'https://www.bosch.com/' },
    { name: 'Chinese Academy of Sciences', logo: casLogo, style: 'cas', href: 'http://english.cebsit.cas.cn/' },
  ],
};
