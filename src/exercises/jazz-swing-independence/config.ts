import type { ConfigField, ExerciseConfig } from '../types';
import {
  bpmFieldFactory,
  countInField,
  metronomeField,
  muteTrackField,
  timerMinutesField,
  timerSecondsField,
} from '../fields';

export const configFields: ConfigField[] = [
  bpmFieldFactory({ default: 90 }),
  {
    key: 'comping',
    label: 'Snare placement',
    type: 'select',
    default: 'cycle',
    options: [
      { value: 'cycle', label: 'Cycle all positions' },
      { value: 'none', label: 'Ride and hi-hat only' },
      { value: 'first', label: 'On the beat' },
      { value: 'middle', label: 'Middle triplet' },
      { value: 'last', label: 'Last triplet' },
    ],
    enabled: true,
    group: 'Pattern',
    description: 'Choose one snare subdivision to isolate, or shift its placement each bar.',
  },
  { ...timerMinutesField, default: 5 },
  timerSecondsField,
  metronomeField,
  countInField,
  muteTrackField,
];

export const defaultConfig: ExerciseConfig = Object.fromEntries(
  configFields.map((f) => [f.key, f.default]),
);
