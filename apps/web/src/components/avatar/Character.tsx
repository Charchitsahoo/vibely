import type { CharacterLook, Emote, Mood } from '../../types/avatar';
import { CharacterHead } from './CharacterHead';

const EMOTE_MOOD: Record<Emote, Mood> = {
  idle: 'smile',
  wave: 'happy',
  dance: 'joy',
  jump: 'happy',
  spin: 'happy',
  laugh: 'joy',
  celebrate: 'joy',
};

function Arm({ side, look }: { side: 'left' | 'right'; look: CharacterLook }) {
  const [shoulder, hand] = side === 'left' ? [57, 45] : [103, 115];
  const sleeve = `M${shoulder} 122L${hand} 149`;

  return (
    <g data-part={`arm-${side}`}>
      <circle cx={hand} cy="155" r="8.5" fill={look.skin} />
      <path d={sleeve} stroke={look.top} strokeWidth="20" strokeLinecap="round" />
      <path d={sleeve} stroke="#0b0820" strokeWidth="20" strokeLinecap="round" opacity=".2" />
      <path d={sleeve} stroke={look.top} strokeWidth="16" strokeLinecap="round" />
    </g>
  );
}

interface CharacterProps {
  look: CharacterLook;
  emote?: Emote;
  className?: string;
}

/** Full-body avatar. `emote` selects the CSS animation defined in styles/character.css. */
export function Character({ look, emote = 'idle', className = '' }: CharacterProps) {
  return (
    <svg
      viewBox="0 0 160 212"
      className={`character overflow-visible ${className}`}
      data-emote={emote}
      aria-hidden="true"
      fill="none"
    >
      <ellipse data-part="shadow" cx="80" cy="203" rx="38" ry="7" fill="#02030a" opacity=".5" />
      <g data-part="figure">
        <g stroke={look.bottom} strokeWidth="19" strokeLinecap="round">
          <path d="M68 160v26M92 160v26" />
        </g>
        <path
          fill={look.shoes}
          d="M56 202c-3 0-4-2-4-4 0-7 7-11 14-11 8 0 12 4 12 10 0 3-2 5-5 5zm48 0c3 0 4-2 4-4 0-7-7-11-14-11-8 0-12 4-12 10 0 3 2 5 5 5z"
        />
        <g data-part="upper">
          <ellipse cx="80" cy="110" rx="31" ry="13" fill={look.top} />
          <ellipse cx="80" cy="110" rx="31" ry="13" fill="#0b0820" opacity=".28" />
          <path
            fill={look.top}
            d="M56 121c0-8 6-14 14-14h20c8 0 14 6 14 14l4 42c0 6-4 9-9 9H61c-5 0-9-3-9-9z"
          />
          <path fill="#0b0820" opacity=".13" d="M66 146h28l5 20H61z" />
          <path
            stroke="#fff"
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity=".8"
            d="M73 113v11M87 113v11"
          />
          <g data-part="head">
            <CharacterHead look={look} mood={EMOTE_MOOD[emote]} />
          </g>
          <Arm side="left" look={look} />
          <Arm side="right" look={look} />
        </g>
      </g>
    </svg>
  );
}
