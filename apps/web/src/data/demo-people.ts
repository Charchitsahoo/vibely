import type { CharacterLook } from '../types/avatar';

export interface DemoPerson {
  id: string;
  name: string;
  look: CharacterLook;
  backdrop: string;
}

/** Fictional people used by the landing page illustrations. */
export const maya: DemoPerson = {
  id: 'maya',
  name: 'Maya',
  backdrop: '#ffc2b5',
  look: {
    skin: '#d39468',
    hair: 'long',
    hairColor: '#432b57',
    top: '#ff6f61',
    bottom: '#333a86',
    shoes: '#f4f5ff',
  },
};

export const leo: DemoPerson = {
  id: 'leo',
  name: 'Leo',
  backdrop: '#a9d2ff',
  look: {
    skin: '#f6c9a8',
    hair: 'curls',
    hairColor: '#c2602f',
    top: '#2e8bff',
    bottom: '#262b63',
    shoes: '#ffc24b',
  },
};

export const aisha: DemoPerson = {
  id: 'aisha',
  name: 'Aisha',
  backdrop: '#e3d8ff',
  look: {
    skin: '#c08457',
    hair: 'headscarf',
    hairColor: '#b79cff',
    top: '#7a3cff',
    bottom: '#2a2f6d',
    shoes: '#f4f5ff',
  },
};

export const kabir: DemoPerson = {
  id: 'kabir',
  name: 'Kabir',
  backdrop: '#ffe3ab',
  look: {
    skin: '#b0713f',
    hair: 'short',
    hairColor: '#3a2738',
    top: '#ffb938',
    bottom: '#3a4191',
    shoes: '#f4f5ff',
    glasses: true,
  },
};

export const zoe: DemoPerson = {
  id: 'zoe',
  name: 'Zoe',
  backdrop: '#b2f2d8',
  look: {
    skin: '#86502f',
    hair: 'puffs',
    hairColor: '#432633',
    top: '#2fcf9a',
    bottom: '#2f3575',
    shoes: '#ff7ac3',
    headphones: true,
  },
};

export const theo: DemoPerson = {
  id: 'theo',
  name: 'Theo',
  backdrop: '#ffcbe7',
  look: {
    skin: '#efbf9b',
    hair: 'beanie',
    hairColor: '#ff6fb5',
    top: '#dcd8ff',
    bottom: '#454ca3',
    shoes: '#2e8bff',
  },
};

export const ira: DemoPerson = {
  id: 'ira',
  name: 'Ira',
  backdrop: '#ffd2a8',
  look: {
    skin: '#9c6239',
    hair: 'bun',
    hairColor: '#5a2f38',
    top: '#ff9348',
    bottom: '#2a2f6d',
    shoes: '#f4f5ff',
  },
};
