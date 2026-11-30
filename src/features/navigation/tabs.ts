import type { IconName } from '@/ui/icon';

/**
 * The tab bar's destinations in order (design/DESIGN.md §13). `route` is the file's name in `app/(tabs)`. A `soon` tab's
 * feature is not built yet: it looks locked and opens a "Pronto" screen. Building the feature removes the flag. A `night`
 * tab's screen is a night screen (§2), and the bar is night over it. The `raised` tab is Inicio, in the middle, in a circle that stands out
 * of the pill.
 */
export const TABS = [
  { route: 'words', label: 'tabs.words', icon: 'book', soon: false, night: false, raised: false },
  { route: 'quests', label: 'tabs.quests', icon: 'target', soon: false, night: false, raised: false },
  { route: 'index', label: 'tabs.home', icon: 'home', soon: false, night: true, raised: true },
  { route: 'leagues', label: 'tabs.leagues', icon: 'trophy', soon: true, night: false, raised: false },
  { route: 'community', label: 'tabs.community', icon: 'people', soon: true, night: false, raised: false },
] as const satisfies readonly { route: string; label: string; icon: IconName; soon: boolean; night: boolean; raised: boolean }[];
