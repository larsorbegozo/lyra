import { View } from 'react-native';

import { Icon } from './icon';
import type { IconName } from './icon';
import { useTheme } from './theme';
import type { CategoryColorKey } from './theme';

/**
 * The 32dp tile at the start of a row in Perfil (design/DESIGN.md §14 Profile): an icon in `onTile` on a category `tile`
 * tone. Decoration only: the tone never means anything, and the row's words carry the meaning.
 */
export function IconTile({ icon, tone }: { icon: IconName; tone: CategoryColorKey }) {
  const { colors, category, radius, size } = useTheme();
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size.iconLg,
        height: size.iconLg,
        borderRadius: radius.md,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: category[tone].tile,
      }}
    >
      <Icon name={icon} color={colors.onTile} size={size.iconSm} />
    </View>
  );
}
