import { Image, StyleSheet, View } from 'react-native';

import { Twinkle } from '@/ui/ambient-art';
import { creditsArt } from '@/ui/profile-art';
import { useLoop } from '@/ui/use-loop';

/** Créditos' lantern with its warm light breathing around it: a wide glow behind and a small quick one on the glass. */
export function Lantern() {
  const time = useLoop(4800);
  return (
    <View style={styles.lantern} pointerEvents="none">
      <Twinkle time={time} cycles={3} low={0.3} style={[styles.halo, styles.wide]}>
        <Image source={creditsArt.lanternLight} style={styles.fill} />
      </Twinkle>
      <Image source={creditsArt.lantern} style={styles.lantern} />
      <Twinkle time={time} cycles={7} low={0.1} style={[styles.halo, styles.glass]}>
        <Image source={creditsArt.lanternLight} style={styles.fill} />
      </Twinkle>
    </View>
  );
}

const styles = StyleSheet.create({
  lantern: { width: 49, height: 61 },
  halo: { position: 'absolute' },
  wide: { left: -20.5, top: -8, width: 90, height: 90 },
  glass: { left: 2, top: 16, width: 45, height: 45 },
  fill: { width: '100%', height: '100%' },
});
