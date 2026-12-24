import type { CharacterLook, HairStyle, Mood } from '../../types/avatar';

const INK = '#1d1230';

function HairBack({ style, color }: { style: HairStyle; color: string }) {
  switch (style) {
    case 'long':
      return (
        <path
          fill={color}
          d="M31 70C29 30 53 13 80 13s51 17 49 57l5 44c1 10-8 15-17 12l-9-4H52l-9 4c-9 3-18-2-17-12z"
        />
      );
    case 'puffs':
      return (
        <g fill={color}>
          <circle cx="37" cy="27" r="20" />
          <circle cx="123" cy="27" r="20" />
        </g>
      );
    case 'bun':
      return <circle cx="80" cy="13" r="15" fill={color} />;
    default:
      return null;
  }
}

function HairFront({ style, color }: { style: HairStyle; color: string }) {
  switch (style) {
    case 'long':
      return (
        <path
          fill={color}
          d="M37 71c-3-34 17-51 43-51s46 17 43 51c-4-13-13-21-24-28-13 15-35 22-53 18-5 3-8 6-9 10z"
        />
      );
    case 'curls':
      return (
        <g fill={color}>
          <circle cx="42" cy="50" r="12" />
          <circle cx="50" cy="34" r="14" />
          <circle cx="67" cy="24" r="15" />
          <circle cx="87" cy="22" r="15" />
          <circle cx="105" cy="31" r="14" />
          <circle cx="117" cy="47" r="12" />
          <circle cx="64" cy="38" r="12" />
          <circle cx="82" cy="37" r="13" />
          <circle cx="99" cy="42" r="11" />
        </g>
      );
    case 'short':
      return (
        <path
          fill={color}
          d="M38 66c-8-30 12-49 40-49 14 0 22 3 28 8 14 3 21 18 16 41-2-8-5-14-10-18-20 6-42 5-58-3-8 5-13 12-16 21z"
        />
      );
    case 'puffs':
      return (
        <path
          fill={color}
          d="M38 66c-3-29 17-45 42-45s45 16 42 45c-5-14-18-23-41-28C58 43 43 52 38 66z"
        />
      );
    case 'bun':
      return (
        <path
          fill={color}
          d="M37 70c-4-32 16-49 43-49s47 17 43 49c-2-13-9-23-20-29-8 3-16 4-25 3 2 3 5 5 8 6-20 3-40 4-49 20z"
        />
      );
    case 'beanie':
      return (
        <g>
          <path
            fill="#6b3f2a"
            d="M38 72c-2-6-2-13 0-19h12c-3 6-7 13-12 19zm84 0c2-6 2-13 0-19h-12c3 6 7 13 12 19z"
          />
          <circle cx="80" cy="8" r="9" fill="#fff" opacity=".92" />
          <path fill={color} d="M37 50c0-25 18-38 43-38s43 13 43 38z" />
          <rect x="32" y="42" width="96" height="17" rx="8.5" fill={color} />
          <rect x="32" y="42" width="96" height="17" rx="8.5" fill="#fff" opacity=".28" />
        </g>
      );
    case 'headscarf':
      return (
        <g>
          <path
            fill={color}
            fillRule="evenodd"
            d="M80 13c-31 0-50 20-49 55 1 21 9 38 22 47-3 7-2 13 2 16 15 8 38 8 52-2 4-4 3-9 0-14 13-9 21-26 22-47 1-35-18-55-49-55zm0 22c22 0 35 14 35 35 0 22-15 36-35 36S45 92 45 70c0-21 13-35 35-35z"
          />
          <path
            fill="none"
            stroke="#1d1230"
            strokeLinecap="round"
            strokeWidth="2.5"
            opacity=".16"
            d="M53 115c16 9 37 9 54 0M41 41c8-12 22-19 39-19"
          />
        </g>
      );
  }
}

function Face({ mood }: { mood: Mood }) {
  return (
    <g>
      <g fill="#ff5470" opacity=".28">
        <ellipse cx="53" cy="83" rx="7" ry="4.5" />
        <ellipse cx="107" cy="83" rx="7" ry="4.5" />
      </g>
      {mood === 'joy' ? (
        <path
          fill="none"
          stroke={INK}
          strokeLinecap="round"
          strokeWidth="4"
          d="M57 74c3-6 11-6 14 0M89 74c3-6 11-6 14 0"
        />
      ) : (
        <g>
          <ellipse cx="64" cy="72" rx="5" ry="6.6" fill={INK} />
          <ellipse cx="96" cy="72" rx="5" ry="6.6" fill={INK} />
          <circle cx="66" cy="69.4" r="1.9" fill="#fff" />
          <circle cx="98" cy="69.4" r="1.9" fill="#fff" />
        </g>
      )}
      {mood === 'smile' ? (
        <path
          fill="none"
          stroke={INK}
          strokeLinecap="round"
          strokeWidth="3.4"
          d="M71 86c5 6 13 6 18 0"
        />
      ) : (
        <g>
          <path fill="#4b1230" d="M68 84h24c0 9-5 14-12 14s-12-5-12-14z" />
          <path fill="#ff6b81" d="M73 95c4-4 10-4 14 0-2 2-4 3-7 3s-5-1-7-3z" />
        </g>
      )}
    </g>
  );
}

/** Head and shoulders-up artwork, drawn in the coordinate space of `Character`. */
export function CharacterHead({ look, mood }: { look: CharacterLook; mood: Mood }) {
  return (
    <g>
      <HairBack style={look.hair} color={look.hairColor} />
      <circle cx="40" cy="73" r="8.5" fill={look.skin} />
      <circle cx="120" cy="73" r="8.5" fill={look.skin} />
      <rect x="40" y="26" width="80" height="80" rx="39" fill={look.skin} />
      <Face mood={mood} />
      <HairFront style={look.hair} color={look.hairColor} />
      {look.glasses && (
        <g fill="none" stroke="#f4f5ff" strokeWidth="3.4">
          <circle cx="64" cy="72" r="12.5" />
          <circle cx="96" cy="72" r="12.5" />
          <path d="M76.5 71c2-1.8 5-1.8 7 0" />
        </g>
      )}
      {look.headphones && (
        <g>
          <path fill="none" stroke="#f4f5ff" strokeWidth="6" d="M37 70C33 6 127 6 123 70" />
          <rect x="29" y="60" width="15" height="28" rx="7.5" fill="#ff7ac3" />
          <rect x="116" y="60" width="15" height="28" rx="7.5" fill="#ff7ac3" />
        </g>
      )}
    </g>
  );
}
