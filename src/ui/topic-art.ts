import linkIcon from '../../assets/home/topics/link.png';
import boltIcon from '../../assets/home/topics/bolt.png';
import sizesIcon from '../../assets/home/topics/sizes.png';
import calendarIcon from '../../assets/home/topics/calendar.png';
import bubbleIcon from '../../assets/home/topics/bubble.png';
import targetIcon from '../../assets/home/topics/target.png';
import coinIcon from '../../assets/home/topics/coin.png';
import peopleIcon from '../../assets/home/topics/people.png';
import clockIcon from '../../assets/home/topics/clock.png';
import bulbIcon from '../../assets/home/topics/bulb.png';
import bookIcon from '../../assets/home/topics/book.png';
import heartIcon from '../../assets/home/topics/heart.png';
import pinIcon from '../../assets/home/topics/pin.png';
import noteIcon from '../../assets/home/topics/note.png';
import houseIcon from '../../assets/home/topics/house.png';
import shapesIcon from '../../assets/home/topics/shapes.png';
import leafIcon from '../../assets/home/topics/leaf.png';
import appleIcon from '../../assets/home/topics/apple.png';
import cloudIcon from '../../assets/home/topics/cloud.png';
import shirtIcon from '../../assets/home/topics/shirt.png';

/** The pixel art of each group icon a pack can name (design/DESIGN.md §14, Pixel-art Inicio), 48dp at its own size. */
const TOPICS = {
  link: linkIcon,
  bolt: boltIcon,
  sizes: sizesIcon,
  calendar: calendarIcon,
  bubble: bubbleIcon,
  target: targetIcon,
  coin: coinIcon,
  people: peopleIcon,
  clock: clockIcon,
  bulb: bulbIcon,
  book: bookIcon,
  heart: heartIcon,
  pin: pinIcon,
  note: noteIcon,
  house: houseIcon,
  shapes: shapesIcon,
  leaf: leafIcon,
  apple: appleIcon,
  cloud: cloudIcon,
  shirt: shirtIcon,
} as const;

/** Null for an icon this version has no art for; the drawn shape stands in. */
export const topicArt = (icon: string | null) => (icon !== null && Object.hasOwn(TOPICS, icon) ? TOPICS[icon as keyof typeof TOPICS] : null);
