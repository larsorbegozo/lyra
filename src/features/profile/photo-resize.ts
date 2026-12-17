import { ImageFormat, Skia } from '@shopify/react-native-skia';

/** The side, in pixels, a profile photo is kept at: sharp at the largest avatar (96dp), a few kilobytes. */
export const PHOTO_SIDE = 256;
const QUALITY = 80;

type Box = { x: number; y: number; width: number; height: number };

/** Reads a picture, draws the part of it that `plan` picks at the size `plan` gives, and encodes that as a JPEG in base64. */
async function jpegFromUri(uri: string, plan: (width: number, height: number) => { from: Box; width: number; height: number }): Promise<string> {
  const image = Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(uri));
  if (image === null) throw new Error('The chosen picture could not be read.');
  const { from, width, height } = plan(image.width(), image.height());
  const surface = Skia.Surface.MakeOffscreen(width, height);
  if (surface === null) throw new Error('The phone could not make a surface to scale the picture on.');
  surface
    .getCanvas()
    .drawImageRect(image, Skia.XYWHRect(from.x, from.y, from.width, from.height), Skia.XYWHRect(0, 0, width, height), Skia.Paint());
  surface.flush();
  return surface.makeImageSnapshot().encodeToBase64(ImageFormat.JPEG, QUALITY);
}

/**
 * The largest centered square of a picture the learner chose, at `PHOTO_SIDE`. What the picker returns can be many
 * megapixels; only this small square is kept on the phone and sent to the account. Skia does it, so no image library is
 * needed.
 */
export const squarePhotoFromUri = (uri: string): Promise<string> =>
  jpegFromUri(uri, (width, height) => {
    const side = Math.min(width, height);
    return { from: { x: (width - side) / 2, y: (height - side) / 2, width: side, height: side }, width: PHOTO_SIDE, height: PHOTO_SIDE };
  });

/** The long side, in pixels, a card's picture is kept at: sharp on a phone's width, well under the server's 1 MB. */
const CARD_PICTURE_SIDE = 640;

/** As `squarePhotoFromUri`, for a card of the learner's own deck: the whole picture, scaled down to fit. */
export const cardPictureFromUri = (uri: string): Promise<string> =>
  jpegFromUri(uri, (width, height) => {
    const scale = Math.min(1, CARD_PICTURE_SIDE / Math.max(width, height));
    return { from: { x: 0, y: 0, width, height }, width: Math.round(width * scale), height: Math.round(height * scale) };
  });
