import { ImageFormat, Skia } from '@shopify/react-native-skia';

/** The side, in pixels, a profile photo is kept at: sharp at the largest avatar (96dp), a few kilobytes. */
export const PHOTO_SIDE = 256;
const QUALITY = 80;

/**
 * Reads a picture the learner chose, cuts the largest centered square out of it, scales it to `PHOTO_SIDE` and encodes it
 * as a JPEG in base64. What the picker returns can be many megapixels; only this small square is kept on the phone and
 * sent to the account. Skia does it, so no image library is needed.
 */
export async function squarePhotoFromUri(uri: string): Promise<string> {
  const image = Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(uri));
  if (image === null) throw new Error('The chosen picture could not be read.');
  const surface = Skia.Surface.MakeOffscreen(PHOTO_SIDE, PHOTO_SIDE);
  if (surface === null) throw new Error('The phone could not make a surface to scale the picture on.');
  const side = Math.min(image.width(), image.height());
  surface
    .getCanvas()
    .drawImageRect(
      image,
      Skia.XYWHRect((image.width() - side) / 2, (image.height() - side) / 2, side, side),
      Skia.XYWHRect(0, 0, PHOTO_SIDE, PHOTO_SIDE),
      Skia.Paint(),
    );
  surface.flush();
  return surface.makeImageSnapshot().encodeToBase64(ImageFormat.JPEG, QUALITY);
}
