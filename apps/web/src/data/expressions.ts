import cake from '../assets/gifts/cake.svg';
import mysteryBox from '../assets/gifts/mystery-box.svg';
import rocket from '../assets/gifts/rocket.svg';
import rose from '../assets/gifts/rose.svg';
import superstar from '../assets/gifts/superstar.svg';
import teddy from '../assets/gifts/teddy.svg';
import celebrate from '../assets/reactions/celebrate.svg';
import fire from '../assets/reactions/fire.svg';
import heart from '../assets/reactions/heart.svg';
import laugh from '../assets/reactions/laugh.svg';
import wave from '../assets/reactions/wave.svg';

export interface Expression {
  id: string;
  label: string;
  src: string;
}

export const reactions = {
  heart: { id: 'heart', label: 'Heart', src: heart },
  laugh: { id: 'laugh', label: 'Laugh', src: laugh },
  fire: { id: 'fire', label: 'Fire', src: fire },
  wave: { id: 'wave', label: 'Wave', src: wave },
  celebrate: { id: 'celebrate', label: 'Celebration', src: celebrate },
} satisfies Record<string, Expression>;

export const gifts = {
  rocket: { id: 'rocket', label: 'Rocket', src: rocket },
  cake: { id: 'cake', label: 'Birthday cake', src: cake },
  mysteryBox: { id: 'mystery-box', label: 'Mystery box', src: mysteryBox },
  rose: { id: 'rose', label: 'Rose', src: rose },
  superstar: { id: 'superstar', label: 'Superstar', src: superstar },
  teddy: { id: 'teddy', label: 'Teddy bear', src: teddy },
} satisfies Record<string, Expression>;
