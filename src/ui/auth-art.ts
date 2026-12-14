// The pixel art of the welcome and sign-in screens (design/DESIGN.md §14). Sizes are on the sketch's 400dp-wide screen.
import cloud from '../../assets/auth/cloud.png';
import creamClouds from '../../assets/auth/cream-clouds.png';
import mail from '../../assets/auth/mail.png';
import signInFoot from '../../assets/auth/sign-in-foot.png';
import signInHead from '../../assets/auth/sign-in-head.png';
import signInSky from '../../assets/auth/sign-in-sky.png';
import sparkGold from '../../assets/auth/spark-gold.png';
import sparkViolet from '../../assets/auth/spark-violet.png';
import welcomeSky from '../../assets/auth/welcome-sky.png';
import woodland from '../../assets/auth/woodland.png';
import wordmark from '../../assets/auth/wordmark.png';

/** The width of Lars's sketch: offsets of the scenery are on it and scale with the screen. */
export const SKETCH_WIDTH = 400;

export const authArt = {
  mail: { source: mail, width: 22, height: 22 },
  wordmark: { source: wordmark, width: 162, height: 91 },
  sparkGold: { source: sparkGold, width: 47, height: 47 },
  sparkViolet: { source: sparkViolet, width: 40, height: 40 },
  // Full width: only the source and the shape, width over height.
  cloud: { source: cloud, ratio: 256 / 120 },
  creamClouds: { source: creamClouds, ratio: 640 / 280 },
  signInSky: { source: signInSky },
  signInHead: { source: signInHead, ratio: 390 / 240 },
  signInFoot: { source: signInFoot, ratio: 390 / 100 },
  welcomeSky: { source: welcomeSky, ratio: 640 / 440 },
  woodland: { source: woodland, ratio: 640 / 320 },
};
