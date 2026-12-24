export type HairStyle = 'long' | 'curls' | 'short' | 'puffs' | 'beanie' | 'bun' | 'headscarf';

export interface CharacterLook {
  skin: string;
  hair: HairStyle;
  /** Hair colour, or the fabric colour for the beanie and headscarf. */
  hairColor: string;
  top: string;
  bottom: string;
  shoes: string;
  glasses?: boolean;
  headphones?: boolean;
}

export type Emote = 'idle' | 'wave' | 'dance' | 'jump' | 'spin' | 'laugh' | 'celebrate';

export type Mood = 'smile' | 'happy' | 'joy';
