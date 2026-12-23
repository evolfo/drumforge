import type { ExerciseConfig } from '../types';
import { HIHAT_PEDAL, RIDE, SNARE, baseDuration } from '../percussion';

const BEATS_PER_BAR = 4;
const SUBDIVISIONS = 3;
const duration = baseDuration(SUBDIVISIONS);

type SnarePlacement = null | 0 | 1 | 2;

function snarePlacements(comping: unknown): SnarePlacement[] {
  switch (comping) {
    case 'none':
      return [null];
    case 'first':
      return [0];
    case 'middle':
      return [1];
    case 'last':
      return [2];
    default:
      return [null, 0, 1, 2];
  }
}

// Explicit triplet rests preserve the swung timing in notation and playback.
// The ride plays quarter notes with the skip beat after 2 and 4; the pedal
// hi-hat stays on 2 and 4 regardless of the snare placement.
function buildBar(snarePlacement: SnarePlacement): string {
  const tokens: string[] = [];
  for (let beat = 0; beat < BEATS_PER_BAR; beat++) {
    const backbeat = beat === 1 || beat === 3;
    for (let partial = 0; partial < SUBDIVISIONS; partial++) {
      const chord: string[] = [];
      // Ghost the snare itself, not the whole chord: the ride stays at the
      // same dynamic when both hands play together. MIDI pitches remain ascending.
      if (partial === snarePlacement) chord.push(`${SNARE}{g}`);
      if (backbeat && partial === 0) chord.push(String(HIHAT_PEDAL));
      if (partial === 0 || (backbeat && partial === 2)) chord.push(String(RIDE));
      tokens.push(
        chord.length
          ? `(${chord.join(' ')}).${duration}{tu ${SUBDIVISIONS}}`
          : `r.${duration}{tu ${SUBDIVISIONS}}`,
      );
    }
  }
  return `${tokens.join(' ')} |`;
}

export function generateAlphaTex(config: ExerciseConfig): string {
  const bars = snarePlacements(config.comping).map(buildBar);
  return [
    `\\tempo ${config.bpm}`,
    '.',
    '\\track "Drums"',
    '\\instrument percussion',
    '\\clef neutral',
    '\\ts 4 4',
    bars.join('\n'),
  ].join('\n');
}
