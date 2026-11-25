import { screen } from '@testing-library/react-native';

import { WORD_STATES } from '@/core/learning';

import { renderThemed, schemes } from './render-themed';
import { StateBadge } from './state-badge';

const names = { new: 'Nueva', learning: 'Aprendiendo', familiar: 'Familiar', mastered: 'Dominada' } as const;

describe('StateBadge', () => {
  it.each(schemes.flatMap((scheme) => WORD_STATES.map((state) => [scheme, state] as const)))(
    'names the state next to its star (%s, %s)',
    async (scheme, state) => {
      await renderThemed(<StateBadge state={state} />, scheme);
      expect(screen.getByText(names[state])).toBeOnTheScreen();
    },
  );
});
