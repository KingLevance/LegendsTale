/* The magical pets: one to each element, and three ages to each. How they look is in world/petlook.ts. */
import type { Element } from './types';

export const PET_KINDS = ['emberbear', 'rimehare', 'skyray', 'starowl', 'slatepangolin', 'windsprite', 'umbercat', 'dawnfawn'] as const;
export type PetKind = (typeof PET_KINDS)[number];
export const PET_AGES = ['baby', 'teen', 'adult'] as const;
export type PetAge = (typeof PET_AGES)[number];
export const PET_ELEMENT: Record<PetKind, Element> = { emberbear: 'fire', rimehare: 'frost', skyray: 'storm', starowl: 'arcane', slatepangolin: 'earth', windsprite: 'wind', umbercat: 'shadow', dawnfawn: 'light' };
/** How big: tall (the ray: across), a mage being about 1.7. */
export const PET_SIZE: Record<PetKind, readonly [number, number, number]> = {
  emberbear: [0.6, 1.05, 1.7], rimehare: [0.6, 1.1, 1.7], skyray: [0.9, 1.7, 3.2], starowl: [0.5, 0.85, 1.35], slatepangolin: [0.5, 0.8, 1.25], windsprite: [0.55, 0.95, 1.7], umbercat: [0.5, 0.95, 1.4], dawnfawn: [0.7, 1.4, 2.2],
};
