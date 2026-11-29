/** A line may end or start here without splitting a word. Chinese and Japanese break between any two characters. */
const BREAKABLE = /[\s/\-()\u3040-\u30ff\u3400-\u9fff\uf900-\ufaff]/;

/** Whether a text layout split a word across two lines, which happens when a word is wider than its box. */
export const splitsAWord = (lines: readonly { text: string }[]): boolean =>
  lines.slice(1).some((next, index) => {
    const end = lines[index].text.slice(-1);
    const start = next.text.slice(0, 1);
    return end !== '' && start !== '' && !BREAKABLE.test(end) && !BREAKABLE.test(start);
  });
