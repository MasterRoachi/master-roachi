// Builds the Drawing curriculum.
//
// Source: scripts/curriculums/drawing.md, which is the plan and the argument.
// The material is in drawing-detail.json, for the reason japanese.mjs gives:
// prose full of apostrophes and quotation marks does not belong inside a JS
// template literal, where one stray backtick is a syntax error in a 280-lesson
// script.
//
// REWRITTEN 2026-10-14. The first version was 8 stages and 64 MILESTONES — not
// lessons: each entry was a count ("100 thirty-second gestures") with a
// paragraph beside it, median 568 characters. Superseded by the standing ruling
// that every lesson teaches its point in full and then directs practice. The
// counts survive, because in this subject the quantity IS the method; what
// changed is that the teaching now precedes the count instead of pointing at a
// book.
//
// HIS FOUR RULINGS, 2026-10-14:
//   1. THROUGH COLOUR, LIGHT AND ILLUSTRATION. Not drawing-stops-at-value.
//   2. DIGITAL FIRST, ON THE TABLET. Not paper-first, which was recommended.
//      Every exercise here is specified for a screenless tablet and Krita, and
//      the no-undo discipline paper gave for free is imposed deliberately.
//   3. THE FAMOUS ARTISTS COURSE IS ONE REFERENCE AMONG MANY — lessons 1-16
//      are cited where they are best; 17-24 are excluded as 1960s commercial
//      practice.
//   4. NO CARD DECK. The second curriculum without one, after Godot. Drawing is
//      motor skill and judgement; the vocabulary is carried by the lessons.
//
// REVISED 2026-12-24, after a soundness check, on his approval: a dozen factual
// corrections (Bridgman, not Hogarth, for the six folds; Loomis' canon; the
// ellipse's centre; the horse's single flight at the gallop; the highlight and
// reflected light), seventeen shifted tables, exact pages for the free sites,
// Wikimedia Commons pictures, the lessons made neutral for two people studying
// together, Drawabox's 50% rule moved to stage 1, and a finished piece at the
// end of every stage. Stage 1 no longer describes one machine: the tablet
// diagnosis is taught as a general method with a real Linux case.
//
// Prints SQL. Nothing is executed here — `npm run curriculum drawing`.

import detail from './drawing-detail.json' with { type: 'json' };

const SOURCE = 'scripts/curriculums/drawing.md';
const NAME = 'Drawing';
/** SQL single-quoted string. An apostrophe in a title ends the literal early. */
const q = (value) =>
  value === null || value === undefined ? 'null' : `'${String(value).replace(/'/g, "''")}'`;

const NOW = new Date().toISOString();
const CURRICULUM = `(select id from curriculums where name = ${q(NAME)})`;
/** The lesson just inserted. The other scripts use the same trick. */
const LESSON = '(select max(id) from lessons)';

/** Every key asked for, so a stray one in the data file can be found. */
const askedDetail = new Set();
const missing = [];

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

/** Keys in the data file that no lesson asked for — a rename left behind. */
const strays = () => Object.keys(detail).filter((key) => !askedDetail.has(key));

/**
 * A lesson is either a bare name or [name, sources]. Sources are per-lesson
 * rows in `sources`; the curriculum's OWN list (lesson_id is null) is
 * dashboard-owned and no script regenerates it.
 */
const nameOf = (lesson) => (Array.isArray(lesson) ? lesson[0] : lesson);
const sourcesOf = (lesson) => (Array.isArray(lesson) ? (lesson[1] ?? []) : []);

