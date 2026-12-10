export type LegalConfig = Record<string, string | number | string[]>;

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
/** Reads one translation of the site from `legal/<code>/`; its config is the base config with its own values on top. */
export function readTranslation(
  folder: string,
  code: string,
  baseConfig: LegalConfig,
): { config: LegalConfig; template: string; pages: Record<string, string> };
