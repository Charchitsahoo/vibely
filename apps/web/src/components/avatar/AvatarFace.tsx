import type { CharacterLook, Mood } from '../../types/avatar';
import { CharacterHead } from './CharacterHead';

interface AvatarFaceProps {
  look: CharacterLook;
  /** Backdrop colour behind the portrait. */
  backdrop: string;
  mood?: Mood;
  className?: string;
}

/** Round portrait used for map markers, lists and chat. */
export function AvatarFace({ look, backdrop, mood = 'smile', className = '' }: AvatarFaceProps) {
  return (
    <svg
      viewBox="12 -2 136 136"
      className={`rounded-full ${className}`}
      style={{ backgroundColor: backdrop }}
      aria-hidden="true"
      fill="none"
    >
      <path fill={look.top} d="M28 150c0-26 18-42 42-42h20c24 0 42 16 42 42z" />
      <CharacterHead look={look} mood={mood} />
    </svg>
  );
}