const stages = [
  {
    name: '1 · The tablet',
    lessons: [
      ['What this curriculum is for', [{ title: 'design/cinematic-and-dialogue-visual-system.md', note: 'The five visual registers. Registers 1 and 3 -- high-resolution portraits and illustrated tableaux -- are what this curriculum exists to make possible.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }, { title: 'design/characters.md', note: 'The cast. Identity, costume and equipment come from here and from Terrath canon.' }]],
      ['Drawing for fun', [{ title: 'Drawabox -- the 50% rule', url: 'https://drawabox.com/lesson/0/2/50percent', note: 'The rule as Drawabox states it, at the very start of its course: half your drawing time is for drawing for its own sake.' }]],
      ['The tablet, and what it actually is', [{ title: 'Krita manual', url: 'https://docs.krita.org/en/', note: 'Free and complete. Tablet settings, brush engines, layers, colour management.' }, { title: 'Ctrl+Paint', url: 'https://www.ctrlpaint.com/library', note: 'A free digital-painting video library built for exactly this transition -- traditional fundamentals onto a tablet.' }]],
      ['When the tablet seems not to work', [{ title: 'Krita manual', url: 'https://docs.krita.org/en/', note: 'Free and complete. Tablet settings, brush engines, layers, colour management.' }]],
      ['Pressure, tilt and the curve', [{ title: 'Krita manual', url: 'https://docs.krita.org/en/', note: 'Free and complete. Tablet settings, brush engines, layers, colour management.' }, { title: 'Ctrl+Paint', url: 'https://www.ctrlpaint.com/library', note: 'A free digital-painting video library built for exactly this transition -- traditional fundamentals onto a tablet.' }]],
      ['Mapping the active area', [{ title: 'Krita manual', url: 'https://docs.krita.org/en/', note: 'Free and complete. Tablet settings, brush engines, layers, colour management.' }]],
      ['Krita, and why it is the one', [{ title: 'Krita manual', url: 'https://docs.krita.org/en/', note: 'Free and complete. Tablet settings, brush engines, layers, colour management.' }, { title: 'Ctrl+Paint', url: 'https://www.ctrlpaint.com/library', note: 'A free digital-painting video library built for exactly this transition -- traditional fundamentals onto a tablet.' }]],
      ['The canvas, and what size to work at', [{ title: 'Krita manual', url: 'https://docs.krita.org/en/', note: 'Free and complete. Tablet settings, brush engines, layers, colour management.' }, { title: 'Ctrl+Paint', url: 'https://www.ctrlpaint.com/library', note: 'A free digital-painting video library built for exactly this transition -- traditional fundamentals onto a tablet.' }]],
      ['Brushes: the five that matter', [{ title: 'Krita manual', url: 'https://docs.krita.org/en/', note: 'Free and complete. Tablet settings, brush engines, layers, colour management.' }, { title: 'Ctrl+Paint', url: 'https://www.ctrlpaint.com/library', note: 'A free digital-painting video library built for exactly this transition -- traditional fundamentals onto a tablet.' }]],
      ['Layers, and not hiding behind them', [{ title: 'Krita manual', url: 'https://docs.krita.org/en/', note: 'Free and complete. Tablet settings, brush engines, layers, colour management.' }, { title: 'Ctrl+Paint', url: 'https://www.ctrlpaint.com/library', note: 'A free digital-painting video library built for exactly this transition -- traditional fundamentals onto a tablet.' }]],
      ['Hand-eye separation', [{ title: 'Ctrl+Paint', url: 'https://www.ctrlpaint.com/library', note: 'A free digital-painting video library built for exactly this transition -- traditional fundamentals onto a tablet.' }, { title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }]],
      ['The flip, the zoom and the greyscale check', [{ title: 'Krita manual', url: 'https://docs.krita.org/en/', note: 'Free and complete. Tablet settings, brush engines, layers, colour management.' }, { title: 'Loomis, The Eye of the Painter', note: 'Seeing: unity, simplicity, design, colour, honesty. The nearest thing here to a book about light.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }]],
      ['Undo, and the rule about it', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Ctrl+Paint', url: 'https://www.ctrlpaint.com/library', note: 'A free digital-painting video library built for exactly this transition -- traditional fundamentals onto a tablet.' }]],
      ['Files, versions and the sketchbook', [{ title: 'Krita manual', url: 'https://docs.krita.org/en/', note: 'Free and complete. Tablet settings, brush engines, layers, colour management.' }, { title: 'Nicolaides, The Natural Way to Draw', note: 'A scheduled course in contour and gesture. The schedule is the book; reading it without doing it teaches nothing.' }]],
    ],
  },
  {
    name: '2 · The line',
    lessons: [
      ['What a line is', [{ title: 'Crane, Line and Form', note: 'Victorian, short, and the best short book on what a line is for.' }, { title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Borgman, Pen and Pencil Drawing Techniques', note: 'Ink and line technique -- hatching, stipple, the marks that build tone without a grey.' }]],
      ['The stabiliser argument', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Krita manual', url: 'https://docs.krita.org/en/', note: 'Free and complete. Tablet settings, brush engines, layers, colour management.' }, { title: 'Ctrl+Paint', url: 'https://www.ctrlpaint.com/library', note: 'A free digital-painting video library built for exactly this transition -- traditional fundamentals onto a tablet.' }]],
      ['The ghosted line', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }]],
      ['Arcs, curves and the elbow', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Vilppu, Drawing Manual', note: 'Gesture and the sphere-box-cylinder approach to the figure. The spine of stages 5 and 6.' }]],
      ['Ellipses', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }]],
      ['Line weight, and what it is for', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Crane, Line and Form', note: 'Victorian, short, and the best short book on what a line is for.' }, { title: 'Borgman, Pen and Pencil Drawing Techniques', note: 'Ink and line technique -- hatching, stipple, the marks that build tone without a grey.' }]],
      ['Hatching, and tone without a grey', [{ title: 'Guptill, Sketching and Rendering in Pencil', note: 'Graphite technique: stroke, tone, texture, and the rendering vocabulary stage 14 needs.' }, { title: 'Borgman, Pen and Pencil Drawing Techniques', note: 'Ink and line technique -- hatching, stipple, the marks that build tone without a grey.' }, { title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Famous Artists Course, lesson 15: Advanced line drawing and tonal painting', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['Aiming, and hitting the point', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }]],
      ['Sighting and measuring', [{ title: 'Edwards, The New Drawing on the Right Side of the Brain', note: 'The course built to break symbol-drawing. Its pre-instruction drawings exist to be compared against at the end.' }, { title: 'Dodson, Keys to Drawing', note: 'Exercise-led and unusually honest about what beginners actually do wrong.' }, { title: 'Civardi, Drawing Portraits: Faces and Figures', note: 'Portraiture from observation, with proportion measured rather than felt.' }]],
      ['Negative space', [{ title: 'Edwards, The New Drawing on the Right Side of the Brain', note: 'The course built to break symbol-drawing. Its pre-instruction drawings exist to be compared against at the end.' }, { title: 'Dodson, Keys to Drawing', note: 'Exercise-led and unusually honest about what beginners actually do wrong.' }, { title: 'Harding, On Drawing Trees and Nature', note: 'An 1800s manual on foliage, trees and landscape structure. Still unmatched on trees.' }]],
      ['Blind and modified contour', [{ title: 'Nicolaides, The Natural Way to Draw', note: 'A scheduled course in contour and gesture. The schedule is the book; reading it without doing it teaches nothing.' }, { title: 'Edwards, The New Drawing on the Right Side of the Brain', note: 'The course built to break symbol-drawing. Its pre-instruction drawings exist to be compared against at the end.' }]],
      ['Line economy', [{ title: 'Crane, Line and Form', note: 'Victorian, short, and the best short book on what a line is for.' }, { title: 'Dodson, Keys to Drawing', note: 'Exercise-led and unusually honest about what beginners actually do wrong.' }, { title: 'Mattesi, Force: The Key to Capturing Life Through Drawing', note: 'Rhythm and directional energy. The modern counterpart to gesture and the best book here on why a drawing feels alive.' }]],
      ['Warm-ups worth the time', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Proko -- Figure Drawing Fundamentals', url: 'https://www.proko.com/course/figure-drawing-fundamentals', note: '32 of its 57 lessons are free, about 5 hours against the paid 15. The modern video companion to Loomis and Bridgman.' }]],
      ['The line checklist', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Crane, Line and Form', note: 'Victorian, short, and the best short book on what a line is for.' }, { title: 'Nicolaides, The Natural Way to Draw', note: 'A scheduled course in contour and gesture. The schedule is the book; reading it without doing it teaches nothing.' }]],
    ],
  },
  {
    name: '3 · Form in space',
    lessons: [
      ['Why form comes before everything', [{ title: 'Vilppu, Drawing Manual', note: 'Gesture and the sphere-box-cylinder approach to the figure. The spine of stages 5 and 6.' }, { title: 'Loomis, Successful Drawing', note: 'Perspective, proportion and lighting, applied. Carries more of stage 4 than it should have to, for want of a modern book such as Robertson\'s.' }, { title: 'Famous Artists Course, lesson 2: Form -- the basis of drawing', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['The box, and three-point space', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }]],
      ['The 250-box discipline', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }]],
      ['Checking convergence', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Norling, Perspective Made Easy', note: 'The gentlest route into one-, two- and three-point perspective.' }, { title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }]],
      ['The cylinder', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Vilppu, Drawing Manual', note: 'Gesture and the sphere-box-cylinder approach to the figure. The spine of stages 5 and 6.' }]],
      ['The sphere, and why it is hardest', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Loomis, Drawing the Head and Hands', note: 'The ball-and-plane head. The standard construction, and still the best.' }, { title: 'Vilppu, Drawing Manual', note: 'Gesture and the sphere-box-cylinder approach to the figure. The spine of stages 5 and 6.' }]],
      ['Cross-contour', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Hogarth, Dynamic Anatomy', note: 'Anatomy drawn for expression rather than for accuracy. Dramatic, and knows it.' }]],
      ['Foreshortening', [{ title: 'Hogarth, Dynamic Figure Drawing', note: 'The figure in deep space and extreme foreshortening.' }, { title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Vilppu, Figure Drawing', note: 'The figure built from construction rather than from outline.' }]],
      ['Form intersections', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }]],
      ['Organic form', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Vilppu, Drawing Manual', note: 'Gesture and the sphere-box-cylinder approach to the figure. The spine of stages 5 and 6.' }, { title: 'Vilppu, Drawing Animals', note: 'Gesture and construction applied to animals, in the same language as his figure work.' }]],
      ['Texture is form', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Famous Artists Course, lesson 9: Creating variety in forms, textures and surfaces', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['Drawing through', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Hogarth, Dynamic Figure Drawing', note: 'The figure in deep space and extreme foreshortening.' }, { title: 'Vilppu, Figure Drawing', note: 'The figure built from construction rather than from outline.' }]],
      ['Scale and the ground plane', [{ title: 'Norling, Perspective Made Easy', note: 'The gentlest route into one-, two- and three-point perspective.' }, { title: 'Loomis, Successful Drawing', note: 'Perspective, proportion and lighting, applied. Carries more of stage 4 than it should have to, for want of a modern book such as Robertson\'s.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }]],
      ['Building a thing from primitives', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Loomis, Successful Drawing', note: 'Perspective, proportion and lighting, applied. Carries more of stage 4 than it should have to, for want of a modern book such as Robertson\'s.' }, { title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }]],
      ['The construction checklist', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Vilppu, Drawing Manual', note: 'Gesture and the sphere-box-cylinder approach to the figure. The spine of stages 5 and 6.' }, { title: 'Loomis, Successful Drawing', note: 'Perspective, proportion and lighting, applied. Carries more of stage 4 than it should have to, for want of a modern book such as Robertson\'s.' }]],
    ],
  },
  {
    name: '4 · Perspective',
    lessons: [
      ['Why constructed perspective, after freehand', [{ title: 'Norling, Perspective Made Easy', note: 'The gentlest route into one-, two- and three-point perspective.' }, { title: 'Loomis, Successful Drawing', note: 'Perspective, proportion and lighting, applied. Carries more of stage 4 than it should have to, for want of a modern book such as Robertson\'s.' }, { title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }]],
      ['The station point and the cone of vision', [{ title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }, { title: 'Famous Artists Course, lesson 10: Perspective for the artist', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['One-point', [{ title: 'Norling, Perspective Made Easy', note: 'The gentlest route into one-, two- and three-point perspective.' }, { title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }, { title: 'Famous Artists Course, lesson 10: Perspective for the artist', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['Two-point', [{ title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }, { title: 'Norling, Perspective Made Easy', note: 'The gentlest route into one-, two- and three-point perspective.' }, { title: 'Loomis, Successful Drawing', note: 'Perspective, proportion and lighting, applied. Carries more of stage 4 than it should have to, for want of a modern book such as Robertson\'s.' }]],
      ['Three-point, and when verticals converge', [{ title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }, { title: 'Hogarth, Dynamic Figure Drawing', note: 'The figure in deep space and extreme foreshortening.' }]],
      ['Measuring heights anywhere', [{ title: 'Norling, Perspective Made Easy', note: 'The gentlest route into one-, two- and three-point perspective.' }, { title: 'Loomis, Successful Drawing', note: 'Perspective, proportion and lighting, applied. Carries more of stage 4 than it should have to, for want of a modern book such as Robertson\'s.' }, { title: 'Famous Artists Course, lesson 10: Perspective for the artist', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['Dividing and multiplying', [{ title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }, { title: 'Loomis, Successful Drawing', note: 'Perspective, proportion and lighting, applied. Carries more of stage 4 than it should have to, for want of a modern book such as Robertson\'s.' }]],
      ['Circles in perspective', [{ title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }, { title: 'Norling, Perspective Made Easy', note: 'The gentlest route into one-, two- and three-point perspective.' }]],
      ['Inclined planes', [{ title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }, { title: 'Norling, Perspective Made Easy', note: 'The gentlest route into one-, two- and three-point perspective.' }]],
      ['Shadows in perspective', [{ title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }, { title: 'Loomis, Successful Drawing', note: 'Perspective, proportion and lighting, applied. Carries more of stage 4 than it should have to, for want of a modern book such as Robertson\'s.' }, { title: 'Loomis, The Eye of the Painter', note: 'Seeing: unity, simplicity, design, colour, honesty. The nearest thing here to a book about light.' }]],
      ['Reflections', [{ title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }, { title: 'Hamm, Drawing Scenery: Seascapes and Landscapes', note: 'Landscape composition and the structure of natural forms.' }]],
      ['Freehand against constructed', [{ title: 'Loomis, Successful Drawing', note: 'Perspective, proportion and lighting, applied. Carries more of stage 4 than it should have to, for want of a modern book such as Robertson\'s.' }, { title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Krita manual', url: 'https://docs.krita.org/en/', note: 'Free and complete. Tablet settings, brush engines, layers, colour management.' }]],
      ['Perspective\'s failures', [{ title: 'Hogarth, Dynamic Figure Drawing', note: 'The figure in deep space and extreme foreshortening.' }, { title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }, { title: 'Loomis, Successful Drawing', note: 'Perspective, proportion and lighting, applied. Carries more of stage 4 than it should have to, for want of a modern book such as Robertson\'s.' }]],
      ['The perspective checklist', [{ title: 'D\'Amelio, Perspective Drawing Handbook', note: 'Short, clear and complete on the system itself. Old-fashioned and correct.' }, { title: 'Norling, Perspective Made Easy', note: 'The gentlest route into one-, two- and three-point perspective.' }, { title: 'Loomis, Successful Drawing', note: 'Perspective, proportion and lighting, applied. Carries more of stage 4 than it should have to, for want of a modern book such as Robertson\'s.' }]],
    ],
  },
  {
    name: '5 · Gesture and force',
    lessons: [
      ['What gesture is', [{ title: 'Vilppu, Drawing Manual', note: 'Gesture and the sphere-box-cylinder approach to the figure. The spine of stages 5 and 6.' }, { title: 'Nicolaides, The Natural Way to Draw', note: 'A scheduled course in contour and gesture. The schedule is the book; reading it without doing it teaches nothing.' }, { title: 'Mattesi, Force: The Key to Capturing Life Through Drawing', note: 'Rhythm and directional energy. The modern counterpart to gesture and the best book here on why a drawing feels alive.' }, { title: 'Famous Artists Course, lesson 5: Drawing the human figure in motion', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['The line of action', [{ title: 'Vilppu, Drawing Manual', note: 'Gesture and the sphere-box-cylinder approach to the figure. The spine of stages 5 and 6.' }, { title: 'Loomis, Figure Drawing For All It\'s Worth', note: 'The mannequin, the proportion canons and the construction method. Public domain.' }, { title: 'Proko -- Figure Drawing Fundamentals', url: 'https://www.proko.com/course/figure-drawing-fundamentals', note: '32 of its 57 lessons are free, about 5 hours against the paid 15. The modern video companion to Loomis and Bridgman.' }]],
      ['Thirty seconds', [{ title: 'Line of Action', url: 'https://line-of-action.com', note: 'Free timed reference: figures, animals, hands and feet, faces and expressions. Clothed or nude, any age, any build, any duration.' }, { title: 'Quickposes', url: 'https://quickposes.com', note: 'Free timed reference, with per-body-part sessions -- hands alone, feet alone -- which Line of Action does less well.' }, { title: 'Croquis Cafe', url: 'https://www.youtube.com/user/onairvideo', note: 'Free life-class video in the traditional format: 1-2 minute gestures, 5-minute poses, 10-minute studies. A moving model, which a photograph is not.' }, { title: 'Vilppu, Drawing Manual', note: 'Gesture and the sphere-box-cylinder approach to the figure. The spine of stages 5 and 6.' }]],
      ['Force, and directional energy', [{ title: 'Mattesi, Force: The Key to Capturing Life Through Drawing', note: 'Rhythm and directional energy. The modern counterpart to gesture and the best book here on why a drawing feels alive.' }, { title: 'Vilppu, Drawing Manual', note: 'Gesture and the sphere-box-cylinder approach to the figure. The spine of stages 5 and 6.' }]],
      ['Weight and balance', [{ title: 'Bridgman, The Human Machine', note: 'The body as mechanism: what moves, around what, and how far.' }, { title: 'Loomis, Figure Drawing For All It\'s Worth', note: 'The mannequin, the proportion canons and the construction method. Public domain.' }, { title: 'Williams, The Animator\'s Survival Kit', note: 'The standard animation text. Timing, spacing, anticipation and overlap -- and Shepherds animates at 12 fps, so it is not optional.' }]],
      ['The three masses', [{ title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Vilppu, Figure Drawing', note: 'The figure built from construction rather than from outline.' }, { title: 'Loomis, Figure Drawing For All It\'s Worth', note: 'The mannequin, the proportion canons and the construction method. Public domain.' }]],
      ['Exaggeration, and how far', [{ title: 'Mattesi, Force: The Key to Capturing Life Through Drawing', note: 'Rhythm and directional energy. The modern counterpart to gesture and the best book here on why a drawing feels alive.' }, { title: 'Hogarth, Dynamic Figure Drawing', note: 'The figure in deep space and extreme foreshortening.' }, { title: 'Hamm, Drawing the Head and Figure', note: 'Dense, diagrammatic, and very fast to use as a check.' }]],
      ['Gesture of an action, not a pose', [{ title: 'Williams, The Animator\'s Survival Kit', note: 'The standard animation text. Timing, spacing, anticipation and overlap -- and Shepherds animates at 12 fps, so it is not optional.' }, { title: 'Muybridge, The Human Figure in Motion', note: 'The 1887 photographic sequences every motion reference descends from. Sequential frames of real bodies, which is what an animator needs and what a pose site cannot give.' }, { title: 'Mattesi, Force: The Key to Capturing Life Through Drawing', note: 'Rhythm and directional energy. The modern counterpart to gesture and the best book here on why a drawing feels alive.' }]],
      ['Gesture in animals', [{ title: 'Vilppu, Drawing Animals', note: 'Gesture and construction applied to animals, in the same language as his figure work.' }, { title: 'Hultgren, The Art of Animal Drawing', note: 'Construction, action and caricature of animals, by a Disney animator. The best single animal book here.' }, { title: 'Muybridge, The Human Figure in Motion', note: 'The 1887 photographic sequences every motion reference descends from. Sequential frames of real bodies, which is what an animator needs and what a pose site cannot give.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }]],
      ['Gesture failures', [{ title: 'Vilppu, Drawing Manual', note: 'Gesture and the sphere-box-cylinder approach to the figure. The spine of stages 5 and 6.' }, { title: 'Mattesi, Force: The Key to Capturing Life Through Drawing', note: 'Rhythm and directional energy. The modern counterpart to gesture and the best book here on why a drawing feels alive.' }, { title: 'Nicolaides, The Natural Way to Draw', note: 'A scheduled course in contour and gesture. The schedule is the book; reading it without doing it teaches nothing.' }]],
      ['The gesture checklist', [{ title: 'Vilppu, Drawing Manual', note: 'Gesture and the sphere-box-cylinder approach to the figure. The spine of stages 5 and 6.' }, { title: 'Mattesi, Force: The Key to Capturing Life Through Drawing', note: 'Rhythm and directional energy. The modern counterpart to gesture and the best book here on why a drawing feels alive.' }, { title: 'Line of Action', url: 'https://line-of-action.com', note: 'Free timed reference: figures, animals, hands and feet, faces and expressions. Clothed or nude, any age, any build, any duration.' }]],
    ],
  },
  {
    name: '6 · The figure constructed',
    lessons: [
      ['From gesture to construction', [{ title: 'Vilppu, Figure Drawing', note: 'The figure built from construction rather than from outline.' }, { title: 'Loomis, Figure Drawing For All It\'s Worth', note: 'The mannequin, the proportion canons and the construction method. Public domain.' }, { title: 'Mattesi, Force: The Key to Capturing Life Through Drawing', note: 'Rhythm and directional energy. The modern counterpart to gesture and the best book here on why a drawing feels alive.' }]],
      ['Proportion, and which canon', [{ title: 'Loomis, Figure Drawing For All It\'s Worth', note: 'The mannequin, the proportion canons and the construction method. Public domain.' }, { title: 'Hamm, Drawing the Head and Figure', note: 'Dense, diagrammatic, and very fast to use as a check.' }, { title: 'Civardi, Drawing Portraits: Faces and Figures', note: 'Portraiture from observation, with proportion measured rather than felt.' }, { title: 'Famous Artists Course, lesson 4: Drawing the human form', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['The Loomis mannequin', [{ title: 'Loomis, Figure Drawing For All It\'s Worth', note: 'The mannequin, the proportion canons and the construction method. Public domain.' }, { title: 'Loomis, Fun With A Pencil', note: 'The gentlest introduction to constructed heads and figures.' }, { title: 'Tiner, Figure Drawing without Models', note: 'Drawing the figure from imagination, which is what character design actually requires.' }]],
      ['The rib cage and pelvis', [{ title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Vilppu, Figure Drawing', note: 'The figure built from construction rather than from outline.' }]],
      ['The spine, and what bends', [{ title: 'Bridgman, The Human Machine', note: 'The body as mechanism: what moves, around what, and how far.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Simblet, Anatomy for the Artist', note: 'Photographs of real bodies beside the anatomy, which is what makes it useful next to Goldfinger.' }]],
      ['The shoulder girdle', [{ title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Bridgman, The Human Machine', note: 'The body as mechanism: what moves, around what, and how far.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }]],
      ['Landmarks you can feel', [{ title: 'Simblet, Anatomy for the Artist', note: 'Photographs of real bodies beside the anatomy, which is what makes it useful next to Goldfinger.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }]],
      ['Men, women, children and age', [{ title: 'Loomis, Figure Drawing For All It\'s Worth', note: 'The mannequin, the proportion canons and the construction method. Public domain.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Simblet, Anatomy for the Artist', note: 'Photographs of real bodies beside the anatomy, which is what makes it useful next to Goldfinger.' }, { title: 'design/characters.md', note: 'The cast. Identity, costume and equipment come from here and from Terrath canon.' }]],
      ['Foreshortening the whole figure', [{ title: 'Hogarth, Dynamic Figure Drawing', note: 'The figure in deep space and extreme foreshortening.' }, { title: 'Vilppu, Figure Drawing', note: 'The figure built from construction rather than from outline.' }, { title: 'Loomis, Figure Drawing For All It\'s Worth', note: 'The mannequin, the proportion canons and the construction method. Public domain.' }]],
      ['The eight standing directions', [{ title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }, { title: 'Tiner, Figure Drawing without Models', note: 'Drawing the figure from imagination, which is what character design actually requires.' }, { title: 'Loomis, Figure Drawing For All It\'s Worth', note: 'The mannequin, the proportion canons and the construction method. Public domain.' }]],
      ['The figure from imagination', [{ title: 'Tiner, Figure Drawing without Models', note: 'Drawing the figure from imagination, which is what character design actually requires.' }, { title: 'Loomis, Figure Drawing For All It\'s Worth', note: 'The mannequin, the proportion canons and the construction method. Public domain.' }, { title: 'Hogarth, Dynamic Figure Drawing', note: 'The figure in deep space and extreme foreshortening.' }]],
      ['Proportion errors, found', [{ title: 'Loomis, Figure Drawing For All It\'s Worth', note: 'The mannequin, the proportion canons and the construction method. Public domain.' }, { title: 'Civardi, Drawing Portraits: Faces and Figures', note: 'Portraiture from observation, with proportion measured rather than felt.' }, { title: 'Hamm, Drawing the Head and Figure', note: 'Dense, diagrammatic, and very fast to use as a check.' }]],
      ['The figure checklist', [{ title: 'Loomis, Figure Drawing For All It\'s Worth', note: 'The mannequin, the proportion canons and the construction method. Public domain.' }, { title: 'Vilppu, Figure Drawing', note: 'The figure built from construction rather than from outline.' }, { title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }]],
    ],
  },
  {
    name: '7 · Anatomy: the torso',
    lessons: [
      ['How to study anatomy', [{ title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Simblet, Anatomy for the Artist', note: 'Photographs of real bodies beside the anatomy, which is what makes it useful next to Goldfinger.' }, { title: 'Leeuwe, How to Learn Anatomy', note: 'Short, modern, and organised as a study plan rather than an atlas.' }]],
      ['The skeleton of the torso', [{ title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Simblet, Anatomy for the Artist', note: 'Photographs of real bodies beside the anatomy, which is what makes it useful next to Goldfinger.' }, { title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }]],
      ['The chest', [{ title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Hogarth, Dynamic Anatomy', note: 'Anatomy drawn for expression rather than for accuracy. Dramatic, and knows it.' }]],
      ['The back', [{ title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Hogarth, Dynamic Anatomy', note: 'Anatomy drawn for expression rather than for accuracy. Dramatic, and knows it.' }, { title: 'Simblet, Anatomy for the Artist', note: 'Photographs of real bodies beside the anatomy, which is what makes it useful next to Goldfinger.' }]],
      ['The abdomen and the flank', [{ title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Simblet, Anatomy for the Artist', note: 'Photographs of real bodies beside the anatomy, which is what makes it useful next to Goldfinger.' }]],
      ['The neck', [{ title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Loomis, Drawing the Head and Hands', note: 'The ball-and-plane head. The standard construction, and still the best.' }]],
      ['What shows at a distance', [{ title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }, { title: 'Loomis, Figure Drawing For All It\'s Worth', note: 'The mannequin, the proportion canons and the construction method. Public domain.' }]],
      ['The torso checklist', [{ title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Simblet, Anatomy for the Artist', note: 'Photographs of real bodies beside the anatomy, which is what makes it useful next to Goldfinger.' }]],
    ],
  },
  {
    name: '8 · Anatomy: the limbs',
    lessons: [
      ['The arm\'s skeleton', [{ title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Simblet, Anatomy for the Artist', note: 'Photographs of real bodies beside the anatomy, which is what makes it useful next to Goldfinger.' }]],
      ['Pronation and supination', [{ title: 'Bridgman, The Human Machine', note: 'The body as mechanism: what moves, around what, and how far.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Hogarth, Dynamic Anatomy', note: 'Anatomy drawn for expression rather than for accuracy. Dramatic, and knows it.' }]],
      ['The shoulder and upper arm', [{ title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Hogarth, Dynamic Anatomy', note: 'Anatomy drawn for expression rather than for accuracy. Dramatic, and knows it.' }]],
      ['The leg\'s skeleton', [{ title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Simblet, Anatomy for the Artist', note: 'Photographs of real bodies beside the anatomy, which is what makes it useful next to Goldfinger.' }]],
      ['The thigh and the hip', [{ title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Hogarth, Dynamic Anatomy', note: 'Anatomy drawn for expression rather than for accuracy. Dramatic, and knows it.' }]],
      ['The knee, the calf and the ankle', [{ title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Simblet, Anatomy for the Artist', note: 'Photographs of real bodies beside the anatomy, which is what makes it useful next to Goldfinger.' }]],
      ['Muscle in action', [{ title: 'Bridgman, The Human Machine', note: 'The body as mechanism: what moves, around what, and how far.' }, { title: 'Hogarth, Dynamic Anatomy', note: 'Anatomy drawn for expression rather than for accuracy. Dramatic, and knows it.' }, { title: 'Mattesi, Force: The Key to Capturing Life Through Drawing', note: 'Rhythm and directional energy. The modern counterpart to gesture and the best book here on why a drawing feels alive.' }, { title: 'Simblet, Anatomy for the Artist', note: 'Photographs of real bodies beside the anatomy, which is what makes it useful next to Goldfinger.' }]],
      ['The limbs checklist', [{ title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Leeuwe, How to Learn Anatomy', note: 'Short, modern, and organised as a study plan rather than an atlas.' }]],
    ],
  },
  {
    name: '9 · Hands and feet',
    lessons: [
      ['Why hands are hard', [{ title: 'Hogarth, Drawing Dynamic Hands', note: 'The whole of stage 9, and the strongest book in this course on hands.' }, { title: 'Loomis, Drawing the Head and Hands', note: 'The ball-and-plane head. The standard construction, and still the best.' }, { title: 'Famous Artists Course, lesson 6: Constructing the head and hands', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['The hand\'s structure', [{ title: 'Hogarth, Drawing Dynamic Hands', note: 'The whole of stage 9, and the strongest book in this course on hands.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }]],
      ['Fingers, and the gesture of a hand', [{ title: 'Hogarth, Drawing Dynamic Hands', note: 'The whole of stage 9, and the strongest book in this course on hands.' }, { title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Quickposes', url: 'https://quickposes.com', note: 'Free timed reference, with per-body-part sessions -- hands alone, feet alone -- which Line of Action does less well.' }]],
      ['Feet, and standing', [{ title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Bridgman, Constructive Anatomy', note: 'Anatomy as interlocking masses and wedges rather than as a list of muscles. Public domain.' }, { title: 'Hogarth, Drawing Dynamic Hands', note: 'The whole of stage 9, and the strongest book in this course on hands.' }]],
      ['Hands and feet at small sizes', [{ title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }, { title: 'Loomis, Figure Drawing For All It\'s Worth', note: 'The mannequin, the proportion canons and the construction method. Public domain.' }, { title: 'Grafton, Ancient and Medieval Arms and Armor', note: 'A plate book of real arms and armour. The ban on inventing equipment is why it matters.' }]],
      ['The hands and feet checklist', [{ title: 'Hogarth, Drawing Dynamic Hands', note: 'The whole of stage 9, and the strongest book in this course on hands.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Quickposes', url: 'https://quickposes.com', note: 'Free timed reference, with per-body-part sessions -- hands alone, feet alone -- which Line of Action does less well.' }]],
    ],
  },
  {
    name: '10 · The head and the face',
    lessons: [
      ['Why the head is hardest', [{ title: 'Loomis, Drawing the Head and Hands', note: 'The ball-and-plane head. The standard construction, and still the best.' }, { title: 'Hogarth, Drawing the Human Head', note: 'The head in every rotation, with the planes made explicit.' }, { title: 'Edwards, The New Drawing on the Right Side of the Brain', note: 'The course built to break symbol-drawing. Its pre-instruction drawings exist to be compared against at the end.' }]],
      ['The ball and plane', [{ title: 'Loomis, Drawing the Head and Hands', note: 'The ball-and-plane head. The standard construction, and still the best.' }, { title: 'Loomis, Fun With A Pencil', note: 'The gentlest introduction to constructed heads and figures.' }, { title: 'Hamm, Drawing the Head and Figure', note: 'Dense, diagrammatic, and very fast to use as a check.' }, { title: 'Famous Artists Course, lesson 6: Constructing the head and hands', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['The skull', [{ title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'Hogarth, Drawing the Human Head', note: 'The head in every rotation, with the planes made explicit.' }, { title: 'Simblet, Anatomy for the Artist', note: 'Photographs of real bodies beside the anatomy, which is what makes it useful next to Goldfinger.' }]],
      ['The head\'s proportions', [{ title: 'Loomis, Drawing the Head and Hands', note: 'The ball-and-plane head. The standard construction, and still the best.' }, { title: 'Civardi, Drawing Portraits: Faces and Figures', note: 'Portraiture from observation, with proportion measured rather than felt.' }, { title: 'Hamm, Drawing the Head and Figure', note: 'Dense, diagrammatic, and very fast to use as a check.' }]],
      ['The planes of the head', [{ title: 'Hogarth, Drawing the Human Head', note: 'The head in every rotation, with the planes made explicit.' }, { title: 'Loomis, Drawing the Head and Hands', note: 'The ball-and-plane head. The standard construction, and still the best.' }, { title: 'Parks, Secrets to Drawing Realistic Faces', note: 'Feature by feature, rendered. Useful where Loomis is structural.' }]],
      ['The eye', [{ title: 'Loomis, Drawing the Head and Hands', note: 'The ball-and-plane head. The standard construction, and still the best.' }, { title: 'Parks, Secrets to Drawing Realistic Faces', note: 'Feature by feature, rendered. Useful where Loomis is structural.' }, { title: 'Faigin, The Artist\'s Complete Guide to Facial Expression', note: 'The anatomy of each emotion, muscle by muscle, including which expressions cannot be faked. Nothing else here is close.' }, { title: 'Civardi, Drawing Portraits: Faces and Figures', note: 'Portraiture from observation, with proportion measured rather than felt.' }]],
      ['The nose and the mouth', [{ title: 'Loomis, Drawing the Head and Hands', note: 'The ball-and-plane head. The standard construction, and still the best.' }, { title: 'Parks, Secrets to Drawing Realistic Faces', note: 'Feature by feature, rendered. Useful where Loomis is structural.' }, { title: 'Faigin, The Artist\'s Complete Guide to Facial Expression', note: 'The anatomy of each emotion, muscle by muscle, including which expressions cannot be faked. Nothing else here is close.' }]],
      ['The ear, and hair', [{ title: 'Loomis, Drawing the Head and Hands', note: 'The ball-and-plane head. The standard construction, and still the best.' }, { title: 'Parks, Secrets to Drawing Realistic Faces', note: 'Feature by feature, rendered. Useful where Loomis is structural.' }, { title: 'Civardi, Drawing Portraits: Faces and Figures', note: 'Portraiture from observation, with proportion measured rather than felt.' }]],
      ['Likeness', [{ title: 'Civardi, Drawing Portraits: Faces and Figures', note: 'Portraiture from observation, with proportion measured rather than felt.' }, { title: 'Loomis, Drawing the Head and Hands', note: 'The ball-and-plane head. The standard construction, and still the best.' }, { title: 'Hamm, Drawing the Head and Figure', note: 'Dense, diagrammatic, and very fast to use as a check.' }]],
      ['Age, and the face over time', [{ title: 'Faigin, The Artist\'s Complete Guide to Facial Expression', note: 'The anatomy of each emotion, muscle by muscle, including which expressions cannot be faked. Nothing else here is close.' }, { title: 'Goldfinger, Human Anatomy for Artists', note: 'The reference atlas: every muscle, its origin, insertion and surface form. To look things up in, not to read.' }, { title: 'design/characters.md', note: 'The cast. Identity, costume and equipment come from here and from Terrath canon.' }]],
      ['Expression', [{ title: 'Faigin, The Artist\'s Complete Guide to Facial Expression', note: 'The anatomy of each emotion, muscle by muscle, including which expressions cannot be faked. Nothing else here is close.' }, { title: 'Hogarth, Drawing the Human Head', note: 'The head in every rotation, with the planes made explicit.' }, { title: 'design/cinematic-and-dialogue-visual-system.md', note: 'The five visual registers. Registers 1 and 3 -- high-resolution portraits and illustrated tableaux -- are what this curriculum exists to make possible.' }]],
      ['Heads at every size', [{ title: 'design/cinematic-and-dialogue-visual-system.md', note: 'The five visual registers. Registers 1 and 3 -- high-resolution portraits and illustrated tableaux -- are what this curriculum exists to make possible.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }, { title: 'Loomis, Drawing the Head and Hands', note: 'The ball-and-plane head. The standard construction, and still the best.' }]],
      ['The head checklist', [{ title: 'Loomis, Drawing the Head and Hands', note: 'The ball-and-plane head. The standard construction, and still the best.' }, { title: 'Hogarth, Drawing the Human Head', note: 'The head in every rotation, with the planes made explicit.' }, { title: 'Faigin, The Artist\'s Complete Guide to Facial Expression', note: 'The anatomy of each emotion, muscle by muscle, including which expressions cannot be faked. Nothing else here is close.' }]],
    ],
  },
  {
    name: '11 · Drapery, costume, equipment',
    lessons: [
      ['The six folds', [{ title: 'Bridgman, Guide to Drawing from Life', note: 'The chapter on draping, pp. 318-350: the six folds -- pipe, zigzag, spiral, half-lock, diaper and drop -- named and drawn.' }, { title: 'Hogarth, Dynamic Wrinkles and Drapery', note: 'Folds sorted by the force that makes them -- thrust, bend, compression -- on a body in motion.' }, { title: 'Famous Artists Course, lesson 7: Drawing clothes, draperies and costumes', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['Cloth over form', [{ title: 'Hogarth, Dynamic Wrinkles and Drapery', note: 'Folds sorted by the force that makes them -- thrust, bend, compression -- on a body in motion.' }, { title: 'Vilppu, Figure Drawing', note: 'The figure built from construction rather than from outline.' }, { title: 'Williams, The Animator\'s Survival Kit', note: 'The standard animation text. Timing, spacing, anticipation and overlap -- and Shepherds animates at 12 fps, so it is not optional.' }]],
      ['Material, and what it does', [{ title: 'Hogarth, Dynamic Wrinkles and Drapery', note: 'Folds sorted by the force that makes them -- thrust, bend, compression -- on a body in motion.' }, { title: 'Famous Artists Course, lesson 7: Drawing clothes, draperies and costumes', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }]],
      ['Period dress and equipment', [{ title: 'Grafton, Ancient and Medieval Arms and Armor', note: 'A plate book of real arms and armour. The ban on inventing equipment is why it matters.' }, { title: 'Tierney, Medieval Fashions', note: 'Period dress, plate by plate -- the working clothes York would actually wear.' }, { title: 'design/characters.md', note: 'The cast. Identity, costume and equipment come from here and from Terrath canon.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }]],
      ['Costume as character', [{ title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }, { title: 'design/characters.md', note: 'The cast. Identity, costume and equipment come from here and from Terrath canon.' }, { title: 'Tiner, Figure Drawing without Models', note: 'Drawing the figure from imagination, which is what character design actually requires.' }, { title: 'Grafton, Ancient and Medieval Arms and Armor', note: 'A plate book of real arms and armour. The ban on inventing equipment is why it matters.' }]],
      ['The drapery checklist', [{ title: 'Hogarth, Dynamic Wrinkles and Drapery', note: 'Folds sorted by the force that makes them -- thrust, bend, compression -- on a body in motion.' }, { title: 'Grafton, Ancient and Medieval Arms and Armor', note: 'A plate book of real arms and armour. The ban on inventing equipment is why it matters.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }]],
    ],
  },
  {
    name: '12 · Animals and creatures',
    lessons: [
      ['The quadruped skeleton', [{ title: 'Ellenberger, Atlas of Animal Anatomy for Artists', note: 'Skeleton, musculature and surface form for horse, cow, dog, lion, deer and more. The reference behind every animal drawing book.' }, { title: 'Hultgren, The Art of Animal Drawing', note: 'Construction, action and caricature of animals, by a Disney animator. The best single animal book here.' }, { title: 'Vilppu, Drawing Animals', note: 'Gesture and construction applied to animals, in the same language as his figure work.' }]],
      ['The digitigrade leg', [{ title: 'Ellenberger, Atlas of Animal Anatomy for Artists', note: 'Skeleton, musculature and surface form for horse, cow, dog, lion, deer and more. The reference behind every animal drawing book.' }, { title: 'Hultgren, The Art of Animal Drawing', note: 'Construction, action and caricature of animals, by a Disney animator. The best single animal book here.' }, { title: 'Keane, Animating Drawing 4-Legged Animals', note: 'Quadruped gaits as drawn sequences -- walk, trot, gallop -- which is what the Prologue needs.' }]],
      ['Animal proportion and body plans', [{ title: 'Hultgren, The Art of Animal Drawing', note: 'Construction, action and caricature of animals, by a Disney animator. The best single animal book here.' }, { title: 'Ellenberger, Atlas of Animal Anatomy for Artists', note: 'Skeleton, musculature and surface form for horse, cow, dog, lion, deer and more. The reference behind every animal drawing book.' }, { title: 'Famous Artists Course, lesson 12: Animal drawing -- the animal in action', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['Animal heads', [{ title: 'Hultgren, The Art of Animal Drawing', note: 'Construction, action and caricature of animals, by a Disney animator. The best single animal book here.' }, { title: 'Ellenberger, Atlas of Animal Anatomy for Artists', note: 'Skeleton, musculature and surface form for horse, cow, dog, lion, deer and more. The reference behind every animal drawing book.' }, { title: 'Vilppu, Drawing Animals', note: 'Gesture and construction applied to animals, in the same language as his figure work.' }]],
      ['Fur, feathers and hide', [{ title: 'Hultgren, The Art of Animal Drawing', note: 'Construction, action and caricature of animals, by a Disney animator. The best single animal book here.' }, { title: 'Vilppu, Drawing Animals', note: 'Gesture and construction applied to animals, in the same language as his figure work.' }, { title: 'Harding, On Drawing Trees and Nature', note: 'An 1800s manual on foliage, trees and landscape structure. Still unmatched on trees.' }]],
      ['Gaits', [{ title: 'Muybridge, Animals in Motion', url: 'https://archive.org/details/gri_33125012264293', note: 'Free to read online. Muybridge\'s photographic sequences of horses, dogs, deer and other animals walking, trotting and galloping, frame by frame.' }, { title: 'Keane, Animating Drawing 4-Legged Animals', note: 'Quadruped gaits as drawn sequences -- walk, trot, gallop -- which is what the Prologue needs.' }, { title: 'Williams, The Animator\'s Survival Kit', note: 'The standard animation text. Timing, spacing, anticipation and overlap -- and Shepherds animates at 12 fps, so it is not optional.' }, { title: 'Famous Artists Course, lesson 12: Animal drawing -- the animal in action', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['The Prologue\'s four', [{ title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }, { title: 'design/characters.md', note: 'The cast. Identity, costume and equipment come from here and from Terrath canon.' }, { title: 'Hultgren, The Art of Animal Drawing', note: 'Construction, action and caricature of animals, by a Disney animator. The best single animal book here.' }, { title: 'Ellenberger, Atlas of Animal Anatomy for Artists', note: 'Skeleton, musculature and surface form for horse, cow, dog, lion, deer and more. The reference behind every animal drawing book.' }]],
      ['Creature design', [{ title: 'O\'Connor, Dracopedia: The Bestiary', note: 'Creature design built from real taxonomy and anatomy rather than from silhouette.' }, { title: 'Fabry, Anatomy for Fantasy Artists', note: 'Anatomy pushed into invented creatures while staying structurally honest -- which is stage 12\'s problem.' }, { title: 'Ellenberger, Atlas of Animal Anatomy for Artists', note: 'Skeleton, musculature and surface form for horse, cow, dog, lion, deer and more. The reference behind every animal drawing book.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }]],
      ['The animal checklist', [{ title: 'Hultgren, The Art of Animal Drawing', note: 'Construction, action and caricature of animals, by a Disney animator. The best single animal book here.' }, { title: 'Ellenberger, Atlas of Animal Anatomy for Artists', note: 'Skeleton, musculature and surface form for horse, cow, dog, lion, deer and more. The reference behind every animal drawing book.' }, { title: 'Muybridge, The Human Figure in Motion', note: 'The 1887 photographic sequences every motion reference descends from. Sequential frames of real bodies, which is what an animator needs and what a pose site cannot give.' }]],
    ],
  },
  {
    name: '13 · Composition',
    lessons: [
      ['What composition is for', [{ title: 'Dow, Composition', note: 'Line, notan and colour as the three elements of a picture. The book that taught American illustration to compose.' }, { title: 'Loomis, Creative Illustration', note: 'Composition, picture-making and the illustrator\'s working method. The spine of stages 13 and 16.' }, { title: 'Famous Artists Course, lesson 3: Composition -- how to make pictures', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['The frame', [{ title: 'Loomis, Creative Illustration', note: 'Composition, picture-making and the illustrator\'s working method. The spine of stages 13 and 16.' }, { title: 'Dow, Composition', note: 'Line, notan and colour as the three elements of a picture. The book that taught American illustration to compose.' }, { title: 'design/cinematic-and-dialogue-visual-system.md', note: 'The five visual registers. Registers 1 and 3 -- high-resolution portraits and illustrated tableaux -- are what this curriculum exists to make possible.' }]],
      ['Thumbnails', [{ title: 'Loomis, Creative Illustration', note: 'Composition, picture-making and the illustrator\'s working method. The spine of stages 13 and 16.' }, { title: 'Famous Artists Course, lesson 14: Advanced pictorial composition', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['Notan, and the value plan', [{ title: 'Dow, Composition', note: 'Line, notan and colour as the three elements of a picture. The book that taught American illustration to compose.' }, { title: 'Loomis, Creative Illustration', note: 'Composition, picture-making and the illustrator\'s working method. The spine of stages 13 and 16.' }, { title: 'Loomis, The Eye of the Painter', note: 'Seeing: unity, simplicity, design, colour, honesty. The nearest thing here to a book about light.' }]],
      ['The focal point', [{ title: 'Loomis, Creative Illustration', note: 'Composition, picture-making and the illustrator\'s working method. The spine of stages 13 and 16.' }, { title: 'Loomis, The Eye of the Painter', note: 'Seeing: unity, simplicity, design, colour, honesty. The nearest thing here to a book about light.' }, { title: 'Dow, Composition', note: 'Line, notan and colour as the three elements of a picture. The book that taught American illustration to compose.' }]],
      ['Depth', [{ title: 'Hamm, Drawing Scenery: Seascapes and Landscapes', note: 'Landscape composition and the structure of natural forms.' }, { title: 'Loomis, Successful Drawing', note: 'Perspective, proportion and lighting, applied. Carries more of stage 4 than it should have to, for want of a modern book such as Robertson\'s.' }, { title: 'Harding, On Drawing Trees and Nature', note: 'An 1800s manual on foliage, trees and landscape structure. Still unmatched on trees.' }]],
      ['Composing with figures', [{ title: 'Loomis, Creative Illustration', note: 'Composition, picture-making and the illustrator\'s working method. The spine of stages 13 and 16.' }, { title: 'Famous Artists Course, lesson 8: Figure composition -- arranging figures in a picture', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }, { title: 'design/cinematic-and-dialogue-visual-system.md', note: 'The five visual registers. Registers 1 and 3 -- high-resolution portraits and illustrated tableaux -- are what this curriculum exists to make possible.' }]],
      ['The composition checklist', [{ title: 'Dow, Composition', note: 'Line, notan and colour as the three elements of a picture. The book that taught American illustration to compose.' }, { title: 'Loomis, Creative Illustration', note: 'Composition, picture-making and the illustrator\'s working method. The spine of stages 13 and 16.' }, { title: 'Loomis, The Eye of the Painter', note: 'Seeing: unity, simplicity, design, colour, honesty. The nearest thing here to a book about light.' }]],
    ],
  },
  {
    name: '14 · Value and rendering',
    lessons: [
      ['Light logic', [{ title: 'Loomis, The Eye of the Painter', note: 'Seeing: unity, simplicity, design, colour, honesty. The nearest thing here to a book about light.' }, { title: 'Loomis, Successful Drawing', note: 'Perspective, proportion and lighting, applied. Carries more of stage 4 than it should have to, for want of a modern book such as Robertson\'s.' }, { title: 'Famous Artists Course, lesson 15: Advanced line drawing and tonal painting', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['The value scale', [{ title: 'Guptill, Sketching and Rendering in Pencil', note: 'Graphite technique: stroke, tone, texture, and the rendering vocabulary stage 14 needs.' }, { title: 'Loomis, The Eye of the Painter', note: 'Seeing: unity, simplicity, design, colour, honesty. The nearest thing here to a book about light.' }, { title: 'Krita manual', url: 'https://docs.krita.org/en/', note: 'Free and complete. Tablet settings, brush engines, layers, colour management.' }]],
      ['Edges', [{ title: 'Loomis, The Eye of the Painter', note: 'Seeing: unity, simplicity, design, colour, honesty. The nearest thing here to a book about light.' }, { title: 'Ctrl+Paint', url: 'https://www.ctrlpaint.com/library', note: 'A free digital-painting video library built for exactly this transition -- traditional fundamentals onto a tablet.' }, { title: 'Guptill, Sketching and Rendering in Pencil', note: 'Graphite technique: stroke, tone, texture, and the rendering vocabulary stage 14 needs.' }]],
      ['Materials in value', [{ title: 'Famous Artists Course, lesson 9: Creating variety in forms, textures and surfaces', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }, { title: 'Guptill, Sketching and Rendering in Pencil', note: 'Graphite technique: stroke, tone, texture, and the rendering vocabulary stage 14 needs.' }, { title: 'Borgman, Pen and Pencil Drawing Techniques', note: 'Ink and line technique -- hatching, stipple, the marks that build tone without a grey.' }]],
      ['Rendering, and when to stop', [{ title: 'Guptill, Sketching and Rendering in Pencil', note: 'Graphite technique: stroke, tone, texture, and the rendering vocabulary stage 14 needs.' }, { title: 'Ctrl+Paint', url: 'https://www.ctrlpaint.com/library', note: 'A free digital-painting video library built for exactly this transition -- traditional fundamentals onto a tablet.' }, { title: 'Loomis, Creative Illustration', note: 'Composition, picture-making and the illustrator\'s working method. The spine of stages 13 and 16.' }]],
      ['The value checklist', [{ title: 'Loomis, The Eye of the Painter', note: 'Seeing: unity, simplicity, design, colour, honesty. The nearest thing here to a book about light.' }, { title: 'Guptill, Sketching and Rendering in Pencil', note: 'Graphite technique: stroke, tone, texture, and the rendering vocabulary stage 14 needs.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }]],
    ],
  },
  {
    name: '15 · Colour and light',
    lessons: [
      ['Hue, value and chroma', [{ title: 'Edwards, Color: A Course in Mastering the Art of Mixing Colors', note: 'A mixing course rather than a book about light. Carries the hue-value-chroma half of stage 15.' }, { title: 'Famous Artists Course, lesson 16: Colour -- the theory and practice of painting', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }, { title: 'Krita manual', url: 'https://docs.krita.org/en/', note: 'Free and complete. Tablet settings, brush engines, layers, colour management.' }]],
      ['Colour in light and shadow', [{ title: 'Famous Artists Course, lesson 16: Colour -- the theory and practice of painting', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }, { title: 'Loomis, The Eye of the Painter', note: 'Seeing: unity, simplicity, design, colour, honesty. The nearest thing here to a book about light.' }, { title: 'Ctrl+Paint', url: 'https://www.ctrlpaint.com/library', note: 'A free digital-painting video library built for exactly this transition -- traditional fundamentals onto a tablet.' }]],
      ['Temperature, and the limited palette', [{ title: 'Edwards, Color: A Course in Mastering the Art of Mixing Colors', note: 'A mixing course rather than a book about light. Carries the hue-value-chroma half of stage 15.' }, { title: 'Famous Artists Course, lesson 16: Colour -- the theory and practice of painting', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }]],
      ['Local colour and the colour of light', [{ title: 'Famous Artists Course, lesson 16: Colour -- the theory and practice of painting', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }, { title: 'Loomis, The Eye of the Painter', note: 'Seeing: unity, simplicity, design, colour, honesty. The nearest thing here to a book about light.' }, { title: 'Edwards, Color: A Course in Mastering the Art of Mixing Colors', note: 'A mixing course rather than a book about light. Carries the hue-value-chroma half of stage 15.' }]],
      ['Colour schemes, and restraint', [{ title: 'Dow, Composition', note: 'Line, notan and colour as the three elements of a picture. The book that taught American illustration to compose.' }, { title: 'Loomis, The Eye of the Painter', note: 'Seeing: unity, simplicity, design, colour, honesty. The nearest thing here to a book about light.' }, { title: 'Edwards, Color: A Course in Mastering the Art of Mixing Colors', note: 'A mixing course rather than a book about light. Carries the hue-value-chroma half of stage 15.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }]],
      ['The colour checklist', [{ title: 'Famous Artists Course, lesson 16: Colour -- the theory and practice of painting', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }, { title: 'Edwards, Color: A Course in Mastering the Art of Mixing Colors', note: 'A mixing course rather than a book about light. Carries the hue-value-chroma half of stage 15.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }]],
    ],
  },
  {
    name: '16 · Illustration',
    lessons: [
      ['Taking a piece to finish', [{ title: 'Loomis, Creative Illustration', note: 'Composition, picture-making and the illustrator\'s working method. The spine of stages 13 and 16.' }, { title: 'Ctrl+Paint', url: 'https://www.ctrlpaint.com/library', note: 'A free digital-painting video library built for exactly this transition -- traditional fundamentals onto a tablet.' }, { title: 'Famous Artists Course, lesson 14: Advanced pictorial composition', note: 'Famous Artists School, Westport, Connecticut, 1960 -- the course by Dorne, Ludekens, Rockwell, Fawcett and eight others.' }]],
      ['Sequential art', [{ title: 'Eisner, Comics and Sequential Art', note: 'The grammar of the panel, the page and timing in still images.' }, { title: 'McCloud, Understanding Comics', note: 'What happens between the panels, and why the reader does most of the work.' }, { title: 'McCloud, Making Comics', note: 'The practical companion: choice of moment, frame, image, word and flow.' }, { title: 'design/cinematic-and-dialogue-visual-system.md', note: 'The five visual registers. Registers 1 and 3 -- high-resolution portraits and illustrated tableaux -- are what this curriculum exists to make possible.' }]],
      ['Character and creature design sheets', [{ title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }, { title: 'design/characters.md', note: 'The cast. Identity, costume and equipment come from here and from Terrath canon.' }, { title: 'O\'Connor, Dracopedia: The Bestiary', note: 'Creature design built from real taxonomy and anatomy rather than from silhouette.' }, { title: 'Tiner, Figure Drawing without Models', note: 'Drawing the figure from imagination, which is what character design actually requires.' }]],
      ['The illustration checklist', [{ title: 'Loomis, Creative Illustration', note: 'Composition, picture-making and the illustrator\'s working method. The spine of stages 13 and 16.' }, { title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }, { title: 'design/cinematic-and-dialogue-visual-system.md', note: 'The five visual registers. Registers 1 and 3 -- high-resolution portraits and illustrated tableaux -- are what this curriculum exists to make possible.' }]],
    ],
  },
  {
    name: '17 · Keeping it',
    lessons: [
      ['Volume, forever', [{ title: 'Drawabox', url: 'https://drawabox.com', note: 'Complete and genuinely free -- no paywall, no account. Lessons 0-7 plus the 250 Box, 250 Cylinder, 25 Texture, 25 Wheel and 100 Treasure Chest challenges. Written for ink on paper.' }, { title: 'Nicolaides, The Natural Way to Draw', note: 'A scheduled course in contour and gesture. The schedule is the book; reading it without doing it teaches nothing.' }, { title: 'Line of Action', url: 'https://line-of-action.com', note: 'Free timed reference: figures, animals, hands and feet, faces and expressions. Clothed or nude, any age, any build, any duration.' }]],
      ['Measuring progress', [{ title: 'Edwards, The New Drawing on the Right Side of the Brain', note: 'The course built to break symbol-drawing. Its pre-instruction drawings exist to be compared against at the end.' }, { title: 'Dodson, Keys to Drawing', note: 'Exercise-led and unusually honest about what beginners actually do wrong.' }, { title: 'Nicolaides, The Natural Way to Draw', note: 'A scheduled course in contour and gesture. The schedule is the book; reading it without doing it teaches nothing.' }]],
      ['Where this goes', [{ title: 'design/art-and-animation.md', note: 'Shepherds\' art contract. Section 2.1 forbids inventing costume, insignia, equipment, anatomy or lore to fill a gap -- the rule stage 11 teaches as a drawing discipline.' }, { title: 'design/cinematic-and-dialogue-visual-system.md', note: 'The five visual registers. Registers 1 and 3 -- high-resolution portraits and illustrated tableaux -- are what this curriculum exists to make possible.' }, { title: 'Proko -- Figure Drawing Fundamentals', url: 'https://www.proko.com/course/figure-drawing-fundamentals', note: '32 of its 57 lessons are free, about 5 hours against the paid 15. The modern video companion to Loomis and Bridgman.' }, { title: 'Ctrl+Paint', url: 'https://www.ctrlpaint.com/library', note: 'A free digital-painting video library built for exactly this transition -- traditional fundamentals onto a tablet.' }]],
    ],
  },
];

// EVERY STAGE ENDS WITH A FINISHED PIECE (his ruling, 24 Dec 2026). Until then
// the first complete picture came in stage 16, after thousands of exercises.
// Each stage's last lesson is now a finished picture with a brief; its text is
// in drawing-detail.json like any other lesson's.
const FINISHED = [
  "Finished piece: three objects on a table",
  "Finished piece: a plant in line",
  "Finished piece: a still life built from solids",
  "Finished piece: a street in perspective",
  "Finished piece: a page of people in action",
  "Finished piece: one figure from eight directions",
  "Finished piece: a torso from a three-quarter back view",
  "Finished piece: a figure in action, limbs and all",
  "Finished piece: a sheet of hands and feet",
  "Finished piece: one head from eight directions",
  "Finished piece: a character, clothed",
  "Finished piece: an animal character sheet",
  "Finished piece: a composed picture in four values",
  "Finished piece: a full value render",
  "Finished piece: the render in colour",
  "Finished piece: a design sheet",
  "Finished piece: something for its own sake"
];
stages.forEach((stage, i) => stage.lessons.push([FINISHED[i], []]));

// EXACT PAGES, 24 Dec 2026. The lesson literals above name a few free sites by
// their front pages; these point each lesson at the page, video or tool that
// carries it. Keyed lesson -> source title -> url. Every address was opened on
// 24 Dec 2026, except Drawabox's, which refuses automated requests: its lesson
// pages are the site's own canonical /lesson/N addresses.
const LINKS = {
  "The tablet, and what it actually is": {
    "Krita manual": "https://docs.krita.org/en/user_manual/drawing_tablets.html",
    "Ctrl+Paint": "https://www.ctrlpaint.com/digital-painting-101/what-is-digital-painting"
  },
  "When the tablet seems not to work": {
    "Krita manual": "https://docs.krita.org/en/user_manual/drawing_tablets.html"
  },
  "Pressure, tilt and the curve": {
    "Krita manual": "https://docs.krita.org/en/reference_manual/preferences/tablet_settings.html",
    "Ctrl+Paint": "https://www.ctrlpaint.com/videos/brush-control-basics"
  },
  "Mapping the active area": {
    "Krita manual": "https://docs.krita.org/en/reference_manual/preferences/tablet_settings.html"
  },
  "Krita, and why it is the one": {
    "Krita manual": "https://docs.krita.org/en/user_manual/getting_started/installation.html",
    "Ctrl+Paint": "https://www.ctrlpaint.com/videos/your-digital-workspace"
  },
  "The canvas, and what size to work at": {
    "Krita manual": "https://docs.krita.org/en/user_manual/getting_started/starting_krita.html",
    "Ctrl+Paint": "https://www.ctrlpaint.com/videos/image-resolution"
  },
  "Brushes: the five that matter": {
    "Krita manual": "https://docs.krita.org/en/reference_manual/brushes/brush_engines/pixel_brush_engine.html",
    "Ctrl+Paint": "https://www.ctrlpaint.com/videos/basic-brush-stroke-types"
  },
  "Layers, and not hiding behind them": {
    "Krita manual": "https://docs.krita.org/en/user_manual/layers_and_masks.html",
    "Ctrl+Paint": "https://www.ctrlpaint.com/videos/how-many-layers"
  },
  "Hand-eye separation": {
    "Ctrl+Paint": "https://www.ctrlpaint.com/videos/brush-control-pt-1",
    "Drawabox": "https://drawabox.com/lesson/1"
  },
  "The flip, the zoom and the greyscale check": {
    "Krita manual": "https://docs.krita.org/en/user_manual/getting_started/navigation.html"
  },
  "Undo, and the rule about it": {
    "Drawabox": "https://drawabox.com/lesson/1",
    "Ctrl+Paint": "https://www.ctrlpaint.com/videos/sketching-lines"
  },
  "Files, versions and the sketchbook": {
    "Krita manual": "https://docs.krita.org/en/reference_manual/main_menu/file_menu.html"
  },
  "What a line is": {
    "Drawabox": "https://drawabox.com/lesson/1"
  },
  "The stabiliser argument": {
    "Drawabox": "https://drawabox.com/lesson/1",
    "Krita manual": "https://docs.krita.org/en/reference_manual/tools/freehand_brush.html",
    "Ctrl+Paint": "https://www.ctrlpaint.com/videos/fluid-linework"
  },
  "The ghosted line": {
    "Drawabox": "https://drawabox.com/lesson/1"
  },
  "Arcs, curves and the elbow": {
    "Drawabox": "https://drawabox.com/lesson/1"
  },
  "Ellipses": {
    "Drawabox": "https://drawabox.com/lesson/1"
  },
  "Line weight, and what it is for": {
    "Drawabox": "https://drawabox.com/lesson/1"
  },
  "Aiming, and hitting the point": {
    "Drawabox": "https://drawabox.com/lesson/1"
  },
  "Warm-ups worth the time": {
    "Drawabox": "https://drawabox.com/lesson/1",
    "Proko -- Figure Drawing Fundamentals": "https://www.proko.com/course-lesson/how-to-draw-gesture"
  },
  "The line checklist": {
    "Drawabox": "https://drawabox.com/lesson/1"
  },
  "The box, and three-point space": {
    "Drawabox": "https://drawabox.com/lesson/1"
  },
  "The 250-box discipline": {
    "Drawabox": "https://drawabox.com/lesson/1"
  },
  "Checking convergence": {
    "Drawabox": "https://drawabox.com/lesson/1"
  },
  "The sphere, and why it is hardest": {
    "Drawabox": "https://drawabox.com/lesson/2"
  },
  "Cross-contour": {
    "Drawabox": "https://drawabox.com/lesson/2"
  },
  "Foreshortening": {
    "Drawabox": "https://drawabox.com/lesson/2"
  },
  "Form intersections": {
    "Drawabox": "https://drawabox.com/lesson/2"
  },
  "Organic form": {
    "Drawabox": "https://drawabox.com/lesson/2"
  },
  "Texture is form": {
    "Drawabox": "https://drawabox.com/lesson/2"
  },
  "Drawing through": {
    "Drawabox": "https://drawabox.com/lesson/2"
  },
  "Building a thing from primitives": {
    "Drawabox": "https://drawabox.com/lesson/2"
  },
  "The construction checklist": {
    "Drawabox": "https://drawabox.com/lesson/2"
  },
  "Why constructed perspective, after freehand": {
    "Drawabox": "https://drawabox.com/lesson/1"
  },
  "Freehand against constructed": {
    "Drawabox": "https://drawabox.com/lesson/1",
    "Krita manual": "https://docs.krita.org/en/user_manual/painting_with_assistants.html"
  },
  "The line of action": {
    "Proko -- Figure Drawing Fundamentals": "https://www.proko.com/course-lesson/how-to-draw-gesture"
  },
  "Thirty seconds": {
    "Line of Action": "https://line-of-action.com/practice-tools/app/figure-drawing",
    "Quickposes": "https://quickposes.com/en/gestures/timed"
  },
  "The gesture checklist": {
    "Line of Action": "https://line-of-action.com/practice-tools/app/figure-drawing"
  },
  "Fingers, and the gesture of a hand": {
    "Quickposes": "https://quickposes.com/en/gestures/timed"
  },
  "The hands and feet checklist": {
    "Quickposes": "https://quickposes.com/en/gestures/timed"
  },
  "The value scale": {
    "Krita manual": "https://docs.krita.org/en/general_concepts/colors/color_models.html"
  },
  "Edges": {
    "Ctrl+Paint": "https://www.ctrlpaint.com/videos/hard-and-soft-shadow-edges"
  },
  "Rendering, and when to stop": {
    "Ctrl+Paint": "https://www.ctrlpaint.com/videos/basic-photoshop-rendering"
  },
  "Hue, value and chroma": {
    "Krita manual": "https://docs.krita.org/en/general_concepts/colors/color_models.html"
  },
  "Colour in light and shadow": {
    "Ctrl+Paint": "https://www.ctrlpaint.com/videos/observing-color-relativity"
  },
  "Taking a piece to finish": {
    "Ctrl+Paint": "https://www.ctrlpaint.com/videos/basic-rendering-4-putting-it-all-together"
  },
  "Volume, forever": {
    "Drawabox": "https://drawabox.com/lesson/0/2/50percent",
    "Line of Action": "https://line-of-action.com/practice-tools"
  },
  "Where this goes": {
    "Ctrl+Paint": "https://www.ctrlpaint.com/digital-painting-101/moving-forward"
  }
};

/** Free sources a lesson gained in the 24 Dec 2026 check. */
const EXTRA = {
  "Colour schemes, and restraint": [
    {
      "title": "Gurney Journey",
      "url": "https://gurneyjourney.blogspot.com/",
      "note": "James Gurney's free blog: years of short, illustrated posts on colour and light by the author of Color and Light."
    }
  ]
};

/** Public-domain books free to read online, linked wherever they are cited. */
const BOOK_URLS = {
  'Dow, Composition': 'https://www.gutenberg.org/ebooks/45410',
  'Bridgman, Constructive Anatomy': 'https://archive.org/details/constructiveanat00brid',
};

const sourcesFor = (lesson) => {
  const name = nameOf(lesson);
  const exact = LINKS[name] ?? {};
  return [
    ...sourcesOf(lesson).map((source) =>
      exact[source.title] ? { ...source, url: exact[source.title] }
        : !source.url && BOOK_URLS[source.title] ? { ...source, url: BOOK_URLS[source.title] }
        : source,
    ),
    ...(EXTRA[name] ?? []),
  ];
};

const out = [
  '-- Generated by scripts/curriculums/drawing.mjs. Read before running.',
  '-- Apply it with `npm run curriculum drawing`, which carries ticks and detail',
  '-- typed at the dashboard across the rebuild below. Running this file through',
  '-- wrangler by hand discards every one of them.',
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
];

stages.forEach((stage, m) => {
  out.push(
    '',
    `-- ${stage.name}`,
    `insert into modules (curriculum_id, name, position)\n` +
      `  values (${CURRICULUM}, ${q(stage.name)}, ${m + 1});`,
  );

  stage.lessons.forEach((lesson, l) => {
    const name = nameOf(lesson);
    out.push(
      `insert into lessons (module_id, name, position, on_route, detail)\n` +
        `  values ((select max(id) from modules), ${q(name)}, ${l + 1}, 1, ${q(detailFor(name))});`,
    );

    sourcesFor(lesson).forEach((source, s) => {
      out.push(
        `insert into sources (curriculum_id, lesson_id, title, url, note, position)\n` +
          `  values (${CURRICULUM}, ${LESSON}, ${q(source.title)}, ${q(source.url ?? null)},` +
          ` ${q(source.note ?? null)}, ${s + 1});`,
      );
    });
  });
});

if (missing.length) {
  console.error(`\nNo material for ${missing.length} lesson(s):`);
  for (const name of missing) console.error(`  · ${name}`);
  console.error('\nEvery lesson teaches its point in full. Nothing printed.');
  process.exit(1);
}
for (const key of strays()) console.error(`! drawing-detail.json has no lesson: ${key}`);

console.log(out.join('\n'));

const lessons = stages.reduce((n, s) => n + s.lessons.length, 0);
const sources = stages.reduce(
  (n, s) => n + s.lessons.reduce((k, lesson) => k + sourcesFor(lesson).length, 0),
  0,
);
console.error(`modules: ${stages.length}  lessons: ${lessons}  lesson sources: ${sources}`);
