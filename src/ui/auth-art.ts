// The pixel art of the welcome and sign-in screens (design/DESIGN.md §14). Sizes are on the sketch's 400dp-wide screen.
import books from '../../assets/auth/books.png';
import cloud from '../../assets/auth/cloud.png';
import creamClouds from '../../assets/auth/cream-clouds.png';
import lantern from '../../assets/auth/lantern.png';
import loginSky from '../../assets/auth/login-sky.png';
import mail from '../../assets/auth/mail.png';
import mountains from '../../assets/auth/mountains.png';
import sparkGold from '../../assets/auth/spark-gold.png';
import sparkViolet from '../../assets/auth/spark-violet.png';
import welcomeSky from '../../assets/auth/welcome-sky.png';
import woodland from '../../assets/auth/woodland.png';
import wordmark from '../../assets/auth/wordmark.png';

export const authArt = {
  books: { source: books, width: 48, height: 44 },
  lantern: { source: lantern, width: 36, height: 58 },
  mail: { source: mail, width: 24, height: 24 },
  wordmark: { source: wordmark, width: 162, height: 91 },
  sparkGold: { source: sparkGold, width: 47, height: 47 },
  sparkViolet: { source: sparkViolet, width: 40, height: 40 },
  // Full width: only the source and the shape, width over height.
  cloud: { source: cloud, ratio: 256 / 120 },
  creamClouds: { source: creamClouds, ratio: 640 / 280 },
  loginSky: { source: loginSky, ratio: 640 / 1472 },
  mountains: { source: mountains, ratio: 640 / 176 },
  welcomeSky: { source: welcomeSky, ratio: 640 / 440 },
  woodland: { source: woodland, ratio: 640 / 320 },
};
