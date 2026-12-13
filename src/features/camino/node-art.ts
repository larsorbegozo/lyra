import { useImage } from '@shopify/react-native-skia';
import { useMemo } from 'react';

import amberHalo from '../../../assets/home/effects/amber-halo.png';
import violetHalo from '../../../assets/home/effects/violet-halo.png';
import available from '../../../assets/home/lessons/available.png';
import check from '../../../assets/home/lessons/check.png';
import current from '../../../assets/home/lessons/current.png';
import lock from '../../../assets/home/lessons/lock.png';
import locked from '../../../assets/home/lessons/locked.png';

/**
 * The pixel art of the path's nodes, decoded once for the whole list; null until all of it is read. The list waits for it:
 * slices drawn before an image arrived stayed without it.
 */
export function useNodeArt() {
  const currentImage = useImage(current);
  const availableImage = useImage(available);
  const lockedImage = useImage(locked);
  const lockImage = useImage(lock);
  const checkImage = useImage(check);
  const amberHaloImage = useImage(amberHalo);
  const violetHaloImage = useImage(violetHalo);
  return useMemo(() => {
    const art = { current: currentImage, available: availableImage, locked: lockedImage, lock: lockImage, check: checkImage, amberHalo: amberHaloImage, violetHalo: violetHaloImage };
    return Object.values(art).includes(null) ? null : art;
  }, [currentImage, availableImage, lockedImage, lockImage, checkImage, amberHaloImage, violetHaloImage]);
}

export type NodeArt = NonNullable<ReturnType<typeof useNodeArt>>;
