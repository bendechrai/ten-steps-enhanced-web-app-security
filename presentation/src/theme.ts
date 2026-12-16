/**
 * Colours and cast definitions. Every character owns one colour and one shape. The ids match the
 * Ticketbox seed users: Alice is a customer, Sam works the helpdesk, Eve is the attacker. The palette,
 * type scale and cast come from the talk engine, so these people look the same in every talk.
 */
import { CAST, palette, TYPE } from '@talk/engine';

export const color = {
  ...palette,
  /** A fix that is on, a step that is done. */
  fixed: '#4ADE80',
  /** A fix that is off, a hole that is open. */
  open: '#FF6B5E',
} as const;

export type Who = 'alice' | 'sam' | 'eve';
export type Shape = 'triangle' | 'square' | 'circle' | 'diamond';

export interface CastMember {
  /** Matches the user id on the server. */
  id: string;
  name: string;
  color: string;
  shape: Shape;
}

export const cast: Record<Who, CastMember> = {
  alice: { id: '1', ...CAST.alice },
  sam: { id: '2', ...CAST.sam },
  eve: { id: '3', ...CAST.eve },
};

export const castById: Record<string, CastMember & { who: Who }> = Object.fromEntries(
  (Object.entries(cast) as [Who, CastMember][]).map(([who, member]) => [member.id, { ...member, who }]),
);

/** The stage is authored at this size and scaled to fit whatever screen it is shown on. */
export const STAGE = { width: 1920, height: 1080 } as const;

/**
 * Text sizes in stage pixels. The stage is 1080 pixels tall, and someone at the back of a room
 * sits about six to eight screen-heights away, so anything the audience has to read needs to be
 * at least `min`. `texture` is for ciphertext, which only has to look scrambled.
 * `npm run audit:legibility` checks every step of every scene against these.
 */
export const type = TYPE;
