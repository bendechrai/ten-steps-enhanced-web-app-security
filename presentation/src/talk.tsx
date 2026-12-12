import type { TalkConfig } from '@talk/engine';
import { DEFAULT_TALK, sections, talks } from './scenes/index.tsx';

/** What the engine needs to know about this talk. Scenes, their cuts and sections live in ./scenes. */
export const talk: TalkConfig = {
  title: 'Ten Key Steps for Enhanced Web App Security',
  speaker: 'Ben',
  cuts: talks,
  defaultCut: DEFAULT_TALK,
  sections,
};
