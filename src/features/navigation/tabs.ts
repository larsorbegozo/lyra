import type { IconName } from '@/ui/icon';

/**
 * The tab bar's destinations in order (design/DESIGN.md §13). `route` is the file's name in `app/(tabs)`. A `soon` tab's
 * feature is not built yet: it looks locked and opens a "Pronto" screen. Building the feature removes the flag. The
 * `raised` tab is Inicio, in the middle, in a circle that stands out of the pill.
 */
export const TABS = [
  { route: 'words', label: 'tabs.words', icon: 'book', soon: false, raised: false },
  { route: 'quests', label: 'tabs.quests', icon: 'target', soon: false, raised: false },
  { route: 'index', label: 'tabs.home', icon: 'home', soon: false, raised: true },
  { route: 'leagues', label: 'tabs.leagues', icon: 'trophy', soon: true, raised: false },
  { route: 'community', label: 'tabs.community', icon: 'people', soon: true, raised: false },
] as const satisfies readonly { route: string; label: string; icon: IconName; soon: boolean; raised: boolean }[];
