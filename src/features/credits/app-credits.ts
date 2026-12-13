// What the app itself ships that is not part of a word pack. Keep in step with content/LICENSES.md (Other assets).
// Names and copyright lines are legal text, shown as written and never translated.

export interface FontCredit {
  name: string;
  copyright: string;
  license: string;
  url: string;
}

export const FONT_CREDITS: readonly FontCredit[] = [
  {
    name: 'Bricolage Grotesque',
    copyright: 'Copyright 2022 The Bricolage Grotesque Project Authors',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/ateliertriay/bricolage',
  },
  {
    name: 'Figtree',
    copyright: 'Copyright 2022 The Figtree Project Authors',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/erikdkennedy/figtree',
  },
  {
    name: 'Nunito',
    copyright: 'Copyright 2014 The Nunito Project Authors',
    license: 'SIL Open Font License 1.1',
    url: 'https://github.com/googlefonts/nunito',
  },
];

/** Where each license a pack or font may name can be read. A license not listed here shows without a link. */
const LICENSE_PAGES: Readonly<Record<string, string>> = {
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
  'CC BY 2.0 FR': 'https://creativecommons.org/licenses/by/2.0/fr/',
  'CC0-1.0': 'https://creativecommons.org/publicdomain/zero/1.0/',
  'Apache-2.0': 'https://www.apache.org/licenses/LICENSE-2.0',
  'SIL Open Font License 1.1': 'https://openfontlicense.org',
};

export const licensePage = (license: string): string | undefined => LICENSE_PAGES[license];

/** Whether a license asks that what is built from the work is shared under it too. */
export const isShareAlike = (license: string): boolean => license.includes('BY-SA');
