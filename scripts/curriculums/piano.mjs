// Builds the Piano curriculum.
//
// Source: scripts/curriculums/piano.md, which is the plan and the argument.
// The material is in piano-detail.json and the cards are in piano-cards.json,
// for the reasons japanese.mjs gives: prose full of tables does not belong
// inside a JS template literal, and cards are data rather than prose.
//
// A DESIGNED PATH, NOT A TRANSCRIPTION. It follows no one book, so every
// stage is an argument rather than a page map. Argue with it; the reasoning is
// in the .md.
//
// LESSONS ARE MILESTONES, NOT SESSIONS, which is the real difference from the
// Japanese curriculum and follows from the subject. A language resource is
// consumed, so a session is "these pages"; a piano skill is acquired, so a
// lesson is "can I do this yet". "C major, two octaves, hands together, evenly
// at 60" is either true or it is not.
//
// NOTHING HERE SAYS TO RECORD YOURSELF. That was a ruling, asked directly, and
// the first version of this curriculum leaned on it. With no recording and an
// acoustic piano — so no MIDI, and none of the software that listens — the ear
// and the metronome are the entire feedback loop. Lessons therefore name ONE
// specific fault to listen for at a time, which is harder to write and is the
// only honest substitute.
//
// TWO READERS. The lessons are written for one learner or two working through
// them together; where something needs a listener or a second player, the
// lesson says what two can do and what one can do alone.
//
// PIECE LEVELS come from the RCM Piano Syllabus (2022 edition), or Henle's
// difficulty levels where the RCM does not list a piece; the lessons say which.
//
// Prints SQL. Nothing is executed here — `npm run curriculum piano`.

import detail from './piano-detail.json' with { type: 'json' };
import cards from './piano-cards.json' with { type: 'json' };

const SOURCE = 'scripts/curriculums/piano.md';
const NAME = 'Piano';

/** SQL single-quoted string. An apostrophe in a title ends the literal early. */
const q = (value) =>
  value === null || value === undefined ? 'null' : `'${String(value).replace(/'/g, "''")}'`;

const NOW = new Date().toISOString();
const CURRICULUM = `(select id from curriculums where name = ${q(NAME)})`;
/** The lesson just inserted. The other scripts use the same trick. */
const LESSON = '(select max(id) from lessons)';

/** Every key asked for, so a stray one in a data file can be found. */
const askedDetail = new Set();
const askedCards = new Set();

function detailFor(name) {
  askedDetail.add(name);
  const text = detail[name];
  if (text === undefined) {
    // Loud rather than silent: a lesson renamed here and not in the data file
    // would otherwise quietly lose its material.
    missing.push(name);
    return null;
  }
  return text;
}

/**
 * A card's natural key, which is what the database matches on: curriculum,
 * kind and front. Two lessons claiming the same one is a silent bug — the
 * insert is `where not exists`, so the second claim does not fail, it just
 * quietly re-points the card at the later lesson. Caught here instead.
 */
const claimed = new Map();
const twiceClaimed = [];

function cardsFor(name) {
  askedCards.add(name);
  const list = cards[name] ?? [];
  for (const card of list) {
    const key = `${card.kind}\u0000${card.front}`;
    if (claimed.has(key)) twiceClaimed.push([card.front, claimed.get(key), name]);
    else claimed.set(key, name);
  }
  return list;
}

const missing = [];

/* The stages. A lesson is [name, sources?] — the material is looked up by
 * name, and so are the cards. */
