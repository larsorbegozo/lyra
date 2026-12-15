import { Redirect } from 'expo-router';

import { MotionLabScreen } from '@/features/motion-lab/motion-lab-screen';
import { movingScreen } from '@/features/navigation/screen-motion';

function NotInRelease() {
  return <Redirect href="/" />;
}

/** Development only: a release build sends anyone who reaches it back to Inicio. */
export default movingScreen(__DEV__ ? MotionLabScreen : NotInRelease);
