export type LegalConfig = Record<string, string | number>;

/** Replaces every {{name}} with its value; a name with no value throws. */
export function fill(text: string, values: LegalConfig, where: string): string;
/** The pages of the site, as file name to HTML. */
export function renderSite(input: { config: LegalConfig; template: string; pages: Record<string, string> }): Record<string, string>;
/** Reads the legal folder: its config, template, pages and stylesheet. */
export function readLegalFolder(folder: string): {
  config: LegalConfig;
  template: string;
  css: string;
  pages: Record<string, string>;
};
