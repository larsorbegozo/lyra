import { homeArt } from '@/ui/home-art';

/**
 * The tab bar's destinations in order (design/DESIGN.md §13), Inicio in the middle. `route` is the file's name in
 * `app/(tabs)`. A `soon` tab's feature is not built yet: it looks locked and opens a "Pronto" screen. Building the feature
 * removes the flag.
 */
export const TABS = [
  { route: 'words', label: 'tabs.words', icon: homeArt.navWords, soon: false },
  { route: 'quests', label: 'tabs.quests', icon: homeArt.navMissions, soon: false },
  { route: 'index', label: 'tabs.home', icon: homeArt.navHome, soon: false },
  { route: 'leagues', label: 'tabs.leagues', icon: homeArt.navLeagues, soon: true },
  { route: 'community', label: 'tabs.community', icon: homeArt.navCommunity, soon: true },
] as const;
