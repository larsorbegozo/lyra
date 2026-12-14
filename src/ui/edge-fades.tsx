import { StyleSheet, View } from 'react-native';

import { profileFade } from './theme';

/** Lays over a full-width scene on a Perfil screen, so its top and bottom edges melt into the sky instead of cutting it. */
export function EdgeFades() {
  return (
    <>
      <View style={[styles.fade, styles.top]} />
      <View style={[styles.fade, styles.bottom]} />
    </>
  );
}

const styles = StyleSheet.create({
  fade: { position: 'absolute', left: 0, right: 0, height: '30%' },
  top: { top: 0, experimental_backgroundImage: profileFade.top },
  bottom: { bottom: 0, experimental_backgroundImage: profileFade.bottom },
});