const stages = [
  {
    name: 'Stage 1 · The instrument and the hands',
    lessons: [
    ['How this curriculum works'],
    ['Sitting at it', [{ title: 'Hoffman Academy', url: 'https://www.hoffmanacademy.com/', note: '400+ free video lessons.' }, { title: 'Fundamentals of Piano Practice — Bench Height and Distance from Piano', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.3.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['How the arm makes the sound', [{ title: 'Fundamentals of Piano Practice — Gravity Drop and Relaxation', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.10.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Finding your way around the keys', [{ title: 'Hoffman Academy', url: 'https://www.hoffmanacademy.com/', note: '400+ free video lessons.' }]],
    ['The fingers have numbers'],
    ['The five-finger position', [{ title: 'Hoffman Academy', url: 'https://www.hoffmanacademy.com/', note: '400+ free video lessons.' }, { title: 'Andrew Furmanczyk — free piano course', url: 'https://www.youtube.com/user/Lypur' }]],
    ['Your piano: an old acoustic', [{ title: 'Fundamentals of Piano Practice — Upright, Grand & Electronic Pianos; Purchasing and Care', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.17.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Loud and soft, from the arm'],
    ['A first tune, by hand position'],
    ['Counting, and the metronome', [{ title: 'Fundamentals of Piano Practice — Accurate Tempo and the Metronome', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.19.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Rest, and when to stop', [{ title: 'Fundamentals of Piano Practice — Cold Hands, Illness, Hand Injury', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.10.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['The first bars of something you want to play', [{ title: 'MuseScore', url: 'https://musescore.com', note: 'Community arrangements at several difficulties each.' }]],
    ['What stage 1 was for'],
    ],
  },
  {
    name: 'Stage 2 · Reading, and the first chords',
    lessons: [
    ['The staff, and why middle C is the hinge', [{ title: 'musictheory.net — The Staff, Clefs, and Ledger Lines', url: 'https://www.musictheory.net/lessons/10', note: 'Free lesson, no signup.' }, { title: 'musictheory.net — Note Identification', url: 'https://www.musictheory.net/exercises/note', note: 'Free drill, no signup.' }, { title: 'Andrew Furmanczyk — free piano course', url: 'https://www.youtube.com/user/Lypur' }]],
    ['Ledger lines, and reading outside the staff', [{ title: 'musictheory.net — The Staff, Clefs, and Ledger Lines', url: 'https://www.musictheory.net/lessons/10', note: 'Free lesson, no signup.' }, { title: 'musictheory.net — Note Identification', url: 'https://www.musictheory.net/exercises/note', note: 'Free drill, no signup.' }]],
    ['Note values, rests, and the beat', [{ title: 'musictheory.net — Note Duration', url: 'https://www.musictheory.net/lessons/11', note: 'Free lesson, no signup.' }, { title: 'musictheory.net — Rest Duration', url: 'https://www.musictheory.net/lessons/13', note: 'Free lesson, no signup.' }]],
    ['Time signatures and bar lines', [{ title: 'musictheory.net — Measures and Time Signature', url: 'https://www.musictheory.net/lessons/12', note: 'Free lesson, no signup.' }]],
    ['Dotted notes and ties', [{ title: 'musictheory.net — Dots and Ties', url: 'https://www.musictheory.net/lessons/14', note: 'Free lesson, no signup.' }]],
    ['Reading rhythm before pitch'],
    ['Your first written line', [{ title: 'Hoffman Academy', url: 'https://www.hoffmanacademy.com/', note: '400+ free video lessons.' }, { title: 'IMSLP — Notebooks for Anna Magdalena Bach', url: 'https://imslp.org/wiki/Notebooks_for_Anna_Magdalena_Bach_(Bach,_Johann_Sebastian)' }]],
    ['Sight-reading: the daily ten minutes', [{ title: 'Piano Inspires — free sight-reading examples', url: 'https://pianoinspires.com/sight-reading-is-a-super-power/' }, { title: 'IMSLP — Notebooks for Anna Magdalena Bach', url: 'https://imslp.org/wiki/Notebooks_for_Anna_Magdalena_Bach_(Bach,_Johann_Sebastian)' }, { title: 'IMSLP — Czerny, Op. 599', url: 'https://imslp.org/wiki/Erster_Wiener_Lehrmeister_im_Pianoforte-Spiel,_Op.599_(Czerny,_Carl)' }, { title: 'Fundamentals of Piano Practice — Sight Reading', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.11.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Sharps, flats and naturals on the page', [{ title: 'musictheory.net — Steps and Accidentals', url: 'https://www.musictheory.net/lessons/20', note: 'Free lesson, no signup.' }]],
    ['The road map of a score'],
    ['Articulation: legato, staccato, slurs'],
    ['Tempo marks and the Italian'],
    ['Intervals under the hand', [{ title: 'musictheory.net — Generic Intervals', url: 'https://www.musictheory.net/lessons/30', note: 'Free lesson, no signup.' }, { title: 'musictheory.net — Specific Intervals', url: 'https://www.musictheory.net/lessons/31', note: 'Free lesson, no signup.' }, { title: 'Teoria — ear-training exercises', url: 'https://www.teoria.com/en/exercises/', note: 'Free ear training.' }]],
    ['The major triad', [{ title: 'musictheory.net — Introduction to Chords', url: 'https://www.musictheory.net/lessons/40', note: 'Free lesson, no signup.' }]],
    ['The minor triad, and the difference', [{ title: 'musictheory.net — Introduction to Chords', url: 'https://www.musictheory.net/lessons/40', note: 'Free lesson, no signup.' }]],
    ['Chord symbols, and reading a lead sheet', [{ title: 'Ultimate Guitar', url: 'https://www.ultimate-guitar.com/', note: 'Chord charts for nearly every popular song. They work at a piano.' }]],
    ['I, IV and V — the three chords', [{ title: 'musictheory.net — Diatonic Triads', url: 'https://www.musictheory.net/lessons/43', note: 'Free lesson, no signup.' }]],
    ['Playing a song from chords', [{ title: 'Ultimate Guitar', url: 'https://www.ultimate-guitar.com/', note: 'Chord charts for nearly every popular song. They work at a piano.' }]],
    ['Broken chords and the first accompaniment patterns'],
    ['Inversions, and why chords move smoothly', [{ title: 'musictheory.net — Triad Inversion', url: 'https://www.musictheory.net/lessons/42', note: 'Free lesson, no signup.' }]],
    ['How to learn a new piece', [{ title: 'Fundamentals of Piano Practice — Starting a Piece: Listening and Analysis', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.4.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Structuring a session', [{ title: 'Fundamentals of Piano Practice — The Practice Routine', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.1.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['A piece from the page', [{ title: 'MuseScore', url: 'https://musescore.com', note: 'Community arrangements at several difficulties each.' }, { title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: '2,000+ classical tutorials.' }]],
    ['What stage 2 was for'],
    ],
  },
  {
    name: 'Stage 3 · Hands together',
    lessons: [
    ['Why hands together is hard', [{ title: 'Fundamentals of Piano Practice — Hands Together and Mental Play', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.25.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Parallel motion', [{ title: 'Hoffman Academy', url: 'https://www.hoffmanacademy.com/' }]],
    ['Contrary motion'],
    ['One hand still, one moving'],
    ['Melody over block chords'],
    ['Melody over broken chords'],
    ['Two different rhythms', [{ title: 'Fundamentals of Piano Practice — Hands Together and Mental Play', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.25.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Balance: making the melody speak'],
    ['Voicing within one hand'],
    ['Phrasing, and where a line breathes'],
    ['Dynamics across both hands'],
    ['Hands separately: when, and when to stop', [{ title: 'Fundamentals of Piano Practice — Hands Separate Practice', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.7.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Slow practice, and what it is actually for', [{ title: 'Fundamentals of Piano Practice — Importance of Slow Play', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.17.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Interleaving, properly'],
    ['Practising a join', [{ title: 'Fundamentals of Piano Practice — Continuity Rule', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.8.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Reading two staves at once', [{ title: 'IMSLP — Notebooks for Anna Magdalena Bach', url: 'https://imslp.org/wiki/Notebooks_for_Anna_Magdalena_Bach_(Bach,_Johann_Sebastian)' }, { title: 'IMSLP — Burgmüller, 25 Easy Studies, Op. 100', url: 'https://imslp.org/wiki/25_Études_faciles_et_progressives,_Op.100_(Burgmüller,_Friedrich)' }]],
    ['How pieces get memorised', [{ title: 'Fundamentals of Piano Practice — Learning, Memorizing, and Mental Play', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.12.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['A piece, hands together', [{ title: 'IMSLP — Petzold, Minuet in G, BWV Anh. 114', url: 'https://imslp.org/wiki/Minuet_in_G_major,_BWV_Anh.114_(Pezold,_Christian)' }, { title: 'IMSLP — Petzold, Minuet in G minor, BWV Anh. 115', url: 'https://imslp.org/wiki/Minuet_in_G_minor,_BWV_Anh.115_(Pezold,_Christian)' }, { title: 'IMSLP — Mozart, Minuet in F, K. 2', url: 'https://imslp.org/wiki/Minuet_in_F_major,_K.2_(Mozart,_Wolfgang_Amadeus)' }, { title: 'IMSLP — Burgmüller, 25 Easy Studies, Op. 100', url: 'https://imslp.org/wiki/25_Études_faciles_et_progressives,_Op.100_(Burgmüller,_Friedrich)' }, { title: 'IMSLP — Beethoven, Für Elise, WoO 59', url: 'https://imslp.org/wiki/Für_Elise,_WoO_59_(Beethoven,_Ludwig_van)' }, { title: 'MuseScore', url: 'https://musescore.com' }, { title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Tutorials for most of the standard repertoire.' }]],
    ['What stage 3 was for'],
    ],
  },
  {
    name: 'Stage 4 · Keys and scales',
    lessons: [
    ['What a key is, and why music has one', [{ title: 'musictheory.net — The Major Scale', url: 'https://www.musictheory.net/lessons/21', note: 'Free lesson, no signup.' }]],
    ['The major scale, and the pattern underneath it', [{ title: 'musictheory.net — The Major Scale', url: 'https://www.musictheory.net/lessons/21', note: 'Free lesson, no signup.' }, { title: 'Andrew Furmanczyk — free piano course', url: 'https://www.youtube.com/user/Lypur' }]],
    ['C major, hands separately, and the thumb under', [{ title: 'Hoffman Academy', url: 'https://www.hoffmanacademy.com/' }, { title: 'Andrew Furmanczyk — free piano course', url: 'https://www.youtube.com/user/Lypur' }]],
    ['Fingering, and the two groups that explain nearly all of it', [{ title: 'Fundamentals of Piano Practice — Playing Fast: Scales, Arpeggios, and Chromatic Scales', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.5.html', note: 'Chuan C. Chang\'s free book on how to practise.' }, { title: 'pianoscales.org — major scale fingerings', url: 'https://www.pianoscales.org/major.html', note: 'Two-octave fingerings for every major key.' }]],
    ['C major, two octaves, hands together', [{ title: 'Fundamentals of Piano Practice — Playing Fast: Scales, Arpeggios, and Chromatic Scales', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.5.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Key signatures on the page', [{ title: 'musictheory.net — Key Signatures', url: 'https://www.musictheory.net/lessons/24', note: 'Free lesson, no signup.' }, { title: 'musictheory.net — Key Signature Identification', url: 'https://www.musictheory.net/exercises/keysig', note: 'Free drill, no signup.' }]],
    ['The circle of fifths', [{ title: 'musictheory.net — Key Signatures', url: 'https://www.musictheory.net/lessons/24', note: 'Free lesson, no signup.' }, { title: 'musictheory.net — Key Signature Calculation', url: 'https://www.musictheory.net/lessons/25', note: 'Free lesson, no signup.' }]],
    ['G major and D major', [{ title: 'Hoffman Academy', url: 'https://www.hoffmanacademy.com/' }]],
    ['F major, and the first flat'],
    ['A major and E major'],
    ['B♭ major and E♭ major'],
    ['The black-key keys, and why they fit the hand', [{ title: 'Fundamentals of Piano Practice — Playing Fast: Scales, Arpeggios, and Chromatic Scales', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.5.html', note: 'Chuan C. Chang\'s free book on how to practise.' }, { title: 'pianoscales.org — major scale fingerings', url: 'https://www.pianoscales.org/major.html', note: 'Two-octave fingerings for every major key.' }]],
    ['Sight-reading with a key signature', [{ title: 'Piano Inspires — free sight-reading examples', url: 'https://pianoinspires.com/sight-reading-is-a-super-power/' }, { title: 'IMSLP — Notebooks for Anna Magdalena Bach', url: 'https://imslp.org/wiki/Notebooks_for_Anna_Magdalena_Bach_(Bach,_Johann_Sebastian)' }, { title: 'IMSLP — Burgmüller, 25 Easy Studies, Op. 100', url: 'https://imslp.org/wiki/25_Études_faciles_et_progressives,_Op.100_(Burgmüller,_Friedrich)' }]],
    ['Scale degrees, and their names', [{ title: 'musictheory.net — Scale Degrees', url: 'https://www.musictheory.net/lessons/23', note: 'Free lesson, no signup.' }]],
    ['I, IV and V in any key', [{ title: 'musictheory.net — Diatonic Triads', url: 'https://www.musictheory.net/lessons/43', note: 'Free lesson, no signup.' }, { title: 'Ultimate Guitar', url: 'https://www.ultimate-guitar.com/', note: 'Chord charts for nearly every popular song. They work at a piano.' }]],
    ['The minor scale: natural minor', [{ title: 'musictheory.net — The Minor Scales', url: 'https://www.musictheory.net/lessons/22', note: 'Free lesson, no signup.' }]],
    ['Harmonic minor', [{ title: 'musictheory.net — The Minor Scales', url: 'https://www.musictheory.net/lessons/22', note: 'Free lesson, no signup.' }]],
    ['Melodic minor, and which to practise', [{ title: 'musictheory.net — The Minor Scales', url: 'https://www.musictheory.net/lessons/22', note: 'Free lesson, no signup.' }]],
    ['Relative and parallel minor', [{ title: 'musictheory.net — The Minor Scales', url: 'https://www.musictheory.net/lessons/22', note: 'Free lesson, no signup.' }]],
    ['Three minor keys: A, E and D', [{ title: 'Hoffman Academy', url: 'https://www.hoffmanacademy.com/' }]],
    ['Transposing a tune', [{ title: 'Ultimate Guitar', url: 'https://www.ultimate-guitar.com/', note: 'Chord charts for nearly every popular song. They work at a piano.' }]],
    ['Arpeggios, one octave', [{ title: 'Andrew Furmanczyk — free piano course', url: 'https://www.youtube.com/user/Lypur' }, { title: 'Baylor Piano Basics — 61. Two-Octave Major Arpeggios', url: 'https://openbooks.library.baylor.edu/pianobasics/?p=152', note: 'Free open textbook; the left-hand 4-or-3 rule.' }]],
    ['Arpeggios, two octaves, and the thumb', [{ title: 'Fundamentals of Piano Practice — Playing Fast: Scales, Arpeggios, and Chromatic Scales', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.5.html', note: 'Chuan C. Chang\'s free book on how to practise.' }, { title: 'Baylor Piano Basics — 61. Two-Octave Major Arpeggios', url: 'https://openbooks.library.baylor.edu/pianobasics/?p=152', note: 'Free open textbook; the left-hand 4-or-3 rule.' }]],
    ['The chromatic scale', [{ title: 'Andrew Furmanczyk — free piano course', url: 'https://www.youtube.com/user/Lypur' }]],
    ['The pentatonic scale'],
    ['How to practise scales so they pay', [{ title: 'Fundamentals of Piano Practice — Playing Fast: Scales, Arpeggios, and Chromatic Scales', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.5.html', note: 'Chuan C. Chang\'s free book on how to practise.' }, { title: 'Fundamentals of Piano Practice — Exercises (and the Hanon objection)', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.7.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Finding the scale in the piece', [{ title: 'IMSLP — Notebooks for Anna Magdalena Bach', url: 'https://imslp.org/wiki/Notebooks_for_Anna_Magdalena_Bach_(Bach,_Johann_Sebastian)' }]],
    ['A piece in a new key', [{ title: 'IMSLP — Minuet in G, BWV Anh. 116 (composer unknown)', url: 'https://imslp.org/wiki/Minuet_in_G_major,_BWV_Anh.116_(Bach,_Johann_Sebastian)' }, { title: 'IMSLP — Petzold, Minuet in G minor, BWV Anh. 115', url: 'https://imslp.org/wiki/Minuet_in_G_minor,_BWV_Anh.115_(Pezold,_Christian)' }, { title: 'IMSLP — Burgmüller, 25 Easy Studies, Op. 100', url: 'https://imslp.org/wiki/25_Études_faciles_et_progressives,_Op.100_(Burgmüller,_Friedrich)' }, { title: 'IMSLP — Schumann, Album for the Young, Op. 68', url: 'https://imslp.org/wiki/Album_für_die_Jugend,_Op.68_(Schumann,_Robert)' }, { title: 'IMSLP — Clementi, 6 Sonatinas, Op. 36', url: 'https://imslp.org/wiki/6_Piano_Sonatinas,_Op.36_(Clementi,_Muzio)' }, { title: 'IMSLP — Satie, Gnossiennes', url: 'https://imslp.org/wiki/Gnossiennes_(Satie,_Erik)' }, { title: 'MuseScore', url: 'https://musescore.com' }, { title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Tutorials for most of the standard repertoire.' }]],
    ['What stage 4 was for'],
    ],
  },
  {
    name: 'Stage 5 · First repertoire, first covers',
    lessons: [
    ['Pieces, finished — what this stage is'],
    ['Choosing a piece you can actually finish', [{ title: 'Fundamentals of Piano Practice — Starting a Piece: Listening and Analysis', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.4.html', note: 'Chuan C. Chang\'s free book on how to practise.' }, { title: 'RCM Piano Syllabus, 2022 edition (PDF)', url: 'https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf', note: 'The level of every piece named in stages 3 to 8 is taken from here.' }, { title: 'Henle — levels of difficulty', url: 'https://www.henle.de/Levels-of-Difficulty/', note: 'How Henle grades pieces 1 to 9; used where the RCM does not list a piece.' }]],
    ['Where the free scores are, and which edition to take', [{ title: 'IMSLP', url: 'https://imslp.org', note: 'Every piece named in this stage, free.' }, { title: 'MuseScore', url: 'https://musescore.com', note: 'Community arrangements at several difficulties each.' }, { title: 'Ultimate Guitar', url: 'https://www.ultimate-guitar.com/', note: 'Chord charts for nearly every popular song. They work at a piano.' }, { title: 'Mutopia Project', url: 'https://www.mutopiaproject.org/', note: 'Free, newly engraved public-domain scores.' }]],
    ['The learning sequence, as a checklist', [{ title: 'Fundamentals of Piano Practice — Summary of Method', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.22.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Sectioning, and practising out of order', [{ title: 'Fundamentals of Piano Practice — Segmental (Bar-by-Bar) Practice', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.6.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Baroque: the first classical piece, and what the style wants', [{ title: 'IMSLP — Petzold, Minuet in G, BWV Anh. 114', url: 'https://imslp.org/wiki/Minuet_in_G_major,_BWV_Anh.114_(Pezold,_Christian)' }, { title: 'IMSLP — Petzold, Minuet in G minor, BWV Anh. 115', url: 'https://imslp.org/wiki/Minuet_in_G_minor,_BWV_Anh.115_(Pezold,_Christian)' }, { title: 'IMSLP — Minuet in G, BWV Anh. 116 (composer unknown)', url: 'https://imslp.org/wiki/Minuet_in_G_major,_BWV_Anh.116_(Bach,_Johann_Sebastian)' }, { title: 'IMSLP — Bach, Little Preludes BWV 939–943 (939)', url: 'https://imslp.org/wiki/5_Kleine_Präludien,_BWV_939-943_(Bach,_Johann_Sebastian)' }, { title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Tutorials for most of the standard repertoire.' }]],
    ['Classical: the sonatina, and tempo discipline', [{ title: 'IMSLP — Clementi, 6 Sonatinas, Op. 36', url: 'https://imslp.org/wiki/6_Piano_Sonatinas,_Op.36_(Clementi,_Muzio)' }, { title: 'IMSLP — Beethoven (attr.), 2 Sonatinas, Anh. 5', url: 'https://imslp.org/wiki/2_Sonatinas_for_Piano,_Anh.5_(Beethoven,_Ludwig_van)' }, { title: 'IMSLP — Kuhlau, 6 Sonatinas, Op. 55', url: 'https://imslp.org/wiki/6_Sonatinas,_Op.55_(Kuhlau,_Friedrich)' }, { title: 'IMSLP — Mozart, Minuet in F, K. 2', url: 'https://imslp.org/wiki/Minuet_in_F_major,_K.2_(Mozart,_Wolfgang_Amadeus)' }, { title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Tutorials for most of the standard repertoire.' }]],
    ['Romantic: the singing tone', [{ title: 'IMSLP — Burgmüller, 25 Easy Studies, Op. 100', url: 'https://imslp.org/wiki/25_Études_faciles_et_progressives,_Op.100_(Burgmüller,_Friedrich)' }, { title: 'IMSLP — Schumann, Album for the Young, Op. 68', url: 'https://imslp.org/wiki/Album_für_die_Jugend,_Op.68_(Schumann,_Robert)' }, { title: 'IMSLP — Tchaikovsky, Album for the Young, Op. 39', url: 'https://imslp.org/wiki/Children\'s_Album,_Op.39_(Tchaikovsky,_Pyotr)' }, { title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Tutorials for most of the standard repertoire.' }]],
    ['Modern and still: playing slowly on purpose', [{ title: 'IMSLP — Satie, 3 Gymnopédies', url: 'https://imslp.org/wiki/3_Gymnopédies_(Satie,_Erik)' }, { title: 'IMSLP — Satie, Gnossiennes', url: 'https://imslp.org/wiki/Gnossiennes_(Satie,_Erik)' }, { title: 'IMSLP — Schumann, Album for the Young, Op. 68', url: 'https://imslp.org/wiki/Album_für_die_Jugend,_Op.68_(Schumann,_Robert)' }, { title: 'MuseScore', url: 'https://musescore.com', note: 'Community arrangements at several difficulties each.' }]],
    ['Learning from a video, without becoming dependent on it', [{ title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Tutorials for most of the standard repertoire.' }, { title: 'Hoffman Academy', url: 'https://www.hoffmanacademy.com/' }]],
    ['Playing a cover from a lead sheet', [{ title: 'Ultimate Guitar', url: 'https://www.ultimate-guitar.com/', note: 'Chord charts for nearly every popular song. They work at a piano.' }, { title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Arranging a song for two hands', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }, { title: 'MuseScore', url: 'https://musescore.com', note: 'Community arrangements at several difficulties each.' }]],
    ['Finding an arrangement at the right difficulty', [{ title: 'MuseScore', url: 'https://musescore.com', note: 'Community arrangements at several difficulties each.' }]],
    ['Anime openings, and what makes them hard', [{ title: 'MuseScore', url: 'https://musescore.com', note: 'Community arrangements at several difficulties each.' }]],
    ['The textures covers are made of', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Playing along with a recording'],
    ['Practising a hard bar: the tools', [{ title: 'Fundamentals of Piano Practice — Chord Attack', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.9.html', note: 'Chuan C. Chang\'s free book on how to practise.' }, { title: 'Fundamentals of Piano Practice — Parallel Sets', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.11.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Fixing a piece you learned wrong', [{ title: 'Fundamentals of Piano Practice — Bad Habits', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.22.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Keeping pieces alive', [{ title: 'Fundamentals of Piano Practice — Memorizing', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.6.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Polishing: what makes a piece finished', [{ title: 'Fundamentals of Piano Practice — Polishing a Piece', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.9.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Memorising a piece on purpose', [{ title: 'Fundamentals of Piano Practice — Memorizing', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.6.html', note: 'Chuan C. Chang\'s free book on how to practise.' }, { title: 'Andrew Furmanczyk — free piano course', url: 'https://www.youtube.com/user/Lypur' }]],
    ['Playing it for someone', [{ title: 'Fundamentals of Piano Practice — Preparing for Performances and Recitals', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.14.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Sight-reading: raising the level', [{ title: 'Piano Inspires — free sight-reading examples', url: 'https://pianoinspires.com/sight-reading-is-a-super-power/' }, { title: 'IMSLP — Czerny, Op. 599', url: 'https://imslp.org/wiki/Erster_Wiener_Lehrmeister_im_Pianoforte-Spiel,_Op.599_(Czerny,_Carl)' }, { title: 'IMSLP — Burgmüller, 25 Easy Studies, Op. 100', url: 'https://imslp.org/wiki/25_Études_faciles_et_progressives,_Op.100_(Burgmüller,_Friedrich)' }]],
    ['The five pieces', [{ title: 'IMSLP — Petzold, Minuet in G minor, BWV Anh. 115', url: 'https://imslp.org/wiki/Minuet_in_G_minor,_BWV_Anh.115_(Pezold,_Christian)' }, { title: 'IMSLP — Clementi, 6 Sonatinas, Op. 36', url: 'https://imslp.org/wiki/6_Piano_Sonatinas,_Op.36_(Clementi,_Muzio)' }, { title: 'IMSLP — Burgmüller, 25 Easy Studies, Op. 100', url: 'https://imslp.org/wiki/25_Études_faciles_et_progressives,_Op.100_(Burgmüller,_Friedrich)' }, { title: 'IMSLP — Satie, 3 Gymnopédies', url: 'https://imslp.org/wiki/3_Gymnopédies_(Satie,_Erik)' }, { title: 'MuseScore', url: 'https://musescore.com', note: 'Community arrangements at several difficulties each.' }]],
    ['What stage 5 was for'],
    ],
  },
  {
    name: 'Stage 6 · Technique and the pedal',
    lessons: [
    ['What technique is for, and the one rule about force', [{ title: 'Fundamentals of Piano Practice — Hand, Finger, Body Motions for Technique', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.4.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Tension, and the signals to stop', [{ title: 'Fundamentals of Piano Practice — How to Relax', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.14.html', note: 'Chuan C. Chang\'s free book on how to practise.' }, { title: 'Fundamentals of Piano Practice — Hand Injury', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.10.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['The pedals on your piano — and what the middle one is'],
    ['The sustain pedal: what it actually does', [{ title: 'Hoffman Academy', url: 'https://www.hoffmanacademy.com/' }, { title: 'Fundamentals of Piano Practice — Damper Pedal', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.23.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['The foot: down, up, and silently', [{ title: 'Hoffman Academy', url: 'https://www.hoffmanacademy.com/' }, { title: 'Andrew Furmanczyk — free piano course', url: 'https://www.youtube.com/user/Lypur' }]],
    ['Syncopated pedalling', [{ title: 'Hoffman Academy', url: 'https://www.hoffmanacademy.com/' }, { title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Hands visible, played slowly — what video is actually good for.' }]],
    ['Reading pedal marks, and why they are suggestions', [{ title: 'IMSLP — Beethoven, Für Elise, WoO 59', url: 'https://imslp.org/wiki/Für_Elise,_WoO_59_(Beethoven,_Ludwig_van)' }]],
    ['Pedalling by ear: listening for mud', [{ title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Hands visible, played slowly — what video is actually good for.' }]],
    ['Half pedal, and partial lifts'],
    ['What not to pedal', [{ title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Hands visible, played slowly — what video is actually good for.' }]],
    ['The soft pedal', [{ title: 'Fundamentals of Piano Practice — Soft Pedal', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.24.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['The stage 5 pieces, with pedal', [{ title: 'IMSLP — Satie, 3 Gymnopédies', url: 'https://imslp.org/wiki/3_Gymnopédies_(Satie,_Erik)' }, { title: 'IMSLP — Burgmüller, 25 Easy Studies, Op. 100', url: 'https://imslp.org/wiki/25_Études_faciles_et_progressives,_Op.100_(Burgmüller,_Friedrich)' }, { title: 'MuseScore', url: 'https://musescore.com', note: 'Community arrangements at several difficulties each.' }]],
    ['Finger independence without force', [{ title: 'Fundamentals of Piano Practice — Parallel Sets', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.11.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Czerny, and how to use him', [{ title: 'IMSLP — Czerny, Op. 599', url: 'https://imslp.org/wiki/Erster_Wiener_Lehrmeister_im_Pianoforte-Spiel,_Op.599_(Czerny,_Carl)' }, { title: 'IMSLP — Czerny, 160 Eight-Bar Exercises, Op. 821', url: 'https://imslp.org/wiki/160_Kurze_Übungen,_Op.821_(Czerny,_Carl)' }, { title: 'IMSLP — Czerny, 30 Studies in Mechanism, Op. 849', url: 'https://imslp.org/wiki/30_Études_de_mécanisme,_Op.849_(Czerny,_Carl)' }, { title: 'IMSLP — Czerny, School of Velocity, Op. 299', url: 'https://imslp.org/wiki/Die_Schule_der_Geläufigkeit,_Op.299_(Czerny,_Carl)' }, { title: 'Fundamentals of Piano Practice — Exercises (and the Hanon objection)', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.7.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['How speed actually develops', [{ title: 'Fundamentals of Piano Practice — Velocity, Choice of Practice Speed', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.13.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Practising for speed', [{ title: 'Fundamentals of Piano Practice — Parallel Sets', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.11.html', note: 'Chuan C. Chang\'s free book on how to practise.' }, { title: 'Fundamentals of Piano Practice — Velocity, Choice of Practice Speed', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.13.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Scales, four octaves, hands together', [{ title: 'Andrew Furmanczyk — free piano course', url: 'https://www.youtube.com/user/Lypur' }]],
    ['Arpeggios, four octaves, and inversions', [{ title: 'Andrew Furmanczyk — free piano course', url: 'https://www.youtube.com/user/Lypur' }]],
    ['Dominant seventh and diminished arpeggios', [{ title: 'musictheory.net — Seventh Chords', url: 'https://www.musictheory.net/lessons/45', note: 'Free lesson, no signup.' }]],
    ['Touch: legato, staccato, and where each comes from', [{ title: 'Hoffman Academy', url: 'https://www.hoffmanacademy.com/' }]],
    ['Repeated notes, and changing fingers'],
    ['Double notes: thirds and sixths', [{ title: 'Fundamentals of Piano Practice — Chord Attack', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.9.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Octaves, and the wrist', [{ title: 'Fundamentals of Piano Practice — Hand, Finger, Body Motions for Technique', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.4.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Chords played as one sound', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Leaps, and how to land'],
    ['Trills and ornaments', [{ title: 'IMSLP — Bach, Klavierbüchlein for W. F. Bach (the ornament table)', url: 'https://imslp.org/wiki/Klavierbüchlein_für_Wilhelm_Friedemann_Bach_(Bach,_Johann_Sebastian)' }, { title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Hands visible, played slowly — what video is actually good for.' }, { title: 'Fundamentals of Piano Practice — Trills & Tremolos', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.3.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Three against two', [{ title: 'Open Music Theory — Other Rhythmic Essentials', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/other-rhythmic-essentials/', note: 'A free, openly licensed theory textbook.' }]],
    ['Bridge pieces: levels 4 and 5', [{ title: 'IMSLP — Schumann, Album for the Young, Op. 68', url: 'https://imslp.org/wiki/Album_für_die_Jugend,_Op.68_(Schumann,_Robert)' }, { title: 'IMSLP — Heller, 25 Melodious Studies, Op. 45', url: 'https://imslp.org/wiki/25_Etudes_mélodiques,_Op.45_(Heller,_Stephen)' }, { title: 'IMSLP — Haydn, Sonata in G, Hob. XVI:8', url: 'https://imslp.org/wiki/Divertimento_in_G_major,_Hob.XVI:8_(Haydn,_Joseph)' }, { title: 'IMSLP — Kuhlau, 6 Sonatinas, Op. 55', url: 'https://imslp.org/wiki/6_Sonatinas,_Op.55_(Kuhlau,_Friedrich)' }, { title: 'IMSLP — Clementi, 6 Sonatinas, Op. 36', url: 'https://imslp.org/wiki/6_Piano_Sonatinas,_Op.36_(Clementi,_Muzio)' }, { title: 'IMSLP — Tchaikovsky, Album for the Young, Op. 39', url: 'https://imslp.org/wiki/Children\'s_Album,_Op.39_(Tchaikovsky,_Pyotr)' }, { title: 'RCM Piano Syllabus, 2022 edition (PDF)', url: 'https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf', note: 'The level of every piece named in stages 3 to 8 is taken from here.' }]],
    ['A piece that needs the technique', [{ title: 'IMSLP — Burgmüller, 25 Easy Studies, Op. 100', url: 'https://imslp.org/wiki/25_Études_faciles_et_progressives,_Op.100_(Burgmüller,_Friedrich)' }, { title: 'IMSLP — Chopin, Preludes, Op. 28', url: 'https://imslp.org/wiki/Preludes,_Op.28_(Chopin,_Frédéric)' }, { title: 'IMSLP — Grieg, Lyric Pieces, Op. 12', url: 'https://imslp.org/wiki/Lyric_Pieces,_Op.12_(Grieg,_Edvard)' }, { title: 'IMSLP — Chopin, Waltz in A minor, B. 150', url: 'https://imslp.org/wiki/Waltz_in_A_minor,_B.150_(Chopin,_Frédéric)' }, { title: 'IMSLP — Bach, Well-Tempered Clavier I (Prelude in C, BWV 846)', url: 'https://imslp.org/wiki/Das_wohltemperierte_Klavier_I,_BWV_846-869_(Bach,_Johann_Sebastian)' }, { title: 'IMSLP — Beethoven, Für Elise, WoO 59', url: 'https://imslp.org/wiki/Für_Elise,_WoO_59_(Beethoven,_Ludwig_van)' }, { title: 'IMSLP — Bach, Inventions and Sinfonias', url: 'https://imslp.org/wiki/Inventions_and_Sinfonias,_BWV_772-801_(Bach,_Johann_Sebastian)' }, { title: 'MuseScore', url: 'https://musescore.com', note: 'Community arrangements at several difficulties each.' }, { title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Hands visible, played slowly — what video is actually good for.' }]],
    ['What stage 6 was for'],
    ],
  },
  {
    name: 'Stage 7 · Harmony in practice',
    lessons: [
    ['What harmony is for', [{ title: 'musictheory.net — Diatonic Triads', url: 'https://www.musictheory.net/lessons/43', note: 'Free lesson, no signup.' }]],
    ['The seven chords of a key', [{ title: 'musictheory.net — Diatonic Triads', url: 'https://www.musictheory.net/lessons/43', note: 'Free lesson, no signup.' }, { title: 'musictheory.net — Roman Numeral Analysis: Triads', url: 'https://www.musictheory.net/lessons/44', note: 'Free lesson, no signup.' }]],
    ['Function: tonic, dominant, subdominant', [{ title: 'musictheory.net — Common Chord Progressions', url: 'https://www.musictheory.net/lessons/57', note: 'Free lesson, no signup.' }, { title: 'Andrew Furmanczyk — free theory course', url: 'https://www.youtube.com/user/Lypur' }]],
    ['Cadences', [{ title: 'musictheory.net — Phrases and Cadences', url: 'https://www.musictheory.net/lessons/55', note: 'Free lesson, no signup.' }, { title: 'Teoria — ear-training exercises', url: 'https://www.teoria.com/en/exercises/', note: 'Free ear training.' }]],
    ['Voice-leading that matters at the piano', [{ title: 'musictheory.net — Voicing Chords', url: 'https://www.musictheory.net/lessons/51', note: 'Free lesson, no signup.' }]],
    ['Seventh chords: the five kinds', [{ title: 'musictheory.net — Seventh Chords', url: 'https://www.musictheory.net/lessons/45', note: 'Free lesson, no signup.' }]],
    ['The dominant seventh, and resolution', [{ title: 'musictheory.net — Diatonic Seventh Chords', url: 'https://www.musictheory.net/lessons/46', note: 'Free lesson, no signup.' }, { title: 'Teoria — ear-training exercises', url: 'https://www.teoria.com/en/exercises/', note: 'Free ear training.' }]],
    ['Inversions, and the figures on the page', [{ title: 'musictheory.net — Triads in First Inversion', url: 'https://www.musictheory.net/lessons/60', note: 'Free lesson, no signup.' }, { title: 'musictheory.net — Triads in Second Inversion', url: 'https://www.musictheory.net/lessons/61', note: 'Free lesson, no signup.' }]],
    ['The circle progression, and ii–V–I', [{ title: 'musictheory.net — Circle Progressions', url: 'https://www.musictheory.net/lessons/56', note: 'Free lesson, no signup.' }, { title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Suspensions and added notes', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Secondary dominants', [{ title: 'Open Music Theory — Tonicization', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/tonicization/', note: 'A free, openly licensed theory textbook.' }]],
    ['Borrowed chords and modal mixture', [{ title: 'Open Music Theory — Modal Mixture', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/modal-mixture/', note: 'A free, openly licensed theory textbook.' }]],
    ['Modulation: how a piece changes key', [{ title: 'Open Music Theory — Modulation to Closely Related Keys', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/extended-tonicization-and-modulation-to-closely-related-keys/', note: 'A free, openly licensed theory textbook.' }, { title: 'IMSLP — Clementi, 6 Sonatinas, Op. 36', url: 'https://imslp.org/wiki/6_Piano_Sonatinas,_Op.36_(Clementi,_Muzio)' }]],
    ['Chromatic colour: two chords to recognise', [{ title: 'musictheory.net — Building Neapolitan Chords', url: 'https://www.musictheory.net/lessons/120', note: 'Free lesson, no signup.' }, { title: 'Open Music Theory — Augmented Sixth Chords', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/augmented-sixth-chords/', note: 'A free, openly licensed theory textbook.' }, { title: 'IMSLP — Beethoven, Sonata Op. 27 No. 2 (Moonlight)', url: 'https://imslp.org/wiki/Piano_Sonata_No.14,_Op.27_No.2_(Beethoven,_Ludwig_van)' }]],
    ['Minor-key harmony in practice', [{ title: 'musictheory.net — Composing with Minor Scales', url: 'https://www.musictheory.net/lessons/50', note: 'Free lesson, no signup.' }]],
    ['Pedal points and bass lines that walk', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['The progressions your own music uses', [{ title: 'Ultimate Guitar', url: 'https://www.ultimate-guitar.com/', note: 'Chord charts for nearly every popular song.' }, { title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Harmonising a melody', [{ title: 'IMSLP — Bach, Chorale Harmonisations, BWV 1–438', url: 'https://imslp.org/wiki/Chorale_Harmonisations,_BWV_1-438_(Bach,_Johann_Sebastian)', note: 'The 371 chorales and the rest, free.' }, { title: 'musictheory.net — Common Chord Progressions', url: 'https://www.musictheory.net/lessons/57', note: 'Free lesson, no signup.' }]],
    ['Reharmonising a tune', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Analysing a piece you can play', [{ title: 'IMSLP — Petzold, Minuet in G, BWV Anh. 114', url: 'https://imslp.org/wiki/Minuet_in_G_major,_BWV_Anh.114_(Pezold,_Christian)' }, { title: 'IMSLP — Clementi, 6 Sonatinas, Op. 36', url: 'https://imslp.org/wiki/6_Piano_Sonatinas,_Op.36_(Clementi,_Muzio)' }]],
    ['Playing a progression in any key', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Comping: accompanying a tune', [{ title: 'Ultimate Guitar', url: 'https://www.ultimate-guitar.com/', note: 'Chord charts for nearly every popular song.' }, { title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Improvising over a progression', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Writing a progression of your own', [{ title: 'MuseScore', url: 'https://musescore.com', note: 'Community arrangements, and a free notation editor.' }]],
    ['Bridge pieces: level 6, read through the harmony', [{ title: 'IMSLP — Bach, Little Preludes BWV 924–932 (926)', url: 'https://imslp.org/wiki/9_Kleine_Präludien,_BWV_924-932_(Bach,_Johann_Sebastian)' }, { title: 'IMSLP — Bach, Little Preludes BWV 933–938 (934)', url: 'https://imslp.org/wiki/6_Kleine_Präludien,_BWV_933-938_(Bach,_Johann_Sebastian)' }, { title: 'IMSLP — Schumann, Kinderszenen, Op. 15', url: 'https://imslp.org/wiki/Kinderszenen,_Op.15_(Schumann,_Robert)' }, { title: 'IMSLP — Grieg, Lyric Pieces, Op. 12', url: 'https://imslp.org/wiki/Lyric_Pieces,_Op.12_(Grieg,_Edvard)' }, { title: 'IMSLP — Tchaikovsky, Album for the Young, Op. 39', url: 'https://imslp.org/wiki/Children\'s_Album,_Op.39_(Tchaikovsky,_Pyotr)' }, { title: 'IMSLP — Mendelssohn, Songs without Words, Op. 19', url: 'https://imslp.org/wiki/Lieder_ohne_Worte,_Op.19b_(Mendelssohn,_Felix)' }, { title: 'IMSLP — Chopin, Waltz in A minor, B. 150', url: 'https://imslp.org/wiki/Waltz_in_A_minor,_B.150_(Chopin,_Frédéric)' }, { title: 'RCM Piano Syllabus, 2022 edition (PDF)', url: 'https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf', note: 'The level of every piece named in stages 3 to 8 is taken from here.' }]],
    ['Reading by harmony', [{ title: 'Piano Inspires — free sight-reading examples', url: 'https://pianoinspires.com/sight-reading-is-a-super-power/' }, { title: 'IMSLP — Notebooks for Anna Magdalena Bach', url: 'https://imslp.org/wiki/Notebooks_for_Anna_Magdalena_Bach_(Bach,_Johann_Sebastian)' }]],
    ['What stage 7 was for'],
    ],
  },
  {
    name: 'Stage 8 · Intermediate repertoire',
    lessons: [
    ['What intermediate means', [{ title: 'RCM Piano Syllabus, 2022 edition (PDF)', url: 'https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf', note: 'The level of every piece named in stages 3 to 8 is taken from here.' }, { title: 'Henle — levels of difficulty', url: 'https://www.henle.de/Levels-of-Difficulty/', note: 'How Henle grades pieces 1 to 9; used where the RCM does not list a piece.' }]],
    ['Planning a long piece', [{ title: 'Fundamentals of Piano Practice — Outlining', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.8.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Bach: the Little Preludes and the Inventions', [{ title: 'IMSLP — Bach, Little Preludes BWV 924–932 (926)', url: 'https://imslp.org/wiki/9_Kleine_Präludien,_BWV_924-932_(Bach,_Johann_Sebastian)' }, { title: 'IMSLP — Bach, Little Preludes BWV 933–938 (934)', url: 'https://imslp.org/wiki/6_Kleine_Präludien,_BWV_933-938_(Bach,_Johann_Sebastian)' }, { title: 'IMSLP — Bach, Little Preludes BWV 939–943 (939)', url: 'https://imslp.org/wiki/5_Kleine_Präludien,_BWV_939-943_(Bach,_Johann_Sebastian)' }, { title: 'IMSLP — Bach, Inventions and Sinfonias', url: 'https://imslp.org/wiki/Inventions_and_Sinfonias,_BWV_772-801_(Bach,_Johann_Sebastian)' }, { title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Tutorials for most of the standard repertoire, hands visible.' }]],
    ['Playing three voices', [{ title: 'IMSLP — Bach, Inventions and Sinfonias', url: 'https://imslp.org/wiki/Inventions_and_Sinfonias,_BWV_772-801_(Bach,_Johann_Sebastian)' }, { title: 'Fundamentals of Piano Practice — Bach: the Greatest Composer and Teacher', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.20.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Sonata form, and reading a whole movement', [{ title: 'Open Music Theory — Sonata Form', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/sonata-form/', note: 'A free, openly licensed theory textbook.' }, { title: 'IMSLP — Haydn, Sonata in G, Hob. XVI:8', url: 'https://imslp.org/wiki/Divertimento_in_G_major,_Hob.XVI:8_(Haydn,_Joseph)' }, { title: 'IMSLP — Clementi, 6 Sonatinas, Op. 36', url: 'https://imslp.org/wiki/6_Piano_Sonatinas,_Op.36_(Clementi,_Muzio)' }, { title: 'IMSLP — Mozart, Sonata in C, K. 545', url: 'https://imslp.org/wiki/Piano_Sonata_No.16_in_C_major,_K.545_(Mozart,_Wolfgang_Amadeus)' }, { title: 'IMSLP — Beethoven, Sonata Op. 49 No. 2', url: 'https://imslp.org/wiki/Piano_Sonata_No.20,_Op.49_No.2_(Beethoven,_Ludwig_van)' }, { title: 'IMSLP — Beethoven, Sonata Op. 49 No. 1', url: 'https://imslp.org/wiki/Piano_Sonata_No.19,_Op.49_No.1_(Beethoven,_Ludwig_van)' }]],
    ['Mozart and Haydn: clarity and evenness', [{ title: 'IMSLP — Haydn, Sonata in G, Hob. XVI:8', url: 'https://imslp.org/wiki/Divertimento_in_G_major,_Hob.XVI:8_(Haydn,_Joseph)' }, { title: 'IMSLP — Mozart, Sonata in C, K. 545', url: 'https://imslp.org/wiki/Piano_Sonata_No.16_in_C_major,_K.545_(Mozart,_Wolfgang_Amadeus)' }, { title: 'IMSLP — Mozart, Fantasia in D minor, K. 397', url: 'https://imslp.org/wiki/Fantasia_in_D_minor,_K.397/385g_(Mozart,_Wolfgang_Amadeus)' }, { title: 'IMSLP — Mozart, Sonata in A, K. 331', url: 'https://imslp.org/wiki/Piano_Sonata_No.11_in_A_major,_K.331/300i_(Mozart,_Wolfgang_Amadeus)' }, { title: 'IMSLP — Haydn, Sonata in C, Hob. XVI:35', url: 'https://imslp.org/wiki/Keyboard_Sonata_in_C_major,_Hob.XVI:35_(Haydn,_Joseph)' }, { title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Tutorials for most of the standard repertoire, hands visible.' }]],
    ['Beethoven: the early sonatas', [{ title: 'IMSLP — Beethoven (attr.), 2 Sonatinas, Anh. 5', url: 'https://imslp.org/wiki/2_Sonatinas_for_Piano,_Anh.5_(Beethoven,_Ludwig_van)' }, { title: 'IMSLP — Beethoven, 11 Bagatelles, Op. 119', url: 'https://imslp.org/wiki/11_Bagatelles,_Op.119_(Beethoven,_Ludwig_van)' }, { title: 'IMSLP — Beethoven, Für Elise, WoO 59', url: 'https://imslp.org/wiki/Für_Elise,_WoO_59_(Beethoven,_Ludwig_van)' }, { title: 'IMSLP — Beethoven, Sonata Op. 49 No. 2', url: 'https://imslp.org/wiki/Piano_Sonata_No.20,_Op.49_No.2_(Beethoven,_Ludwig_van)' }, { title: 'IMSLP — Beethoven, Sonata Op. 49 No. 1', url: 'https://imslp.org/wiki/Piano_Sonata_No.19,_Op.49_No.1_(Beethoven,_Ludwig_van)' }, { title: 'IMSLP — Beethoven, Sonata Op. 79', url: 'https://imslp.org/wiki/Piano_Sonata_No.25,_Op.79_(Beethoven,_Ludwig_van)' }, { title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Tutorials for most of the standard repertoire, hands visible.' }]],
    ['Chopin: the approachable ones', [{ title: 'IMSLP — Chopin, Preludes, Op. 28', url: 'https://imslp.org/wiki/Preludes,_Op.28_(Chopin,_Frédéric)' }, { title: 'IMSLP — Chopin, Waltz in A minor, B. 150', url: 'https://imslp.org/wiki/Waltz_in_A_minor,_B.150_(Chopin,_Frédéric)' }, { title: 'IMSLP — Chopin, Mazurkas, Op. 67', url: 'https://imslp.org/wiki/Mazurkas,_Op.67_(Chopin,_Frédéric)' }, { title: 'IMSLP — Chopin, Mazurkas, Op. 68', url: 'https://imslp.org/wiki/Mazurkas,_Op.68_(Chopin,_Frédéric)' }, { title: 'IMSLP — Chopin, Waltzes, Op. 69', url: 'https://imslp.org/wiki/Waltzes,_Op.69_(Chopin,_Frédéric)' }, { title: 'IMSLP — Chopin, Nocturnes, Op. 9', url: 'https://imslp.org/wiki/Nocturnes,_Op.9_(Chopin,_Frédéric)' }, { title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Tutorials for most of the standard repertoire, hands visible.' }]],
    ['Rubato, cantabile, and a left hand that keeps time', [{ title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Tutorials for most of the standard repertoire, hands visible.' }]],
    ['The character piece', [{ title: 'IMSLP — Schumann, Album for the Young, Op. 68', url: 'https://imslp.org/wiki/Album_für_die_Jugend,_Op.68_(Schumann,_Robert)' }, { title: 'IMSLP — Schumann, Kinderszenen, Op. 15', url: 'https://imslp.org/wiki/Kinderszenen,_Op.15_(Schumann,_Robert)' }, { title: 'IMSLP — Grieg, Lyric Pieces, Op. 12', url: 'https://imslp.org/wiki/Lyric_Pieces,_Op.12_(Grieg,_Edvard)' }, { title: 'IMSLP — Grieg, Lyric Pieces, Op. 38', url: 'https://imslp.org/wiki/Lyric_Pieces,_Op.38_(Grieg,_Edvard)' }, { title: 'IMSLP — Grieg, Lyric Pieces, Op. 43', url: 'https://imslp.org/wiki/Lyric_Pieces,_Op.43_(Grieg,_Edvard)' }, { title: 'IMSLP — Tchaikovsky, Album for the Young, Op. 39', url: 'https://imslp.org/wiki/Children\'s_Album,_Op.39_(Tchaikovsky,_Pyotr)' }, { title: 'IMSLP — Mendelssohn, Songs without Words, Op. 19', url: 'https://imslp.org/wiki/Lieder_ohne_Worte,_Op.19b_(Mendelssohn,_Felix)' }, { title: 'IMSLP — Mendelssohn, Songs without Words, Op. 30', url: 'https://imslp.org/wiki/Lieder_ohne_Worte,_Op.30_(Mendelssohn,_Felix)' }, { title: 'IMSLP — Tchaikovsky, The Seasons, Op. 37a', url: 'https://imslp.org/wiki/The_Seasons,_Op.37a_(Tchaikovsky,_Pyotr)' }]],
    ['Debussy, Satie, and the impressionist sound', [{ title: 'IMSLP — Satie, Gnossiennes', url: 'https://imslp.org/wiki/Gnossiennes_(Satie,_Erik)' }, { title: 'IMSLP — Satie, 3 Gymnopédies', url: 'https://imslp.org/wiki/3_Gymnopédies_(Satie,_Erik)' }, { title: 'IMSLP — Debussy, Children\'s Corner', url: 'https://imslp.org/wiki/Children\'s_Corner,_CD_119_(Debussy,_Claude)' }, { title: 'IMSLP — Debussy, Rêverie', url: 'https://imslp.org/wiki/Rêverie,_CD_76_(Debussy,_Claude)' }, { title: 'IMSLP — Debussy, 2 Arabesques', url: 'https://imslp.org/wiki/2_Arabesques,_CD_74_(Debussy,_Claude)' }, { title: 'Open Music Theory — Collections (whole-tone and other scales)', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/collections/', note: 'A free, openly licensed theory textbook.' }]],
    ['The shelf, unsimplified', [{ title: 'MuseScore', url: 'https://musescore.com', note: 'Community arrangements — the full versions as well as the simplified ones.' }]],
    ['Studies at this level', [{ title: 'IMSLP — Czerny, 30 Studies in Mechanism, Op. 849', url: 'https://imslp.org/wiki/30_Études_de_mécanisme,_Op.849_(Czerny,_Carl)' }, { title: 'IMSLP — Czerny, School of Velocity, Op. 299', url: 'https://imslp.org/wiki/Die_Schule_der_Geläufigkeit,_Op.299_(Czerny,_Carl)' }, { title: 'IMSLP — Czerny, 160 Eight-Bar Exercises, Op. 821', url: 'https://imslp.org/wiki/160_Kurze_Übungen,_Op.821_(Czerny,_Carl)' }, { title: 'IMSLP — Burgmüller, 12 Studies, Op. 105', url: 'https://imslp.org/wiki/12_Études,_Op.105_(Burgmüller,_Friedrich)' }, { title: 'IMSLP — Burgmüller, 18 Studies, Op. 109', url: 'https://imslp.org/wiki/18_Études,_Op.109_(Burgmüller,_Friedrich)' }, { title: 'IMSLP — Heller, 25 Melodious Studies, Op. 45', url: 'https://imslp.org/wiki/25_Etudes_mélodiques,_Op.45_(Heller,_Stephen)' }, { title: 'IMSLP — Heller, 30 Progressive Studies, Op. 46', url: 'https://imslp.org/wiki/30_Etudes_progressives,_Op.46_(Heller,_Stephen)' }, { title: 'IMSLP — Heller, 25 Studies, Op. 47', url: 'https://imslp.org/wiki/25_Etudes,_Op.47_(Heller,_Stephen)' }, { title: 'IMSLP — Bertini, 25 Easy Studies, Op. 100', url: 'https://imslp.org/wiki/25_Etudes_faciles_et_progressives,_Op.100_(Bertini,_Henri)' }, { title: 'IMSLP — Bertini, 24 Studies, Op. 29', url: 'https://imslp.org/wiki/24_Etudes,_Op.29_(Bertini,_Henri)' }]],
    ['Fingering decisions at this level', [{ title: 'IMSLP — Bach, Inventions and Sinfonias', url: 'https://imslp.org/wiki/Inventions_and_Sinfonias,_BWV_772-801_(Bach,_Johann_Sebastian)' }, { title: 'Fundamentals of Piano Practice — Fingering', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.18.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Getting a piece up to tempo', [{ title: 'Fundamentals of Piano Practice — Velocity, Choice of Practice Speed', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.13.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Stamina, pacing and the long session', [{ title: 'Fundamentals of Piano Practice — Building Endurance, Breathing', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_procedures/II.21.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Dynamics across a whole piece'],
    ['Pedalling an intermediate piece', [{ title: 'Paul Barton', url: 'https://www.youtube.com/@PaulBartonPiano', note: 'Tutorials for most of the standard repertoire, hands visible.' }]],
    ['Repeats, da capos and structural choices', [{ title: 'Open Music Theory — Other Aspects of Notation', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/other-aspects-of-notation/', note: 'A free, openly licensed theory textbook.' }]],
    ['Memorising a longer piece', [{ title: 'Fundamentals of Piano Practice — Memorizing', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.6.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Keeping a long piece once it is learned', [{ title: 'Fundamentals of Piano Practice — Polishing a Piece', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.9.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Sight-reading at this level', [{ title: 'Piano Inspires — free sight-reading examples', url: 'https://pianoinspires.com/sight-reading-is-a-super-power/' }, { title: 'IMSLP — Bach, Little Preludes BWV 939–943 (939)', url: 'https://imslp.org/wiki/5_Kleine_Präludien,_BWV_939-943_(Bach,_Johann_Sebastian)' }, { title: 'IMSLP — Kuhlau, 6 Sonatinas, Op. 55', url: 'https://imslp.org/wiki/6_Sonatinas,_Op.55_(Kuhlau,_Friedrich)' }, { title: 'IMSLP — Burgmüller, 25 Easy Studies, Op. 100', url: 'https://imslp.org/wiki/25_Études_faciles_et_progressives,_Op.100_(Burgmüller,_Friedrich)' }, { title: 'Fundamentals of Piano Practice — Sight Reading', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.11.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Building a fifteen-minute programme'],
    ['Playing a set for people', [{ title: 'Fundamentals of Piano Practice — Preparing for Performances and Recitals', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.14.html', note: 'Chuan C. Chang\'s free book on how to practise.' }, { title: 'Fundamentals of Piano Practice — Origin and Control of Nervousness', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.15.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Two pieces, finished', [{ title: 'IMSLP — Mozart, Sonata in C, K. 545', url: 'https://imslp.org/wiki/Piano_Sonata_No.16_in_C_major,_K.545_(Mozart,_Wolfgang_Amadeus)' }, { title: 'IMSLP — Beethoven, Sonata Op. 49 No. 2', url: 'https://imslp.org/wiki/Piano_Sonata_No.20,_Op.49_No.2_(Beethoven,_Ludwig_van)' }, { title: 'IMSLP — Bach, Inventions and Sinfonias', url: 'https://imslp.org/wiki/Inventions_and_Sinfonias,_BWV_772-801_(Bach,_Johann_Sebastian)' }, { title: 'IMSLP — Chopin, Waltz in A minor, B. 150', url: 'https://imslp.org/wiki/Waltz_in_A_minor,_B.150_(Chopin,_Frédéric)' }, { title: 'IMSLP — Chopin, Preludes, Op. 28', url: 'https://imslp.org/wiki/Preludes,_Op.28_(Chopin,_Frédéric)' }, { title: 'IMSLP — Grieg, Lyric Pieces, Op. 12', url: 'https://imslp.org/wiki/Lyric_Pieces,_Op.12_(Grieg,_Edvard)' }, { title: 'IMSLP — Debussy, Children\'s Corner', url: 'https://imslp.org/wiki/Children\'s_Corner,_CD_119_(Debussy,_Claude)' }, { title: 'MuseScore', url: 'https://musescore.com', note: 'Community arrangements — the full versions as well as the simplified ones.' }]],
    ['What stage 8 was for', [{ title: 'RCM Piano Syllabus, 2022 edition (PDF)', url: 'https://teacherportal.rcmusic.com/getattachment/57f3734d-97e5-4777-b67e-4b1111ee31a3/piano-syllabus-2022-edition.pdf', note: 'The level of every piece named in stages 3 to 8 is taken from here.' }]],
    ],
  },
  {
    name: 'Stage 9 · Playing by ear',
    lessons: [
    ['What playing by ear is', [{ title: 'Functional Ear Trainer — Android', url: 'https://play.google.com/store/apps/details?id=com.kaizen9.fet.android', note: 'Teaches notes by their function in the key.' }, { title: 'Functional Ear Trainer — iPhone', url: 'https://apps.apple.com/us/app/functional-ear-trainer/id1088761926' }]],
    ['Ear training: how to practise it', [{ title: 'Functional Ear Trainer — Android', url: 'https://play.google.com/store/apps/details?id=com.kaizen9.fet.android', note: 'Teaches notes by their function in the key.' }, { title: 'Functional Ear Trainer — iPhone', url: 'https://apps.apple.com/us/app/functional-ear-trainer/id1088761926' }, { title: 'Teoria — ear-training exercises', url: 'https://www.teoria.com/en/exercises/', note: 'Free ear training.' }, { title: 'musictheory.net — Interval Ear Training', url: 'https://www.musictheory.net/exercises/ear-interval', note: 'Free drill, no signup.' }]],
    ['Hearing intervals', [{ title: 'Teoria — ear-training exercises', url: 'https://www.teoria.com/en/exercises/', note: 'Free ear training.' }, { title: 'musictheory.net — Interval Ear Training', url: 'https://www.musictheory.net/exercises/ear-interval', note: 'Free drill, no signup.' }]],
    ['Hearing by function', [{ title: 'Functional Ear Trainer — Android', url: 'https://play.google.com/store/apps/details?id=com.kaizen9.fet.android', note: 'Teaches notes by their function in the key.' }, { title: 'Functional Ear Trainer — iPhone', url: 'https://apps.apple.com/us/app/functional-ear-trainer/id1088761926' }]],
    ['Hearing chord quality', [{ title: 'Teoria — ear-training exercises', url: 'https://www.teoria.com/en/exercises/', note: 'Free ear training.' }, { title: 'musictheory.net — Chord Ear Training', url: 'https://www.musictheory.net/exercises/ear-chord', note: 'Free drill, no signup.' }]],
    ['Hearing the bass line', [{ title: 'Teoria — ear-training exercises', url: 'https://www.teoria.com/en/exercises/', note: 'Free ear training.' }]],
    ['Hearing a progression', [{ title: 'Teoria — ear-training exercises', url: 'https://www.teoria.com/en/exercises/', note: 'Free ear training.' }, { title: 'Ultimate Guitar', url: 'https://www.ultimate-guitar.com/', note: 'Charts to check your own work against.' }]],
    ['Finding the key of a recording', [{ title: 'Ultimate Guitar', url: 'https://www.ultimate-guitar.com/', note: 'Charts to check your own work against.' }]],
    ['Working out a melody', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Working out the chords', [{ title: 'Ultimate Guitar', url: 'https://www.ultimate-guitar.com/', note: 'Charts to check your own work against.' }, { title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Learning a song from a recording', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Playing what you can hum'],
    ['Transposing by ear', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Singing, and why it does the work', [{ title: 'Functional Ear Trainer — Android', url: 'https://play.google.com/store/apps/details?id=com.kaizen9.fet.android', note: 'Teaches notes by their function in the key.' }, { title: 'Functional Ear Trainer — iPhone', url: 'https://apps.apple.com/us/app/functional-ear-trainer/id1088761926' }, { title: 'Fundamentals of Piano Practice — Learning Relative Pitch and Absolute Pitch', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.12.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Perfect pitch, relative pitch, and what is trainable', [{ title: 'Fundamentals of Piano Practice — Learning Relative Pitch and Absolute Pitch', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.12.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Hearing texture', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Faking a song you half-know', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }, { title: 'Ultimate Guitar', url: 'https://www.ultimate-guitar.com/', note: 'Charts to check your own work against.' }]],
    ['Playing with other people', [{ title: 'IMSLP — music for piano four hands', url: 'https://imslp.org/wiki/Category:For_piano_4_hands', note: 'Diabelli, Czerny, Schubert and the rest, free.' }]],
    ['Listening to your own playing'],
    ['Three songs by ear', [{ title: 'Ultimate Guitar', url: 'https://www.ultimate-guitar.com/', note: 'Charts to check your own work against.' }]],
    ['What stage 9 was for'],
    ],
  },
  {
    name: 'Stage 10 · Writing your own',
    lessons: [
    ['What writing your own means here'],
    ['Improvising with structure', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Writing a melody', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Motif, and how an idea is developed', [{ title: 'IMSLP — Bach, Inventions and Sinfonias', url: 'https://imslp.org/wiki/Inventions_and_Sinfonias,_BWV_772-801_(Bach,_Johann_Sebastian)' }, { title: 'Open Music Theory — Foundational Concepts for Phrase-Level Forms', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/foundational-concepts/', note: 'A free, openly licensed theory textbook.' }]],
    ['Phrase and form', [{ title: 'musictheory.net — Phrases and Cadences', url: 'https://www.musictheory.net/lessons/55', note: 'Free lesson, no signup.' }, { title: 'Open Music Theory — Binary Form', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/binary-form/', note: 'A free, openly licensed theory textbook.' }, { title: 'Open Music Theory — AABA Form and Strophic Form', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/aaba-and-strophic-form/', note: 'A free, openly licensed theory textbook.' }]],
    ['Harmonising what you write', [{ title: 'musictheory.net — Common Chord Progressions', url: 'https://www.musictheory.net/lessons/57', note: 'Free lesson, no signup.' }]],
    ['Texture, and writing an accompaniment', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Introductions, transitions and endings', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Modes and scales as colour', [{ title: 'Open Music Theory — Diatonic Modes', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/diatonic-modes/', note: 'A free, openly licensed theory textbook.' }, { title: 'Andrew Furmanczyk — free theory course', url: 'https://www.youtube.com/user/Lypur' }]],
    ['Rhythm, groove and metre', [{ title: 'Open Music Theory — Rhythm and Meter in Pop Music', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/rhythm-and-meter-in-pop-music/', note: 'A free, openly licensed theory textbook.' }]],
    ['Writing in a style: pastiche as practice', [{ title: 'IMSLP — Petzold, Minuet in G, BWV Anh. 114', url: 'https://imslp.org/wiki/Minuet_in_G_major,_BWV_Anh.114_(Pezold,_Christian)' }]],
    ['Writing for your shelf', [{ title: 'MuseScore', url: 'https://musescore.com/', note: 'The free notation program, and community scores.' }]],
    ['Notating what you write', [{ title: 'MuseScore', url: 'https://musescore.com/', note: 'The free notation program, and community scores.' }]],
    ['Revising'],
    ['Variations', [{ title: 'IMSLP — Mozart, Sonata in A, K. 331', url: 'https://imslp.org/wiki/Piano_Sonata_No.11_in_A_major,_K.331/300i_(Mozart,_Wolfgang_Amadeus)' }]],
    ['Improvising as performance', [{ title: 'Bill Hilton', url: 'https://www.youtube.com/@BillHilton', note: 'Chords, covers and arranging, without the jazz.' }]],
    ['Writing away from the piano'],
    ['When a piece of yours is finished'],
    ['Three pieces of your own', [{ title: 'MuseScore', url: 'https://musescore.com/', note: 'The free notation program, and community scores.' }]],
    ['What stage 10 was for'],
    ],
  },
  {
    name: 'Stage 11 · Ad astra',
    lessons: [
    ['What ad astra means here'],
    ['The advanced repertoire, mapped', [{ title: 'IMSLP — Beethoven, 32 Piano Sonatas', url: 'https://imslp.org/wiki/32_Piano_Sonatas_(Beethoven,_Ludwig_van)', note: 'Every sonata, free.' }, { title: 'IMSLP — Chopin, all works', url: 'https://imslp.org/wiki/Category:Chopin,_Fr%C3%A9d%C3%A9ric' }]],
    ['Technique that keeps developing', [{ title: 'IMSLP — Czerny, School of Velocity, Op. 299', url: 'https://imslp.org/wiki/Die_Schule_der_Geläufigkeit,_Op.299_(Czerny,_Carl)' }, { title: 'Fundamentals of Piano Practice — Exercises', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.7.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['The practice that holds it together', [{ title: 'Fundamentals of Piano Practice — The "Ideal" Practice Routine', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.19.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Keeping the instrument', [{ title: 'Piano Technicians Guild — find a technician', url: 'https://www.ptg.org/', note: 'Tuning, regulation, voicing — what each job is and who does it.' }, { title: 'Fundamentals of Piano Practice — Upright, Grand & Electronic Pianos; Purchasing and Care', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.17.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Whether to take lessons'],
    ['Playing with others, long term', [{ title: 'IMSLP — music for piano four hands', url: 'https://imslp.org/wiki/Category:For_piano_4_hands', note: 'Thousands of duets, free.' }]],
    ['Writing more', [{ title: 'MuseScore', url: 'https://musescore.com/', note: 'The free notation program, and community scores.' }]],
    ['Teaching someone else'],
    ['The other keyboards'],
    ['When to stop, and how to come back', [{ title: 'Fundamentals of Piano Practice — Hand Injury', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.10.html', note: 'Chuan C. Chang\'s free book on how to practise.' }, { title: 'Fundamentals of Piano Practice — The Psychology of Piano', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter1/ch1_topics/III.21.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['What this curriculum does not contain', [{ title: 'musictheory.net', url: 'https://www.musictheory.net/', note: 'Free lessons and drills. No signup.' }]],
    ['The long game'],
    ],
  },
  {
    name: 'Theory 1 · Notation and rhythm',
    lessons: [
    ['The stave and the clefs', [{ title: 'musictheory.net — The Staff, Clefs, and Ledger Lines', url: 'https://www.musictheory.net/lessons/10', note: 'Free lesson, no signup.' }, { title: 'Open Music Theory — Reading Clefs', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/clefs/', note: 'A free, openly licensed theory textbook.' }]],
    ['Note values and beaming', [{ title: 'musictheory.net — Note Duration', url: 'https://www.musictheory.net/lessons/11', note: 'Free lesson, no signup.' }, { title: 'Open Music Theory — Notating Rhythm', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/notating-rhythm/', note: 'A free, openly licensed theory textbook.' }]],
    ['Simple and compound metre', [{ title: 'musictheory.net — Simple and Compound Meter', url: 'https://www.musictheory.net/lessons/15', note: 'Free lesson, no signup.' }, { title: 'Andrew Furmanczyk — free theory course', url: 'https://www.youtube.com/user/Lypur' }]],
    ['Irregular metres and tuplets', [{ title: 'Open Music Theory — Other Rhythmic Essentials', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/other-rhythmic-essentials/', note: 'A free, openly licensed theory textbook.' }, { title: 'musictheory.net — Odd Meter', url: 'https://www.musictheory.net/lessons/16', note: 'Free lesson, no signup.' }]],
    ['Rests, and how silence is written', [{ title: 'musictheory.net — Rest Duration', url: 'https://www.musictheory.net/lessons/13', note: 'Free lesson, no signup.' }]],
    ['Expression marks, and the terms', [{ title: 'Open Music Theory — Other Aspects of Notation', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/other-aspects-of-notation/', note: 'A free, openly licensed theory textbook.' }]],
    ['Ornament signs, and historical practice', [{ title: 'IMSLP — Bach, Klavierbüchlein for W. F. Bach (the ornament table)', url: 'https://imslp.org/wiki/Klavierbüchlein_für_Wilhelm_Friedemann_Bach_(Bach,_Johann_Sebastian)' }]],
    ['Reading a printed edition', [{ title: 'IMSLP — Bach, Inventions and Sinfonias', url: 'https://imslp.org/wiki/Inventions_and_Sinfonias,_BWV_772-801_(Bach,_Johann_Sebastian)' }]],
    ],
  },
  {
    name: 'Theory 2 · Scales, keys and intervals',
    lessons: [
    ['Intervals, properly', [{ title: 'musictheory.net — Specific Intervals', url: 'https://www.musictheory.net/lessons/31', note: 'Free lesson, no signup.' }, { title: 'musictheory.net — Writing Intervals', url: 'https://www.musictheory.net/lessons/32', note: 'Free lesson, no signup.' }, { title: 'Teoria — ear-training exercises', url: 'https://www.teoria.com/en/exercises/', note: 'Free ear training.' }]],
    ['Inversion and compound intervals', [{ title: 'musictheory.net — Interval Inversion', url: 'https://www.musictheory.net/lessons/33', note: 'Free lesson, no signup.' }]],
    ['Enharmonics, and why keys are spelled as they are', [{ title: 'Open Music Theory — Half Steps, Whole Steps, and Accidentals', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/half-and-whole-steps/', note: 'A free, openly licensed theory textbook.' }]],
    ['All twelve major keys', [{ title: 'musictheory.net — Key Signatures', url: 'https://www.musictheory.net/lessons/24', note: 'Free lesson, no signup.' }, { title: 'musictheory.net — Key Signature Calculation', url: 'https://www.musictheory.net/lessons/25', note: 'Free lesson, no signup.' }]],
    ['The three minors, written', [{ title: 'musictheory.net — The Minor Scales', url: 'https://www.musictheory.net/lessons/22', note: 'Free lesson, no signup.' }]],
    ['Modes, systematically', [{ title: 'Open Music Theory — Diatonic Modes', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/diatonic-modes/', note: 'A free, openly licensed theory textbook.' }, { title: 'Andrew Furmanczyk — free theory course', url: 'https://www.youtube.com/user/Lypur' }]],
    ['Other scales', [{ title: 'Open Music Theory — Collections', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/collections/', note: 'A free, openly licensed theory textbook.' }]],
    ['Writing a scale, and why spelling matters', [{ title: 'musictheory.net — The Major Scale', url: 'https://www.musictheory.net/lessons/21', note: 'Free lesson, no signup.' }, { title: 'musictheory.net — Scale Construction', url: 'https://www.musictheory.net/exercises/scale-construction', note: 'Free drill, no signup.' }]],
    ],
  },
  {
    name: 'Theory 3 · Harmony on paper',
    lessons: [
    ['Triads on paper', [{ title: 'musictheory.net — Introduction to Chords', url: 'https://www.musictheory.net/lessons/40', note: 'Free lesson, no signup.' }, { title: 'Open Music Theory — Triads', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/triads/', note: 'A free, openly licensed theory textbook.' }]],
    ['Seventh chords and figures', [{ title: 'musictheory.net — Seventh Chord Inversion', url: 'https://www.musictheory.net/lessons/47', note: 'Free lesson, no signup.' }, { title: 'Open Music Theory — Seventh Chords', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/seventh-chords/', note: 'A free, openly licensed theory textbook.' }]],
    ['Figured bass', [{ title: 'IMSLP — Bach, Chorale Harmonisations, BWV 1–438', url: 'https://imslp.org/wiki/Chorale_Harmonisations,_BWV_1-438_(Bach,_Johann_Sebastian)', note: 'The 371 chorales and the rest, free.' }, { title: 'Open Music Theory — Figured Bass and Roman Numerals with Figures', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/figured-bass/', note: 'A free, openly licensed theory textbook.' }]],
    ['Roman numeral analysis', [{ title: 'Open Music Theory — Roman Numerals', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/roman-numerals/', note: 'A free, openly licensed theory textbook.' }]],
    ['Non-chord tones', [{ title: 'Open Music Theory — Embellishing Tones', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/embellishing-tones/', note: 'A free, openly licensed theory textbook.' }, { title: 'IMSLP — Bach, Chorale Harmonisations, BWV 1–438', url: 'https://imslp.org/wiki/Chorale_Harmonisations,_BWV_1-438_(Bach,_Johann_Sebastian)', note: 'The 371 chorales and the rest, free.' }]],
    ['Cadences in detail', [{ title: 'Open Music Theory — Introduction to Harmony, Cadences, and Phrase Endings', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/intro-to-harmony/', note: 'A free, openly licensed theory textbook.' }, { title: 'Teoria — ear-training exercises', url: 'https://www.teoria.com/en/exercises/', note: 'Free ear training.' }]],
    ['Modulation on paper', [{ title: 'Open Music Theory — Modulation to Closely Related Keys', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/extended-tonicization-and-modulation-to-closely-related-keys/', note: 'A free, openly licensed theory textbook.' }]],
    ['The chromatic chords, catalogued', [{ title: 'Open Music Theory — Neapolitan Sixth Chords', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/bii6/', note: 'A free, openly licensed theory textbook.' }, { title: 'Open Music Theory — Augmented Sixth Chords', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/augmented-sixth-chords/', note: 'A free, openly licensed theory textbook.' }]],
    ],
  },
  {
    name: 'Theory 4 · Counterpoint and voice-leading',
    lessons: [
    ['Four-part writing: the frame', [{ title: 'Open Music Theory — Chords in SATB Style', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/chords-in-satb-style/', note: 'A free, openly licensed theory textbook.' }, { title: 'IMSLP — Bach, Chorale Harmonisations, BWV 1–438', url: 'https://imslp.org/wiki/Chorale_Harmonisations,_BWV_1-438_(Bach,_Johann_Sebastian)', note: 'The 371 chorales and the rest, free.' }]],
    ['The motions, and the forbidden parallels', [{ title: 'Open Music Theory — Introduction to Species Counterpoint', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/species-counterpoint/', note: 'A free, openly licensed theory textbook.' }]],
    ['Harmonising a bass, harmonising a melody', [{ title: 'IMSLP — Bach, Chorale Harmonisations, BWV 1–438', url: 'https://imslp.org/wiki/Chorale_Harmonisations,_BWV_1-438_(Bach,_Johann_Sebastian)', note: 'The 371 chorales and the rest, free.' }, { title: 'Open Music Theory — Chords in SATB Style', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/chords-in-satb-style/', note: 'A free, openly licensed theory textbook.' }]],
    ['Species counterpoint', [{ title: 'Open Music Theory — Introduction to Species Counterpoint', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/species-counterpoint/', note: 'A free, openly licensed theory textbook.' }, { title: 'Open Music Theory — First-Species Counterpoint', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/first-species-counterpoint/', note: 'A free, openly licensed theory textbook.' }]],
    ['Imitation, canon and fugue', [{ title: 'IMSLP — Bach, Well-Tempered Clavier I (Prelude in C, BWV 846)', url: 'https://imslp.org/wiki/Das_wohltemperierte_Klavier_I,_BWV_846-869_(Bach,_Johann_Sebastian)' }, { title: 'Open Music Theory — High Baroque Fugal Exposition', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/high-baroque-fugal-exposition/', note: 'A free, openly licensed theory textbook.' }]],
    ['Chorale style', [{ title: 'IMSLP — Bach, Chorale Harmonisations, BWV 1–438', url: 'https://imslp.org/wiki/Chorale_Harmonisations,_BWV_1-438_(Bach,_Johann_Sebastian)', note: 'The 371 chorales and the rest, free.' }]],
    ['Checking your own work', [{ title: 'IMSLP — Bach, Chorale Harmonisations, BWV 1–438', url: 'https://imslp.org/wiki/Chorale_Harmonisations,_BWV_1-438_(Bach,_Johann_Sebastian)', note: 'The 371 chorales and the rest, free.' }]],
    ['Why the rules exist', [{ title: 'Open Music Theory — Introduction to Species Counterpoint', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/species-counterpoint/', note: 'A free, openly licensed theory textbook.' }]],
    ],
  },
  {
    name: 'Theory 5 · Form, score and sound',
    lessons: [
    ['Phrase structure, named', [{ title: 'Open Music Theory — The Phrase, Archetypes, and Unique Forms', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/phrase-archetypes-unique-forms/', note: 'A free, openly licensed theory textbook.' }]],
    ['The standard forms', [{ title: 'Open Music Theory — Binary Form', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/binary-form/', note: 'A free, openly licensed theory textbook.' }, { title: 'Open Music Theory — Ternary Form', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/ternary-form/', note: 'A free, openly licensed theory textbook.' }, { title: 'Open Music Theory — Rondo', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/rondo/', note: 'A free, openly licensed theory textbook.' }]],
    ['Score reading', [{ title: 'IMSLP — string quartets', url: 'https://imslp.org/wiki/Category:For_2_violins,_viola,_cello', note: 'Full scores to read.' }, { title: 'IMSLP — Bach, Chorale Harmonisations, BWV 1–438', url: 'https://imslp.org/wiki/Chorale_Harmonisations,_BWV_1-438_(Bach,_Johann_Sebastian)', note: 'The 371 chorales and the rest, free.' }]],
    ['Transposing instruments', [{ title: 'Wikipedia — Transposing instrument', url: 'https://en.wikipedia.org/wiki/Transposing_instrument', note: 'Which instruments transpose, and by how much.' }]],
    ['Reducing a score to two hands', [{ title: 'IMSLP — Bach, Chorale Harmonisations, BWV 1–438', url: 'https://imslp.org/wiki/Chorale_Harmonisations,_BWV_1-438_(Bach,_Johann_Sebastian)', note: 'The 371 chorales and the rest, free.' }]],
    ['The overtone series', [{ title: 'Wikipedia — Harmonic series (music)', url: 'https://en.wikipedia.org/wiki/Harmonic_series_(music)', note: 'The series written out, with the intervals and the out-of-tune partials marked.' }]],
    ['Temperament and tuning', [{ title: 'Fundamentals of Piano Practice — Chromatic Scale and Temperament', url: 'https://fundamentals-of-piano-practice.readthedocs.io/chapter2/CH2.2.html', note: 'Chuan C. Chang\'s free book on how to practise.' }]],
    ['Analysis as a habit', [{ title: 'Open Music Theory — Performing Harmonic Analysis Using the Phrase Model', url: 'https://viva.pressbooks.pub/openmusictheory/chapter/performing-harmonic-analysis-using-the-phrase-model/', note: 'A free, openly licensed theory textbook.' }, { title: 'IMSLP — Notebooks for Anna Magdalena Bach', url: 'https://imslp.org/wiki/Notebooks_for_Anna_Magdalena_Bach_(Bach,_Johann_Sebastian)' }]],
    ],
  },
];

const out = [
  '-- Generated by scripts/curriculums/piano.mjs. Read before running.',
  '-- Apply it with `npm run curriculum piano`, which carries ticks, detail',
  '-- typed at the dashboard and every card\'s review history across the rebuild',
  '-- below. Running this file through wrangler by hand discards them.',
  // Rebuildable without losing its place: the row is created only if it is not
  // already there, and its modules are cleared instead. Deleting the curriculum
  // and reinserting it would take a new position at the end, and curriculum
  // order IS the route through all the routes.
  `insert into curriculums (name, source, status, position, created_at)\n` +
    `  select ${q(NAME)}, ${q(SOURCE)}, 'active',\n` +
    `    (select coalesce(max(position), 0) + 1 from curriculums), ${q(NOW)}\n` +
    `  where not exists (select 1 from curriculums where name = ${q(NAME)});`,
  `update curriculums set source = ${q(SOURCE)} where name = ${q(NAME)};`,

  // Lesson-scoped sources are the script's own and go before the lessons do.
  // ON DELETE CASCADE would cover it wherever foreign keys are enforced — D1
  // enforces them, node:sqlite does not — so it is written out rather than
  // relied upon. The curriculum's own list, where lesson_id is null, is NOT
  // touched: nothing could regenerate it. See migration 0009.
  `delete from sources where lesson_id is not null and curriculum_id = ${CURRICULUM};`,

  // Lessons, then modules. Same reasoning.
  `delete from lessons where module_id in\n` +
    `  (select id from modules where curriculum_id = ${CURRICULUM});`,
  `delete from modules where curriculum_id = ${CURRICULUM};`,
  '',
  '-- CARDS ARE NEVER DELETED HERE. A card carries months of review history and',
  '-- no script can regenerate that, so the rebuild above sets lesson_id to null',
  '-- (migration 0010) and each card is matched again below by its natural key:',
  '-- curriculum, kind and front. Insert what is new, update what exists, and',
  '-- leave every scheduling column alone.',
];

stages.forEach((stage, m) => {
  out.push(
    '',
    `-- ${stage.name}`,
    `insert into modules (curriculum_id, name, position)\n` +
      `  values (${CURRICULUM}, ${q(stage.name)}, ${m + 1});`,
  );

  stage.lessons.forEach(([name, sources = []], l) => {
    out.push(
      `insert into lessons (module_id, name, position, on_route, detail)\n` +
        `  values ((select max(id) from modules), ${q(name)}, ${l + 1}, 1, ${q(detailFor(name))});`,
    );

    sources.forEach((source, s) => {
      out.push(
        `insert into sources (curriculum_id, lesson_id, title, url, note, position)\n` +
          `  values (${CURRICULUM}, ${LESSON}, ${q(source.title)}, ${q(source.url ?? null)},` +
          ` ${q(source.note ?? null)}, ${s + 1});`,
      );
    });

    for (const card of cardsFor(name)) {
      const identity =
        `curriculum_id = ${CURRICULUM} and kind = ${q(card.kind)} and front = ${q(card.front)}`;
      out.push(
        `insert into cards (curriculum_id, lesson_id, kind, front, back, reading, extra,\n` +
          `                   due, stability, difficulty, scheduled_days, learning_steps,\n` +
          `                   reps, lapses, state, last_review, unlocked_on, created_at)\n` +
          `  select ${CURRICULUM}, ${LESSON}, ${q(card.kind)}, ${q(card.front)}, ${q(card.back)},\n` +
          `         ${q(card.reading ?? null)}, ${q(card.extra ?? null)}, ${q(NOW)},\n` +
          `         0, 0, 0, 0, 0, 0, 0, null, null, ${q(NOW)}\n` +
          `  where not exists (select 1 from cards where ${identity});`,
        // Content and the lesson link are the script's; scheduling and
        // unlocked_on are the dashboard's and are not named here.
        `update cards set lesson_id = ${LESSON}, back = ${q(card.back)},\n` +
          `       reading = ${q(card.reading ?? null)}, extra = ${q(card.extra ?? null)}\n` +
          ` where ${identity};`,
      );
    }
  });
});

const strayDetail = Object.keys(detail).filter((key) => !askedDetail.has(key));
const strayCards = Object.keys(cards).filter((key) => !askedCards.has(key));

if (twiceClaimed.length) {
  console.error(`\n${twiceClaimed.length} card(s) are claimed by two lessons:`);
  for (const [front, first, second] of twiceClaimed) {
    console.error(`  · ${front}  —  ${first}  and  ${second}`);
  }
  console.error('\nA card belongs to one lesson. Nothing printed.');
  process.exit(1);
}

if (missing.length) {
  console.error(`\nNo material for ${missing.length} lesson(s):`);
  for (const name of missing) console.error(`  · ${name}`);
  console.error('\nEvery lesson teaches its point in full. Nothing printed.');
  process.exit(1);
}
for (const key of strayDetail) console.error(`! piano-detail.json has no lesson: ${key}`);
for (const key of strayCards) console.error(`! piano-cards.json has no lesson: ${key}`);

console.log(out.join('\n'));

const lessons = stages.reduce((n, s) => n + s.lessons.length, 0);
const cardCount = stages.reduce(
  (n, s) => n + s.lessons.reduce((k, [name]) => k + (cards[name]?.length ?? 0), 0),
  0,
);
console.error(`modules: ${stages.length}  lessons: ${lessons}  cards: ${cardCount}`);
