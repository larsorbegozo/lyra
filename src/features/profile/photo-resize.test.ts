import { squarePhotoFromUri } from './photo-resize';

const mockDraw = jest.fn();
let mockImage: { width: () => number; height: () => number } | null;
let mockSurface: unknown;

jest.mock('@shopify/react-native-skia', () => ({
  ImageFormat: { JPEG: 3 },
  Skia: {
    Data: { fromURI: async (uri: string) => ({ uri }) },
    Image: { MakeImageFromEncoded: () => mockImage },
    XYWHRect: (x: number, y: number, width: number, height: number) => ({ x, y, width, height }),
    Paint: () => ({}),
    Surface: { MakeOffscreen: () => mockSurface },
  },
}));

const surface = () => ({
  getCanvas: () => ({ drawImageRect: mockDraw }),
  flush: jest.fn(),
  makeImageSnapshot: () => ({ encodeToBase64: (format: number, quality: number) => `jpeg:${format}:${quality}` }),
});

describe('squarePhotoFromUri', () => {
  beforeEach(() => {
    mockDraw.mockClear();
    mockSurface = surface();
  });

  it('cuts the largest centered square out of a wide picture and scales it to 256', async () => {
    mockImage = { width: () => 400, height: () => 200 };
    expect(await squarePhotoFromUri('file:///a.jpg')).toBe('jpeg:3:80');
    const [, source, destination] = mockDraw.mock.calls[0] as unknown[];
    expect(source).toEqual({ x: 100, y: 0, width: 200, height: 200 });
    expect(destination).toEqual({ x: 0, y: 0, width: 256, height: 256 });
  });

  it('cuts it from the middle of a tall picture too', async () => {
    mockImage = { width: () => 300, height: () => 900 };
    await squarePhotoFromUri('file:///b.jpg');
    expect(mockDraw.mock.calls[0]?.[1]).toEqual({ x: 0, y: 300, width: 300, height: 300 });
  });

  it('says so when the picture cannot be read or there is nowhere to draw it', async () => {
    mockImage = null;
    await expect(squarePhotoFromUri('file:///c.jpg')).rejects.toThrow('could not be read');
    mockImage = { width: () => 10, height: () => 10 };
    mockSurface = null;
    await expect(squarePhotoFromUri('file:///d.jpg')).rejects.toThrow('surface');
  });
});
