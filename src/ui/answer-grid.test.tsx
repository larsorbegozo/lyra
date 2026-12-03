import { screen } from '@testing-library/react-native';
import * as ReactNative from 'react-native';

import { AnswerGrid } from './answer-grid';
import { AnswerTile } from './answer-tile';
import { renderThemed } from './render-themed';

const words = ['uno', 'dos', 'tres', 'cuatro'];

async function renderAt(fontScale: number, texts = words) {
  jest.spyOn(ReactNative.Dimensions, 'get').mockReturnValue({ width: 384, height: 854, scale: 3, fontScale });
  await renderThemed(
    <AnswerGrid>
      {texts.map((text) => (
        <AnswerTile key={text} text={text} state="idle" onPress={() => {}} />
      ))}
    </AnswerGrid>,
  );
}

describe('AnswerGrid', () => {
  afterEach(() => jest.restoreAllMocks());

  it('lays four tiles out in two rows', async () => {
    await renderAt(1);
    expect(screen.getAllByTestId('answer-row')).toHaveLength(2);
    expect(screen.getAllByRole('button')).toHaveLength(4);
  });

  it('keeps a third tile in its own row', async () => {
    await renderAt(1, words.slice(0, 3));
    expect(screen.getAllByTestId('answer-row')).toHaveLength(2);
    expect(screen.getAllByRole('button')).toHaveLength(3);
  });

  it('puts one tile under the other with large text', async () => {
    await renderAt(1.3);
    expect(screen.getAllByTestId('answer-row')).toHaveLength(4);
  });
});
