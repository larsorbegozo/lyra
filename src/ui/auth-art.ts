// The pixel art of the sign-in screens (design/DESIGN.md §14).
import mail from '../../assets/auth/mail.png';
import signInFoot from '../../assets/auth/sign-in-foot.png';
import signInHead from '../../assets/auth/sign-in-head.png';
import signInSky from '../../assets/auth/sign-in-sky.png';

export const authArt = {
  mail: { source: mail, width: 22, height: 22 },
  // Full width: only the source and the shape, width over height.
  signInSky: { source: signInSky },
  signInHead: { source: signInHead, ratio: 390 / 240 },
  signInFoot: { source: signInFoot, ratio: 390 / 100 },
};
