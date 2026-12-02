import { base64ToBytes, bytesToBase64 } from './base64';

describe('base64', () => {
  it('turns bytes into text and back, whatever they are', () => {
    const bytes = Uint8Array.from({ length: 256 }, (_, i) => i);
    expect([...base64ToBytes(bytesToBase64(bytes))]).toEqual([...bytes]);
  });

  it('handles a photo longer than one step', () => {
    const bytes = Uint8Array.from({ length: 100_000 }, (_, i) => (i * 7) % 256);
    expect(base64ToBytes(bytesToBase64(bytes))).toEqual(bytes);
  });

  it('reads known text', () => {
    expect([...base64ToBytes('THlyYQ==')]).toEqual([...'Lyra'].map((c) => c.charCodeAt(0)));
    expect(bytesToBase64(new Uint8Array())).toBe('');
  });
});
