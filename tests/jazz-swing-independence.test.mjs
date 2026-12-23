import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import { importer, midi } from '@coderline/alphatab';
import { createServer } from 'vite';

// Use the project's existing TS/Vite module resolution, without a new test dependency.
const vite = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, watch: null, ws: false },
  appType: 'custom',
});
after(() => vite.close());

const { getExercise } = await vite.ssrLoadModule('/src/exercises/registry.ts');
const exercise = getExercise('jazz-swing-independence');
assert.ok(exercise);

const cases = [
  ['cycle', [[], [0, 3, 6, 9], [1, 4, 7, 10], [2, 5, 8, 11]]],
  ['none', [[]]],
  ['first', [[0, 3, 6, 9]]],
  ['middle', [[1, 4, 7, 10]]],
  ['last', [[2, 5, 8, 11]]],
];

for (const [comping, snareByBar] of cases) {
  test(`${comping}: 4/4 triplets and consistent ride/hi-hat with the selected snare placement`, () => {
    const tex = exercise.generateAlphaTex({ ...exercise.defaultConfig, bpm: 84, comping });
    const score = importer.ScoreLoader.loadAlphaTex(tex);
    assert.equal(score.tempo, 84);
    assert.equal(score.masterBars.length, snareByBar.length);
    assert.ok(score.masterBars.every((bar) => bar.timeSignatureNumerator === 4 && bar.timeSignatureDenominator === 4));

    const bars = score.tracks[0].staves[0].bars;
    for (const bar of bars) {
      const beats = bar.voices[0].beats;
      assert.equal(beats.length, 12);
      assert.ok(beats.every((beat) => beat.tupletNumerator === 3 && beat.tupletDenominator === 2));
    }

    // Check actual MIDI output, not just generated text. Each instrument's
    // onset must stay at exactly the expected triplet subdivision position.
    const file = new midi.MidiFile();
    new midi.MidiFileGenerator(score, null, new midi.AlphaSynthMidiFileHandler(file)).generate();
    const notes = file.events.filter((event) => event instanceof midi.NoteOnEvent);
    assert.ok(notes.every((event) => event.channel === 9));
    const unit = file.division / 3;
    const expectedTicks = (bars) => bars.flatMap((partials, bar) =>
      partials.map((partial) => (bar * 12 + partial) * unit),
    );
    const onsets = (key) => notes.filter((note) => note.noteKey === key).map((note) => note.tick);

    assert.deepEqual(onsets(51), expectedTicks(bars.map(() => [0, 3, 5, 6, 9, 11])));
    assert.deepEqual(onsets(44), expectedTicks(bars.map(() => [3, 9])));
    assert.deepEqual(onsets(38), expectedTicks(snareByBar));
    assert.equal(notes.length, snareByBar.length * 8 + snareByBar.flat().length);
    const rideVelocity = notes.find((note) => note.noteKey === 51).noteVelocity;
    assert.ok(notes.filter((note) => note.noteKey === 51).every((note) => note.noteVelocity === rideVelocity));
    assert.ok(notes.filter((note) => note.noteKey === 38).every((note) => note.noteVelocity < rideVelocity));
  });
}

test('unknown comping falls back to cycle', () => {
  assert.equal(
    exercise.generateAlphaTex({ ...exercise.defaultConfig, comping: 'unknown' }),
    exercise.generateAlphaTex(exercise.defaultConfig),
  );
});
