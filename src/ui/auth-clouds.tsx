import { Image, StyleSheet } from 'react-native';

import { authArt } from './auth-art';

/** A cloud's place on the sketch. */
export interface CloudAt {
  left: number;
  top: number;
  width: number;
  mirrored: boolean;
}

/** The clouds of the welcome's and the sign-in's night, scaled from the sketch to the screen. */
export function AuthClouds({ at, scale }: { at: readonly CloudAt[]; scale: number }) {
  const { cloud } = authArt;
  return at.map(({ left, top, width, mirrored }) => (
    <Image
      key={left}
      source={cloud.source}
      style={[
        styles.cloud,
        {
          left: left * scale,
          top: top * scale,
          width: width * scale,
          height: (width * scale) / cloud.ratio,
          transform: [{ scaleX: mirrored ? -1 : 1 }],
        },
      ]}
    />
  ));
}

const styles = StyleSheet.create({
  cloud: { position: 'absolute' },
});
