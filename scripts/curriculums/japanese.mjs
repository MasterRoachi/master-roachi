// Builds the Japanese curriculum.
//
// Source: scripts/curriculums/japanese.md, which is the plan and the argument.
// This file is the structure; the material is in japanese-detail.json and the
// cards are in japanese-cards.json.
//
// THREE FILES, AND WHY. The detail is Markdown full of kana, tables and ruby,
// and one unescaped backtick inside a JS template literal turns a whole script
// into a syntax error — Drawing taught that. The cards are data rather than
// prose. The sources are one or two lines each and live here, beside the
// lesson they belong to, where they can be read with it.
//
// EVERY LESSON TEACHES ITS POINT IN FULL. His rule for the whole rewrite: "the
// lesson should teach the point in full and then direct practice … the entire
// textbook doesn't need to be restated but the material should be taught
// fully". A lesson that says "see Imabi 23" is an index entry, and he does not
// want to open the sources — the material is here.
//
// WRITTEN IN STAGES. Stage 1 is written; the other ten are planned in the .md
// and are not in the database until they are written. A lesson with a name and
// no material would be exactly the index this curriculum exists to stop being.
//
// Prints SQL. Nothing is executed here — `npm run curriculum japanese`.

import detail from './japanese-detail.json' with { type: 'json' };
import cards from './japanese-cards.json' with { type: 'json' };
// The rest of the kanji track, generated from KANJIDIC2 and JMdict by
// kanji-track.mjs (his ruling, 2026-10-19). Merged into the same two tables
// as the hand-written lessons, so every guard below covers it as well: no
// lesson without material, no card claimed twice, no stray keys.
import kanjiTrack from './japanese-kanji.json' with { type: 'json' };

for (const module of kanjiTrack.modules) {
  for (const lesson of module.lessons) {
    if (lesson.name in detail || lesson.name in cards) {
      console.error(`! a generated lesson has a hand-written name: ${lesson.name}`);
      process.exit(1);
    }
    detail[lesson.name] = lesson.detail;
    cards[lesson.name] = lesson.cards;
  }
}

const SOURCE = 'scripts/curriculums/japanese.md';
const NAME = 'Japanese';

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
    name: 'Stage 1 · The script and the sounds',
    lessons: [
    ['How this curriculum works'],
    ['The three scripts, and what each one is for', [{ title: 'Tofugu — Learn Hiragana', url: 'https://www.tofugu.com/japanese/learn-hiragana/' }]],
    ['Hiragana: あ い う え お', [{ title: 'Tofugu — Learn Hiragana', url: 'https://www.tofugu.com/japanese/learn-hiragana/' }]],
    ['Hiragana: か き く け こ', [{ title: 'Tofugu — Learn Hiragana', url: 'https://www.tofugu.com/japanese/learn-hiragana/' }]],
    ['Hiragana: さ し す せ そ', [{ title: 'Tofugu — Learn Hiragana', url: 'https://www.tofugu.com/japanese/learn-hiragana/' }]],
    ['Hiragana: た ち つ て と', [{ title: 'Tofugu — Learn Hiragana', url: 'https://www.tofugu.com/japanese/learn-hiragana/' }]],
    ['Hiragana: な に ぬ ね の', [{ title: 'Tofugu — Learn Hiragana', url: 'https://www.tofugu.com/japanese/learn-hiragana/' }]],
    ['Hiragana: は ひ ふ へ ほ', [{ title: 'Tofugu — Learn Hiragana', url: 'https://www.tofugu.com/japanese/learn-hiragana/' }]],
    ['Hiragana: ま み む め も', [{ title: 'Tofugu — Learn Hiragana', url: 'https://www.tofugu.com/japanese/learn-hiragana/' }]],
    ['Hiragana: や ゆ よ', [{ title: 'Tofugu — Learn Hiragana', url: 'https://www.tofugu.com/japanese/learn-hiragana/' }]],
    ['Hiragana: ら り る れ ろ', [{ title: 'Tofugu — Learn Hiragana', url: 'https://www.tofugu.com/japanese/learn-hiragana/' }]],
    ['Hiragana: わ を ん', [{ title: 'Tofugu — Learn Hiragana', url: 'https://www.tofugu.com/japanese/learn-hiragana/' }]],
    ['Dakuten and handakuten', [{ title: 'Tofugu — Learn Hiragana', url: 'https://www.tofugu.com/japanese/learn-hiragana/' }]],
    ['Yōon: the small や ゆ よ', [{ title: 'Tofugu — Learn Hiragana', url: 'https://www.tofugu.com/japanese/learn-hiragana/' }]],
    ['The small っ, and the beat it takes'],
    ['Long vowels in hiragana'],
    ['Katakana: ア イ ウ エ オ カ キ ク ケ コ', [{ title: 'Tofugu — Learn Katakana', url: 'https://www.tofugu.com/japanese/learn-katakana/' }]],
    ['Katakana: サ シ ス セ ソ タ チ ツ テ ト', [{ title: 'Tofugu — Learn Katakana', url: 'https://www.tofugu.com/japanese/learn-katakana/' }]],
    ['Katakana: ナ ニ ヌ ネ ノ ハ ヒ フ ヘ ホ', [{ title: 'Tofugu — Learn Katakana', url: 'https://www.tofugu.com/japanese/learn-katakana/' }]],
    ['Katakana: マ ミ ム メ モ ヤ ユ ヨ', [{ title: 'Tofugu — Learn Katakana', url: 'https://www.tofugu.com/japanese/learn-katakana/' }]],
    ['Katakana: ラ リ ル レ ロ ワ ヲ ン', [{ title: 'Tofugu — Learn Katakana', url: 'https://www.tofugu.com/japanese/learn-katakana/' }]],
    ["Katakana's own marks: ー, and the pairs that look alike", [{ title: 'Tofugu — Learn Katakana', url: 'https://www.tofugu.com/japanese/learn-katakana/' }]],
    ['Katakana for sounds Japanese does not have', [{ title: 'Tofugu — Learn Katakana', url: 'https://www.tofugu.com/japanese/learn-katakana/' }]],
    ['The five vowels, and why they never glide'],
    ['ら行: not an L and not an R'],
    ['ふ, つ and し — where romaji lies'],
    ['Mora: every beat is the same length'],
    ['Devoiced vowels: です, した, ～ます'],
    ['Pitch accent: the four patterns', [{ title: 'OJAD — Online Japanese Accent Dictionary', url: 'https://www.gavo.t.u-tokyo.ac.jp/ojad/eng/pages/home' }]],
    ['Heiban and odaka, and why a particle is needed to tell them apart', [{ title: 'OJAD — Online Japanese Accent Dictionary', url: 'https://www.gavo.t.u-tokyo.ac.jp/ojad/eng/pages/home' }]],
    ['Looking up a pitch accent in OJAD', [{ title: 'OJAD — Online Japanese Accent Dictionary', url: 'https://www.gavo.t.u-tokyo.ac.jp/ojad/eng/pages/home' }, { title: 'JAccent', note: 'A free offline pitch-accent dictionary for the phone.' }]],
    ['Typing Japanese: installing and using an IME', [{ title: 'fcitx5 and mozc', url: 'https://wiki.archlinux.org/title/Fcitx5', note: 'The Arch wiki page, for Linux. Phones and Windows or Mac need no extra software.' }]],
    ['Stroke order: the rules that apply to everything', [{ title: 'Jisho — kanji search', url: 'https://jisho.org/#kanji', note: 'Search a kanji; its page plays the stroke order.' }, { title: 'WriteJapanese', url: 'https://www.writejapanese.com/', note: 'Stroke order for all 2,136 jōyō kanji.' }]],
    ['Writing kana by hand'],
    ['First listening: comprehensible input from day one', [{ title: 'Natural Japanese (formerly Comprehensible Japanese)', url: 'https://www.youtube.com/@nijapanese', note: 'Start at the easiest level. Also at nijapanese.com, with level filters.' }, { title: 'Pimsleur Japanese I', note: 'Paid audio course: 30 lessons of about half an hour, speaking only. Optional.' }, { title: 'Nihongo con Teppei for Beginners', url: 'https://nihongoconteppei.com/', note: '1,400+ free episodes, three to five minutes each.' }]],
    ['First reading: Tadoku level 0', [{ title: 'Tadoku — free books', url: 'https://tadoku.org/japanese/en/free-books-en/', note: 'Free. Filter by Level 0; each book opens on its own.' }, { title: 'Tadoku graded readers, levels 0–5 (one download)', url: 'https://archive.org/details/japanese-graded-readers-level-0-5-tadoku-ask', note: 'The whole set as one large zip, for a computer.' }]],
    ],
  },
  {
    name: 'Stage 2 · First grammar, first words',
    lessons: [
    ['The shape of a sentence: what comes last, and what particles do', [{ title: 'Imabi — Introduction to Japanese', url: 'https://imabi.org/what-is-japanese/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['XはYです', [{ title: 'Imabi — Copular Sentences: Polite Speech', url: 'https://imabi.org/copular-sentences-ii%e3%80%80%e3%82%b3%e3%83%94%e3%83%a5%e3%83%a9%e6%96%87%ef%bc%88%e4%b8%81%e5%af%a7%e4%bd%93%ef%bc%89/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['The topic particle は, and what topic means', [{ title: 'Imabi — The Topic/Contrast Marker は', url: 'https://imabi.org/the-particle-wa-%e3%81%af-i-the-topic-contrast-marker/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['Questions with か', [{ title: 'Imabi — The Particle か', url: 'https://imabi.org/the-particle-ka-%e3%81%8b-i-basic-questions/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['じゃないです — saying it is not', [{ title: 'Imabi — Copular Sentences: Polite Speech', url: 'https://imabi.org/copular-sentences-ii%e3%80%80%e3%82%b3%e3%83%94%e3%83%a5%e3%83%a9%e6%96%87%ef%bc%88%e4%b8%81%e5%af%a7%e4%bd%93%ef%bc%89/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['でした and じゃなかった — the past', [{ title: 'Imabi — Copular Sentences: Polite Speech', url: 'https://imabi.org/copular-sentences-ii%e3%80%80%e3%82%b3%e3%83%94%e3%83%a5%e3%83%a9%e6%96%87%ef%bc%88%e4%b8%81%e5%af%a7%e4%bd%93%ef%bc%89/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['これ それ あれ, and この その あの', [{ title: 'Imabi — こそあど: This & That', url: 'https://imabi.org/kosoado-i-this-that/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['だれ なに どこ どれ いつ — the question words', [{ title: 'Imabi — Interrogatives', url: 'https://imabi.org/interrogatives-i/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['の, and how it links two nouns', [{ title: 'Imabi — The Particle の', url: 'https://imabi.org/the-case-particle-%e3%81%ae-i/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['も — too, also', [{ title: 'Imabi — The Particle も', url: 'https://imabi.org/the-particle-mo-%e3%82%82-i-also-too/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['ね and よ — what the end of a sentence does', [{ title: 'Imabi — The Final Particles よ & ね', url: 'https://imabi.org/%e8%aa%9e%e5%b0%be-i-%e3%82%88-%e3%81%ad/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['Numbers 1 to 10'],
    ['Numbers past ten, and the readings that change'],
    ['Counters, and why Japanese has them', [{ title: 'Imabi — Counters with Sino-Japanese Numbers', url: 'https://imabi.org/counters-with-sino-japanese-numbers-i/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['つ and 個 — the general counters'],
    ['人, 本, 枚, 匹 — the common specific ones'],
    ['Telling the time'],
    ['Days, months and dates'],
    ['Verbs: the three groups, and how to tell them apart', [{ title: 'Imabi — 五段 Verbs', url: 'https://imabi.org/godan-verbs%e3%80%80%e4%ba%94%e6%ae%b5%e6%b4%bb%e7%94%a8%e5%8b%95%e8%a9%9e/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['ます — the polite form', [{ title: 'Imabi — 一段 Verbs and the ます form', url: 'https://imabi.org/ichidan-verbs%e3%80%80%e4%b8%80%e6%ae%b5%e6%b4%bb%e7%94%a8%e5%8b%95%e8%a9%9e/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['ません, ました, ませんでした', [{ title: 'Imabi — 一段 Verbs and the ます form', url: 'https://imabi.org/ichidan-verbs%e3%80%80%e4%b8%80%e6%ae%b5%e6%b4%bb%e7%94%a8%e5%8b%95%e8%a9%9e/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['を — the object particle', [{ title: 'Imabi — The Particle を', url: 'https://imabi.org/the-particle-wo-%e3%82%92-i/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['に — the particle of destination, time and existence', [{ title: 'Imabi — The Locational Marker に', url: 'https://imabi.org/the-particle-ni-%e3%81%ab-i/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['で — where something happens, and what with', [{ title: 'Imabi — The Particle で', url: 'https://imabi.org/the-particle-de-%e3%81%a7-i/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['へ — direction', [{ title: 'Imabi — The Particle へ', url: 'https://imabi.org/the-particle-e-%e3%81%b8/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['と — with, and', [{ title: 'Imabi — The Particle と', url: 'https://imabi.org/the-particle-%e3%81%a8-i/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['から and まで', [{ title: 'Imabi — The Starting Point Marker から', url: 'https://imabi.org/the-particle-%e3%81%8b%e3%82%89/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['あります and います — there is', [{ title: 'Imabi — The Existential Verbs ある & いる', url: 'https://imabi.org/the-existential-verbs-%e3%81%82%e3%82%8b-%e3%81%84%e3%82%8b/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['Where things are: 上 下 中 前 後'],
    ['ましょう and ませんか — suggesting', [{ title: 'Imabi — The Volitional Form ～（よ）う', url: 'https://imabi.org/the-volitional-i/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['い-adjectives', [{ title: 'Imabi — Adjectives 形容詞', url: 'https://imabi.org/adjectives%e3%80%80%e5%bd%a2%e5%ae%b9%e8%a9%9e/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['な-adjectives, and the words that lie about being い', [{ title: 'Imabi — Adjectival Nouns 形容動詞', url: 'https://imabi.org/adjectival-nouns-i%e3%80%80%e5%bd%a2%e5%ae%b9%e5%8b%95%e8%a9%9e%e2%91%a0/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['Adjectives in the past and the negative', [{ title: 'Imabi — Adjectives 形容詞', url: 'https://imabi.org/adjectives%e3%80%80%e5%bd%a2%e5%ae%b9%e8%a9%9e/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['Adjectives before a noun, and joining two of them', [{ title: 'Imabi — Adnominal Adjectives: /i/ vs /na/', url: 'https://imabi.org/adnominal-adjectives-i-vs-na/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['好き, 嫌い, 上手, 下手 — and why they take が', [{ title: 'Imabi — The Object Marker が', url: 'https://imabi.org/the-particle-ga-%e3%81%8c-ii-object-marker/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['が — the subject particle, and a first look at は versus が', [{ title: 'Imabi — The Subject Marker が', url: 'https://imabi.org/the-particle-ga-i%e3%80%80%e6%a0%bc%e5%8a%a9%e8%a9%9e%e3%80%8c%e3%81%8c%e3%80%8d%e2%91%a0/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['The て-form, and how to build it', [{ title: 'Imabi — The Conjunctive Particle て', url: 'https://imabi.org/the-conjunctive-particle-%e3%81%a6-i-the-affirmative/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['～てください', [{ title: 'Imabi — The Imperative', url: 'https://imabi.org/the-imperative/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['～ています — happening now', [{ title: 'Imabi — The Progressive: ～ている', url: 'https://imabi.org/the-progressive-continued-state-te-iru-%ef%bd%9e%e3%81%a6%e3%81%84%e3%82%8b/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['～てもいいです and ～てはいけません', [{ title: 'Imabi — Permission: ～て（も）いい', url: 'https://imabi.org/permission/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['The dictionary form, and when it is used', [{ title: 'Imabi — Tense: The Morpheme -RU/U', url: 'https://imabi.org/tense-ii-the-morpheme-ru-u/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['The ない form', [{ title: 'Imabi — The Bases (活用形)', url: 'https://imabi.org/the-bases/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['The た form', [{ title: 'Imabi — Tense: The Auxiliary Verb -TA', url: 'https://imabi.org/tense-i-the-auxiliary-verb-ta/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['Plain and polite: which to use when', [{ title: 'Imabi — Copular Sentences: Polite Speech', url: 'https://imabi.org/copular-sentences-ii%e3%80%80%e3%82%b3%e3%83%94%e3%83%a5%e3%83%a9%e6%96%87%ef%bc%88%e4%b8%81%e5%af%a7%e4%bd%93%ef%bc%89/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['～たい — wanting to do something', [{ title: 'Imabi — Personal Desire: ～たい', url: 'https://imabi.org/personal-desire-%ef%bd%9e%e3%81%9f%e3%81%84/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['～が ほしい — wanting a thing', [{ title: 'Imabi — Wanting Something: ほしい', url: 'https://imabi.org/want-feeling-i-%ef%bd%9e%e3%81%9f%e3%81%84-%e3%81%bb%e3%81%97%e3%81%84/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['The first hundred words, and how the deck works'],
    ['Core words 1', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['Greetings and set phrases', [{ title: 'Irodori Starter, lesson 1: Good morning!', url: 'https://www.irodori.jpf.go.jp/en/starter/audio/lesson01.html', note: 'Audio for the lesson; the PDF is on the level\'s download page. Free, from the Japan Foundation.' }]],
    ['Family: the two sets of words'],
    ['Core words 2', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['Irodori Starter: your first functional Japanese', [{ title: 'Irodori Starter', url: 'https://www.irodori.jpf.go.jp/en/starter/pdf.html', note: 'PDFs and audio for every lesson of the level. Free, from the Japan Foundation.' }]],
    ['Shadowing, and how to do it properly', [{ title: 'Irodori Starter', url: 'https://www.irodori.jpf.go.jp/en/starter/pdf.html', note: 'PDFs and audio for every lesson of the level. Free, from the Japan Foundation.' }, { title: 'Pimsleur Japanese I–III', note: 'Owned. Built to be spoken along with.' }]],
    ['Core words 3', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['Writing three sentences a day'],
    ['Reading: Tadoku level 1', [{ title: 'Tadoku — free books', url: 'https://tadoku.org/japanese/en/free-books-en/', note: 'Free. Filter by Level 1; each book opens on its own.' }]],
    ['Listening: when to move up a level', [{ title: 'Nihongo con Teppei for Beginners', url: 'https://nihongoconteppei.com/' }]],
    ['Core words 4', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['自己紹介 — introducing yourself', [{ title: 'Irodori Starter, lesson 3: Nice to meet you.', url: 'https://www.irodori.jpf.go.jp/en/starter/audio/lesson03.html', note: 'Audio for the lesson; the PDF is on the level\'s download page. Free, from the Japan Foundation.' }]],
    ],
  },
  {
    name: 'Stage 3 · The core sentence',
    lessons: [
    ['The potential form — being able to do', [{ title: 'Imabi — The Potential Form', url: 'https://imabi.org/potential-i-the-potential-form/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['ことができる — the other can', [{ title: 'Imabi — Potential: できる', url: 'https://imabi.org/potential-ii-%e3%81%a7%e3%81%8d%e3%82%8b/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['The volitional form — ～よう', [{ title: 'Imabi — The Volitional Form ～（よ）う', url: 'https://imabi.org/the-volitional-i/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～つもり — intending to', [{ title: 'Imabi — Planning: ～つもりだ', url: 'https://imabi.org/planning-%ef%bd%9e%e3%81%a4%e3%82%82%e3%82%8a%e3%81%a0/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～なければならない, and the contractions you will actually hear', [{ title: 'Imabi — Must', url: 'https://imabi.org/must/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['Core words 5', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['～たことがある — having done before', [{ title: 'Imabi — Expressions with こと', url: 'https://imabi.org/expressions-with-%e3%81%93%e3%81%a8/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～たり～たり — doing things like', [{ title: 'Imabi — The Particle たり', url: 'https://imabi.org/the-particle-%e3%81%9f%e3%82%8a/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～ながら — while doing', [{ title: 'Imabi — The Particle ながら', url: 'https://imabi.org/the-particle-%e3%81%aa%e3%81%8c%e3%82%89-i-simultaneous-action/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['前に and 後で — before and after', [{ title: 'Imabi — Before: ～前', url: 'https://imabi.org/before-%e5%89%8d/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～とき — when', [{ title: 'Imabi — When: ～時', url: 'https://imabi.org/when-%e6%99%82/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['Core words 6', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['～ために — in order to, and for', [{ title: 'Imabi — ～ために: In Order To', url: 'https://imabi.org/%ef%bd%9e%e3%81%9f%e3%82%81%e3%81%ab-i-in-order-to/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～ので and ～から — because, and the difference', [{ title: 'Imabi — Because: から, ので, & のだ', url: 'https://imabi.org/because-%e3%81%8b%e3%82%89-%e3%81%ae%e3%81%a7-%e3%81%ae%e3%81%a0/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～のに — although', [{ title: 'Imabi — The Particle のに', url: 'https://imabi.org/the-particle-%e3%81%ae%e3%81%ab/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～けど and ～が — but', [{ title: 'Imabi — The Conjunctive Particles が & けれど', url: 'https://imabi.org/the-conjunctive-particles-%e3%81%8c-%e3%81%91%e3%82%8c%e3%81%a9/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['Core words 7', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['～と — the automatic consequence', [{ title: 'Imabi — Conditionals: と, なら, たら, & ば', url: 'https://imabi.org/the-conditionals/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～たら — if, and when', [{ title: 'Imabi — Conditionals: と, なら, たら, & ば', url: 'https://imabi.org/the-conditionals/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～ば — the conditional form', [{ title: 'Imabi — Conditionals: と, なら, たら, & ば', url: 'https://imabi.org/the-conditionals/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～なら — if it is the case that', [{ title: 'Imabi — Conditionals: と, なら, たら, & ば', url: 'https://imabi.org/the-conditionals/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['The four conditionals compared', [{ title: 'Imabi — Conditionals: と, なら, たら, & ば', url: 'https://imabi.org/the-conditionals/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['Core words 8', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['Transitive and intransitive pairs', [{ title: 'Imabi — Transitive & Intransitive Forms', url: 'https://imabi.org/transitivity-i-transitive-intransitive-forms/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～てある — a state someone created', [{ title: 'Imabi — Stative Verbs: ～てある', url: 'https://imabi.org/stative-verbs-te-aru-%ef%bd%9e%e3%81%a6%e3%81%82%e3%82%8b/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～ておく — doing in advance', [{ title: 'Imabi — Advanced Preparation: ～ておく', url: 'https://imabi.org/advanced-preparation-%ef%bd%9e%e3%81%a6%e3%81%8a%e3%81%8f/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～てしまう — finishing, and regret', [{ title: 'Imabi — ～てしまう', url: 'https://imabi.org/%ef%bd%9e%e3%81%a6%e3%81%97%e3%81%be%e3%81%86/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～ていく and ～てくる', [{ title: 'Imabi — ～ていく & ～てくる', url: 'https://imabi.org/%ef%bd%9e%e3%81%a6%e3%81%84%e3%81%8f-%ef%bd%9e%e3%81%a6%e3%81%8f%e3%82%8b/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['Core words 9', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['The passive', [{ title: 'Imabi — The Passive', url: 'https://imabi.org/the-passive/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['The causative', [{ title: 'Imabi — The Causative', url: 'https://imabi.org/the-causative-i-%ef%bd%9e%e3%81%95%e3%81%9b%e3%82%8b-%ef%bd%9e%e3%81%9b%e3%82%8b/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['あげる, くれる, もらう', [{ title: 'Imabi — Giving Verbs', url: 'https://imabi.org/giving-verbs/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～てあげる, ～てくれる, ～てもらう', [{ title: 'Imabi — ～てあげる, ～てくれる, & ～てもらう', url: 'https://imabi.org/%ef%bd%9e%e3%81%a6%e3%81%82%e3%81%92%e3%82%8b-%ef%bd%9e%e3%81%a6%e3%81%8f%e3%82%8c%e3%82%8b-%ef%bd%9e%e3%81%a6%e3%82%82%e3%82%89%e3%81%86-2/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['Relative clauses in full', [{ title: 'Imabi — table of contents', url: 'https://imabi.org/table-of-contents-%e7%9b%ae%e6%ac%a1/', note: 'Imabi has no page for this point; the contents list the related ones.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['Core words 10', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['の and こと as nominalisers', [{ title: 'Imabi — Nominalization', url: 'https://imabi.org/nominalization/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～んです — the explanatory ending', [{ title: 'Imabi — The Mood Marker ～のだ', url: 'https://imabi.org/the-mood-marker-%ef%bd%9e%e3%81%ae%e3%81%a0/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['という — called, and that', [{ title: 'Imabi — Citation: ～という, ということ, & というもの', url: 'https://imabi.org/citation-ii-%ef%bd%9e%e3%81%a8%e3%81%84%e3%81%86-%ef%bd%9e%e3%81%a8%e3%81%84%e3%81%86%e3%81%93%e3%81%a8-%ef%bd%9e%e3%81%a8%e3%81%84%e3%81%86%e3%82%82%e3%81%ae/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～そうです — it looks like, and I hear', [{ title: 'Imabi — Seem: ～そうだ', url: 'https://imabi.org/seem-%ef%bd%9e%e3%81%9d%e3%81%86%e3%81%a0/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['Core words 11', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['～ようです and ～みたいです — it seems', [{ title: 'Imabi — ～ようだ & ～みたいだ', url: 'https://imabi.org/similarity/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['より and ほう — comparing two things', [{ title: 'Imabi — The Particle より', url: 'https://imabi.org/the-particle-%e3%82%88%e3%82%8a/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['一番 — the superlative', [{ title: 'Imabi — The Superlative', url: 'https://imabi.org/the-superlative/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['ほど and くらい — degree and approximation', [{ title: 'Imabi — The Particles ほど & くらい', url: 'https://imabi.org/the-particles-%e3%81%bb%e3%81%a9-%e3%81%8f%e3%82%89%e3%81%84/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['だけ, しか～ない, ばかり', [{ title: 'Imabi — The Particle だけ', url: 'https://imabi.org/the-particle-%e3%81%a0%e3%81%91/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['Core words 12', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['もう and まだ', [{ title: 'Imabi — table of contents', url: 'https://imabi.org/table-of-contents-%e7%9b%ae%e6%ac%a1/', note: 'Imabi has no page for this point; the contents list the related ones.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['Frequency: いつも, よく, ときどき, あまり, 全然', [{ title: 'Imabi — Adverbs: Syntax Agreement', url: 'https://imabi.org/adverbs-iii/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['でしょう and だろう — probably, and seeking agreement', [{ title: 'Imabi — The Auxiliaries ～だろう・でしょう', url: 'https://imabi.org/the-auxiliaries-%e3%81%a0%e3%82%8d%e3%81%86%e3%83%bb%e3%81%a7%e3%81%97%e3%82%87%e3%81%86/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['Conjunctions: そして, それから, でも, しかし', [{ title: 'Imabi — Conjunctions', url: 'https://imabi.org/conjunctions/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['は versus が, second pass', [{ title: 'Imabi — The Subject Marker が', url: 'https://imabi.org/the-particle-ga-i%e3%80%80%e6%a0%bc%e5%8a%a9%e8%a9%9e%e3%80%8c%e3%81%8c%e3%80%8d%e2%91%a0/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['Core words 13', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['～になる and ～くなる — becoming', [{ title: 'Imabi — The Result Markers に & と', url: 'https://imabi.org/the-result-markers-%e3%81%ab-%e3%81%a8/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['Adverbs: making them from adjectives', [{ title: 'Imabi — Adverbs from Adjectives', url: 'https://imabi.org/adverbs-ii/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～すぎる — too much', [{ title: 'Imabi — Too: ～すぎる', url: 'https://imabi.org/too-%ef%bd%9e%e3%81%99%e3%81%8e%e3%82%8b/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['～やすい and ～にくい — easy and hard to do', [{ title: 'Imabi — Easy: ～やすい', url: 'https://imabi.org/easy-i-%ef%bd%9e%e3%82%84%e3%81%99%e3%81%84/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Basic Japanese Grammar', note: 'Owned. The reference for every point in this stage.' }]],
    ['Counters, extended'],
    ['Core words 14', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['Keigo: a first look', [{ title: 'Imabi — Honorifics: Regular Verbs', url: 'https://imabi.org/honorifics-vi-regular-verbs/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['Irodori Elementary 1', [{ title: 'Irodori Elementary 1', url: 'https://www.irodori.jpf.go.jp/en/elementary01/pdf.html', note: 'PDFs and audio for every lesson of the level. Free, from the Japan Foundation.' }]],
    ['Mining: making your own cards'],
    ['Reading: NHK News Web Easy', [{ title: 'NHK News Web Easy', url: 'https://news.web.nhk/news/easy/', note: 'Free, daily, furigana you can switch off.' }]],
    ['Core words 15', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ['Reading: Tadoku level 2', [{ title: 'Tadoku — free books', url: 'https://tadoku.org/japanese/en/free-books-en/', note: 'Free. Filter by Level 2; each book opens on its own.' }]],
    ['Writing: a paragraph a day', [{ title: 'HelloTalk', url: 'https://www.hellotalk.com/', note: 'Free tier covers text, voice messages and corrections.' }]],
    ['Speaking: your first conversation', [{ title: 'HelloTalk', url: 'https://www.hellotalk.com/', note: 'Free tier covers text, voice messages and corrections.' }]],
    ['Listening: Teppei\'s main series', [{ title: 'Nihongo con Teppei', url: 'https://nihongoconteppei.com/', note: 'The main series, not the beginner one.' }]],
    ['Review: the grammar of stages 1 to 3'],
    ['Core words 16', [{ title: 'Japanese word frequency list (University of Leeds Internet Corpus)', url: 'https://github.com/hingston/japanese', note: 'The list the core words are chosen from, by frequency. CC BY.' }, { title: 'JMdict', url: 'https://www.edrdg.org/jmdict/j_jmdict.html', note: 'Readings and meanings. EDRDG, CC BY-SA.' }]],
    ],
  },
  /* The kanji track is its own run of modules rather than lessons dissolved
   * into the stages — his word was "track". Frequency-ordered: the first 500
   * characters are about 80% of running text, so the reading payoff is
   * front-loaded and the tail is honestly a tail. Each set is taught through
   * the words its readings actually appear in, because a character alone has a
   * meaning and no pronunciation. */
  {
    name: 'Stage 4 · Everyday Japanese',
    lessons: [
    ['In a shop: asking for things', [{ title: 'Irodori Starter, lesson 16: How much is this?', url: 'https://www.irodori.jpf.go.jp/en/starter/audio/lesson16.html', note: 'Audio for the lesson; the PDF is on the level\'s download page. Free, from the Japan Foundation.' }]],
    ['Prices, and asking how much'],
    ['Paying: cash, card, and point cards'],
    ['Sizes, colours and trying things on'],
    ['At the convenience store'],
    ['At the supermarket: the food words'],
    ['When something is wrong: returns and problems'],
    ['Machines: tickets, vending and self-checkout'],
    ['Entering a restaurant', [{ title: 'Irodori Starter, lesson 6: I\'d like a cheeseburger, please.', url: 'https://www.irodori.jpf.go.jp/en/starter/audio/lesson06.html', note: 'Audio for the lesson; the PDF is on the level\'s download page. Free, from the Japan Foundation.' }]],
    ['Ordering', [{ title: 'Irodori Starter, lesson 6: I\'d like a cheeseburger, please.', url: 'https://www.irodori.jpf.go.jp/en/starter/audio/lesson06.html', note: 'Audio for the lesson; the PDF is on the level\'s download page. Free, from the Japan Foundation.' }]],
    ['Reading a menu, and set meals'],
    ['Allergies and what you cannot eat'],
    ['Paying and leaving a restaurant'],
    ['At an izakaya'],
    ['Coffee shops and fast food'],
    ['Food vocabulary: the staples'],
    ['Trains: buying a ticket'],
    ['Trains: reading the signs'],
    ['IC cards'],
    ['Asking for directions', [{ title: 'Irodori Elementary 1, lesson 6: Please tell me how to get to the post office.', url: 'https://www.irodori.jpf.go.jp/en/elementary01/audio/lesson06.html', note: 'Audio for the lesson; the PDF is on the level\'s download page. Free, from the Japan Foundation.' }]],
    ['Giving directions'],
    ['Taxis and buses'],
    ['Long distance: shinkansen and airports'],
    ['Reading signs: the kanji you must know', [{ title: 'Jisho — stroke order animations', url: 'https://jisho.org', note: 'Search a character; the stroke order plays on its page.' }]],
    ['At the clinic: describing symptoms', [{ title: 'Irodori Elementary 1, lesson 15: I have a fever, and my throat is sore.', url: 'https://www.irodori.jpf.go.jp/en/elementary01/audio/lesson15.html', note: 'Audio for the lesson; the PDF is on the level\'s download page. Free, from the Japan Foundation.' }]],
    ['The body'],
    ['At the pharmacy'],
    ['Making an appointment', [{ title: 'Irodori Elementary 2, lesson 5: You should make a reservation early.', url: 'https://www.irodori.jpf.go.jp/en/elementary02/audio/lesson05.html', note: 'Audio for the lesson; the PDF is on the level\'s download page. Free, from the Japan Foundation.' }]],
    ['Emergencies'],
    ['Renting a flat'],
    ['Utilities, bills and the paperwork'],
    ['Rubbish, recycling and the neighbours'],
    ['The post office and the bank'],
    ['Phones, contracts and the internet'],
    ['Job interviews and first meetings', [{ title: 'Irodori Elementary 2', url: 'https://www.irodori.jpf.go.jp/en/elementary02/pdf.html', note: 'PDFs and audio for every lesson of the level. Free, from the Japan Foundation.' }]],
    ['In the office', [{ title: 'Irodori Elementary 2, lesson 15: The lights in the meeting room were left on.', url: 'https://www.irodori.jpf.go.jp/en/elementary02/audio/lesson15.html', note: 'Audio for the lesson; the PDF is on the level\'s download page. Free, from the Japan Foundation.' }]],
    ['Email and messages'],
    ['Telephone Japanese', [{ title: 'Irodori Elementary 2', url: 'https://www.irodori.jpf.go.jp/en/elementary02/pdf.html', note: 'PDFs and audio for every lesson of the level. Free, from the Japan Foundation.' }]],
    ['Making plans and invitations', [{ title: 'Irodori Starter, lesson 12: Do you want to go for a drink together?', url: 'https://www.irodori.jpf.go.jp/en/starter/audio/lesson12.html', note: 'Audio for the lesson; the PDF is on the level\'s download page. Free, from the Japan Foundation.' }]],
    ['Small talk: weather and seasons'],
    ['Compliments, and how to accept one'],
    ['Apologising'],
    ['Giving and receiving gifts'],
    ['Visiting someone\'s home'],
    ['Holidays and the calendar'],
    ['Talking about what you did'],
    ['Talking about what you will do'],
    ['Asking for time off, and sick days'],
    ['Hobbies and free time'],
    ['Hair, nails and the barber'],
    ['Set phrases you will hear constantly'],
    ['Numbers in the wild: phones, addresses and dates'],
    ['Irodori Elementary 2', [{ title: 'Irodori Elementary 2', url: 'https://www.irodori.jpf.go.jp/en/elementary02/pdf.html', note: 'PDFs and audio for every lesson of the level. Free, from the Japan Foundation.' }]],
    ['Reading: Tadoku level 3', [{ title: 'Tadoku — free books', url: 'https://tadoku.org/japanese/en/free-books-en/', note: 'Free. Filter by Level 3; each book opens on its own.' }]],
    ['Listening: real news', [{ title: 'NHK News Web Easy', url: 'https://news.web.nhk/news/easy/', note: 'Articles with slow audio.' }, { title: 'NHK radio news', url: 'https://www.nhk.or.jp/radionews/', note: 'The real thing, five minutes, updated hourly.' }]],
    ['Writing: a longer text', [{ title: 'HiNative', url: 'https://hinative.com/', note: 'Native speakers correct longer texts, free.' }]],
    ['Speaking: a transaction from start to finish', [{ title: 'HelloTalk', url: 'https://www.hellotalk.com/' }]],
    ['Review: the everyday can-do list'],
    ],
  },
  {
    name: 'Stage 5 · Intermediate grammar',
    lessons: [
    ['～ところ — the point in time', [{ title: 'Imabi — Combination Particles with ところ', url: 'https://imabi.org/combination-particles-with-%e3%81%a8%e3%81%93%e3%82%8d/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～はじめる, ～だす, ～つづける, ～おわる', [{ title: 'Imabi — Start to: ～始める & ～出す', url: 'https://imabi.org/start-to-%ef%bd%9e%e5%a7%8b%e3%82%81%e3%82%8b-%ef%bd%9e%e5%87%ba%e3%81%99-%ef%bd%9e%e3%81%8b%e3%81%91%e3%82%8b/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～きる, ～きれない, ～かける', [{ title: 'Imabi — Used to, Together, Completely: ～慣れる, ～合う, & ～切る', url: 'https://imabi.org/used-to-together/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～なおす, ～あう, ～こむ', [{ title: 'Imabi — Fix/Error: ～忘れる, ～直す, ～間違える, & ～誤る', url: 'https://imabi.org/fix-error-%ef%bd%9e%e5%bf%98%e3%82%8c%e3%82%8b-%ef%bd%9e%e7%9b%b4%e3%81%99-%e9%96%93%e9%81%95%e3%81%88%e3%82%8b-%ef%bd%9e%e8%aa%a4%e3%82%8b/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～がち, ～ぎみ, ～っぽい', [{ title: 'Imabi — The Suffix ～っぽい', url: 'https://imabi.org/the-suffix-%ef%bd%9e%e3%81%a3%e3%81%bd%e3%81%84/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～はずだ and ～はずがない', [{ title: 'Imabi — Planning & Obligation: ～つもりだ & ～はずだ', url: 'https://imabi.org/planning-obligation/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～に違いない and ～おそれがある', [{ title: 'Imabi — No Doubt that: ～に違いない & ～に相違ない', url: 'https://imabi.org/no-doubt-that/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～わけだ, ～わけではない, ～わけがない', [{ title: 'Imabi — わけだ', url: 'https://imabi.org/%e3%82%8f%e3%81%91%e3%81%a0/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～べきだ and ～ものだ', [{ title: 'Imabi — Obligation: ～べきだ', url: 'https://imabi.org/obligation-%ef%bd%9e%e3%81%b9%e3%81%8d%e3%81%a0/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～しかない and ～ざるを得ない', [{ title: 'Imabi — ～ざるを得ない & ～やむを得ない', url: 'https://imabi.org/%ef%bd%9e%e3%81%96%e3%82%8b%e3%82%92%e5%be%97%e3%81%aa%e3%81%84-%e3%82%84%e3%82%80%e3%82%92%e5%be%97%e3%81%aa%e3%81%84/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～ば～ほど — the more, the more', [{ title: 'Imabi — The Particles ほど & くらい', url: 'https://imabi.org/the-particles-%e3%81%bb%e3%81%a9-%e3%81%8f%e3%82%89%e3%81%84/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～ても and ～でも — even if', [{ title: 'Imabi — The Particle も III', url: 'https://imabi.org/the-particle-%e3%82%82-iii/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～ないで and ～なくて — the two negative te-forms', [{ title: 'Imabi — The Negative て Forms: ～なくて & ～ないで', url: 'https://imabi.org/the-negative-%e3%81%a6%e5%bd%a2-%ef%bd%9e%e3%81%aa%e3%81%8f%e3%81%a6-%ef%bd%9e%e3%81%aa%e3%81%84%e3%81%a7/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～ように — manner, purpose and indirect speech', [{ title: 'Imabi — ～ように: So That', url: 'https://imabi.org/so-that/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～かどうか and embedded questions', [{ title: 'Imabi — The Particle か: Indirect Question', url: 'https://imabi.org/the-particle-ka-%e3%81%8b-iii-indirect-question/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～ばよかった and ～ところだった', [{ title: 'Imabi — Conditional Phrases', url: 'https://imabi.org/conditional-phrases/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～たらいい, ～ばいい, ～たらどう', [{ title: 'Imabi — Conditional Phrases', url: 'https://imabi.org/conditional-phrases/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～ようとする and ～たがる', [{ title: 'Imabi — Try: ～ようにする & ～ようとする', url: 'https://imabi.org/try-ii/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～がする, 見える, 聞こえる', [{ title: 'Imabi — table of contents', url: 'https://imabi.org/table-of-contents-%e7%9b%ae%e6%ac%a1/', note: 'Imabi has no page for this point; the contents list the related ones.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～について, ～に関して, ～に対して', [{ title: 'Imabi — About: ～について, ～に関して, & ～をめぐって', url: 'https://imabi.org/about-2/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～によって and ～として', [{ title: 'Imabi — ～によって', url: 'https://imabi.org/%ef%bd%9e%e3%81%ab%e3%82%88%e3%81%a3%e3%81%a6/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～せいで and ～おかげで', [{ title: 'Imabi — Fault: ～せいで & ～に託けて', url: 'https://imabi.org/fault-%ef%bd%9e%e3%81%9b%e3%81%84%e3%81%a7-%ef%bd%9e%e3%81%ab%e3%81%8b%e3%81%93%e3%81%a4%e3%81%91%e3%81%a6/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～うちに and ～間に', [{ title: 'Imabi — While: ～うちに', url: 'https://imabi.org/while-ii-%e3%81%86%e3%81%a1/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～たとたん, ～次第, ～たびに', [{ title: 'Imabi — As soon as: ～や（いなや）, ～なり, ～途端（に）, & ～次第', url: 'https://imabi.org/as-soon-as/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～一方で, ～反面, ～ものの', [{ title: 'Imabi — Opposite: 逆に, 反対に, 反面, & 一方で', url: 'https://imabi.org/opposite-%e9%80%86%e3%81%ab-%e5%8f%8d%e5%af%be%e3%81%ab-%e5%8f%8d%e9%9d%a2-%e4%b8%80%e6%96%b9%ef%bc%88%e3%81%a7%ef%bc%89/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～ばかりか, ～だけでなく, ～上に', [{ title: 'Imabi — Combination Particles with ばかり', url: 'https://imabi.org/combination-particles-with-%e3%81%b0%e3%81%8b%e3%82%8a/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～ようがない and ～きれない', [{ title: 'Imabi — Potential: ～かねる VS ～きれる・きれない VS ～える・うる', url: 'https://imabi.org/potential-iv/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～こそ, ～さえ, ～でも as emphasis', [{ title: 'Imabi — The Particle こそ', url: 'https://imabi.org/the-particle-%e3%81%93%e3%81%9d/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～ということ and ～というのは', [{ title: 'Imabi — Citation: ～という, ということ, & というもの', url: 'https://imabi.org/citation-ii-%ef%bd%9e%e3%81%a8%e3%81%84%e3%81%86-%ef%bd%9e%e3%81%a8%e3%81%84%e3%81%86%e3%81%93%e3%81%a8-%ef%bd%9e%e3%81%a8%e3%81%84%e3%81%86%e3%82%82%e3%81%ae/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～まま — leaving something as it is', [{ title: 'Imabi — Circumstance: まま, 思いきや, & もと', url: 'https://imabi.org/circumstance/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～限り, ～上で, ～次第で', [{ title: 'Imabi — Limit: ～限り, ～限りでは, ～に限って, & more', url: 'https://imabi.org/limit/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～向け, ～向き, ～だらけ, ～ばかり', [{ title: 'Imabi — Suffixes of Appearance: ～だらけ, ～まみれ, & more', url: 'https://imabi.org/suf-viappearance/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～を通じて, ～に基づいて, ～をもとに', [{ title: 'Imabi — Based on: ～に基づいて, ～をもとにして, & more', url: 'https://imabi.org/based-on/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['以上, 以下, 未満, 以内 — bounds'],
    ['The causative-passive, in full', [{ title: 'Imabi — The Causative-Passive', url: 'https://imabi.org/causative-passive/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～させていただく — the humble request', [{ title: 'Imabi — Honorifics: Regular Verbs', url: 'https://imabi.org/honorifics-vi-regular-verbs/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～ていただく and the ladder of requests', [{ title: 'Imabi — Honorifics: Regular Verbs', url: 'https://imabi.org/honorifics-vi-regular-verbs/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['自分, and the words for I and you', [{ title: 'Imabi — Pronouns: Reflexive Pronouns', url: 'https://imabi.org/reflexive-pronouns/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['Male and female speech'],
    ['Dialects, and Kansai-ben', [{ title: 'Imabi — table of contents', url: 'https://imabi.org/table-of-contents-%e7%9b%ae%e6%ac%a1/', note: 'Imabi has no page for this point; the contents list the related ones.' }]],
    ['Contractions in speech'],
    ['Onomatopoeia: 擬音語 and 擬態語'],
    ['Loanwords, and 和製英語'],
    ['話し言葉 and 書き言葉'],
    ['Reporting what someone said', [{ title: 'Imabi — The Citation Particle と', url: 'https://imabi.org/the-particle-%e3%81%a8-ii-citation/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～と思われる and the impersonal voice', [{ title: 'Imabi — 自発動詞 (spontaneous verbs)', url: 'https://imabi.org/spontaneity/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Intermediate Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['Giving an opinion, and softening it'],
    ['Aizuchi: how to listen out loud'],
    ['Fillers and buying time'],
    ['Reading kanji you have not met: on\'yomi patterns', [{ title: 'Jisho — search by radical', url: 'https://jisho.org/#radical', note: 'Radical search; the handwriting box is on the search page.' }]],
    ['Radicals, and looking a kanji up', [{ title: 'Jisho — search by radical', url: 'https://jisho.org/#radical', note: 'Radical search; the handwriting box is on the search page.' }, { title: 'Yomitan', url: 'https://yomitan.wiki/', note: 'Hover-to-read dictionary for the browser. Free.' }]],
    ['Irodori Pre-Intermediate', [{ title: 'Irodori Pre-Intermediate', url: 'https://www.irodori.jpf.go.jp/en/pre-intermediate/pdf.html', note: 'PDFs and audio for every lesson of the level. Free, from the Japan Foundation.' }]],
    ['Reading: native material for children', [{ title: 'Aozora Bunko', url: 'https://www.aozora.gr.jp/' }]],
    ['Reading: manga, and why it is harder than it looks', [{ title: 'Yomitan', url: 'https://yomitan.wiki/', note: 'Hover-to-read dictionary for the browser. Free.' }]],
    ['Listening: drama, variety and anime', [{ title: 'asbplayer', url: 'https://github.com/asbplayer/asbplayer', note: 'Syncs subtitles to video and mines directly from it. Free.' }]],
    ['Listening: podcasts made for Japanese people'],
    ['Writing: an opinion piece', [{ title: 'HiNative', url: 'https://hinative.com/' }, { title: 'italki', url: 'https://www.italki.com/', note: 'Paid, but the cheapest way to get conversation and written corrections.' }]],
    ['Speaking: holding a longer conversation', [{ title: 'italki', url: 'https://www.italki.com/', note: 'Paid, but the cheapest way to get conversation and written corrections.' }]],
    ['JLPT: what it is, and whether to take it', [{ title: 'JLPT official site', url: 'https://www.jlpt.jp/e/', note: 'Level descriptions and free official practice papers.' }]],
    ['Review: the intermediate grammar'],
    ],
  },
  {
    name: 'Stage 6 · Reading real Japanese',
    lessons: [
    ['The transition to native material'],
    ['Yomitan, and reading on a screen', [{ title: 'Yomitan', url: 'https://yomitan.wiki/', note: 'Hover-to-read dictionary for the browser. Free.' }]],
    ['Intensive and extensive reading'],
    ['Your first novel: choosing one'],
    ['Reading a novel: the method'],
    ['Reading speed, and how it grows'],
    ['Furigana, and reading without it'],
    ['Monolingual dictionaries', [{ title: 'Weblio 辞書', url: 'https://www.weblio.jp/', note: 'Free monolingual dictionaries, aggregated.' }, { title: 'コトバンク', url: 'https://kotobank.jp/', note: 'Free; searches 大辞泉, 大辞林 and encyclopaedias together. (goo辞書 closed in June 2025.)' }, { title: 'Yomitan', url: 'https://yomitan.wiki/', note: 'Hover-to-read dictionary for the browser. Free.' }]],
    ['News: the structure of an article', [{ title: 'NHK News', url: 'https://news.web.nhk/newsweb', note: 'The real version, not Easy.' }]],
    ['News vocabulary: the recurring set', [{ title: 'NHK News', url: 'https://news.web.nhk/newsweb', note: 'The real version, not Easy.' }]],
    ['Blogs, forums and short-form Japanese'],
    ['Official documents and forms'],
    ['Technical and academic writing'],
    ['Literary Japanese: what changes', [{ title: 'Aozora Bunko', url: 'https://www.aozora.gr.jp/', note: '17,700+ works, free. Mostly pre-1970, so harder language.' }]],
    ['Classical traces in modern Japanese', [{ title: 'Imabi — The Auxiliary Verb ～ず', url: 'https://imabi.org/the-auxiliary-verb-%ef%bd%9e%e3%81%9a-i/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['Grammar you meet only in reading', [{ title: 'Imabi — table of contents', url: 'https://imabi.org/table-of-contents-%e7%9b%ae%e6%ac%a1/', note: 'Imabi has no page for this point; the contents list the related ones.' }, { title: 'Makino & Tsutsui, Dictionaries of Intermediate and Advanced Japanese Grammar', note: 'Owned.' }]],
    ['和語 and 漢語: the two vocabularies'],
    ['Compound nouns, prefixes and suffixes'],
    ['Reading names', [{ title: 'Yomitan', url: 'https://yomitan.wiki/', note: 'Hover-to-read dictionary for the browser. Free.' }]],
    ['Abbreviations, acronyms and numbers in text'],
    ['Counters, and the rest of them'],
    ['Sentence mining at scale', [{ title: 'Yomitan', url: 'https://yomitan.wiki/', note: 'Hover-to-read dictionary for the browser. Free.' }, { title: 'jpdb.io', url: 'https://jpdb.io/', note: 'Frequency data and a vocabulary-size test.' }]],
    ['Vocabulary: the 10,000 word mark', [{ title: 'jpdb.io', url: 'https://jpdb.io/', note: 'Frequency data and a vocabulary-size test.' }]],
    ['Listening: drama, and the method', [{ title: 'asbplayer', url: 'https://github.com/asbplayer/asbplayer', note: 'Syncs subtitles and mines from video. Free.' }]],
    ['Films, YouTube and the rest'],
    ['Listening without subtitles'],
    ['Shadowing native material'],
    ['Writing: summarising what you read', [{ title: 'HiNative', url: 'https://hinative.com/' }, { title: 'italki', url: 'https://www.italki.com/' }]],
    ['Writing: a review', [{ title: 'HiNative', url: 'https://hinative.com/' }]],
    ['Speaking: explaining something complex', [{ title: 'italki', url: 'https://www.italki.com/' }]],
    ['Speaking: discussing what you read', [{ title: 'italki', url: 'https://www.italki.com/' }]],
    ['Review: reading real Japanese'],
    ],
  },
  {
    name: 'Stage 7 · Advanced grammar',
    lessons: [
    ['～における and ～にあたって', [{ title: 'Imabi — ～において・における', url: 'https://imabi.org/%ef%bd%9e%e3%81%ab%e3%81%8a%e3%81%84%e3%81%a6%e3%83%bb%e3%81%ab%e3%81%8a%e3%81%91%e3%82%8b/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Advanced Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～をめぐって and ～に先立って', [{ title: 'Imabi — Occasion: ～に当たって, ～に先立って, & more', url: 'https://imabi.org/occasion/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Advanced Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～を問わず and ～にかかわらず', [{ title: 'Imabi — Disregard: にもかかわらず, にかかわらず, & を問わず', url: 'https://imabi.org/disregard-i/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Advanced Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～はもとより and ～はおろか', [{ title: 'Imabi — Addition: ～はおろか・もとより, & more', url: 'https://imabi.org/addition/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Advanced Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～ならでは and ～ずにはいられない', [{ title: 'Imabi — Can’t Help: ～ないではいられない', url: 'https://imabi.org/cant-help-i/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Advanced Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～べく, ～べからず, ～んがため', [{ title: 'Imabi — Advanced ～べき Phrases: ～べく, ～べからず, & more', url: 'https://imabi.org/advanced-%ef%bd%9e%e3%81%b9%e3%81%8d-phrases%ef%bd%9e%e3%81%b9%e3%81%8f%e3%82%82%e3%81%aa%e3%81%84-%ef%bd%9e%e3%81%b9%e3%81%8b%e3%82%89%e3%81%9a%e3%83%bb%e3%81%96%e3%82%8b-%ef%bd%9e%e3%81%b9/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Advanced Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～たる and ～なる — the classical attributives', [{ title: 'Imabi — Classical: The Copula Verbs なり & たり', url: 'https://imabi.org/copula-verbs/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Advanced Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～なりに, ～ばかりに, ～あまり', [{ title: 'Imabi — Combination Particles with ばかり', url: 'https://imabi.org/combination-particles-with-%e3%81%b0%e3%81%8b%e3%82%8a/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Advanced Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～ないまでも, ～までだ, ～たりとも', [{ title: 'Imabi — The Particle まで II', url: 'https://imabi.org/the-particle-%e3%81%be%e3%81%a7-ii/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Advanced Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～ともなると, ～とあって, ～こそあれ', [{ title: 'Imabi — “When it Comes to…”: となると, となったら, & となれば', url: 'https://imabi.org/when-it-comes-to-ii-when-it-comes-to-ii%e3%81%a8%e3%81%aa%e3%82%8b%e3%81%a8-%e3%81%a8%e3%81%aa%e3%81%a3%e3%81%9f%e3%82%89-%e3%81%a8%e3%81%aa%e3%82%8c%e3%81%b0/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Advanced Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～に相違ない, ～とみえる, ～んばかり', [{ title: 'Imabi — No Doubt that: ～に違いない & ～に相違ない', url: 'https://imabi.org/no-doubt-that/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Advanced Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['～やら, ～だの, ～なり, ～であれ', [{ title: 'Imabi — The Particles やら, なり, & きり', url: 'https://imabi.org/the-particles-%e3%82%84%e3%82%89-%e3%81%aa%e3%82%8a-%e3%81%8d%e3%82%8a/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Advanced Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['Parsing a long sentence'],
    ['Ellipsis: what Japanese leaves out'],
    ['～のである, and emphasis in writing', [{ title: 'Imabi — The Mood Marker ～のだ', url: 'https://imabi.org/the-mood-marker-%ef%bd%9e%e3%81%ae%e3%81%a0/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'Makino & Tsutsui, A Dictionary of Advanced Japanese Grammar', note: 'Owned. The reference for this stage.' }]],
    ['四字熟語 — four-character compounds'],
    ['ことわざ and 慣用句'],
    ['同音異義語 and 送り仮名'],
    ['Register: 硬い and 柔らかい'],
    ['Reading: essays and criticism', [{ title: '天声人語 (Asahi)', url: 'https://www.asahi.com/rensai/list.html?id=61', note: '600 characters daily. The standard exercise.' }]],
    ['Listening: lectures and talks', [{ title: 'NHK高校講座', url: 'https://edu.web.nhk/kokokoza/', note: 'School lectures on every subject, free.' }]],
    ['Writing: a formal essay', [{ title: 'italki', url: 'https://www.italki.com/', note: 'For written corrections at essay length.' }]],
    ['Speaking: the formal register', [{ title: 'italki', url: 'https://www.italki.com/', note: 'For written corrections at essay length.' }]],
    ['Review: the advanced grammar'],
    ],
  },
  {
    name: 'Stage 8 · Keigo',
    lessons: [
    ['The three systems of keigo', [{ title: 'Imabi — Honorifics: Regular Verbs', url: 'https://imabi.org/honorifics-vi-regular-verbs/', note: 'The same point in the grammar reference underneath the course.' }, { title: '敬語の指針 (Agency for Cultural Affairs)', url: 'https://www.bunka.go.jp/seisaku/bunkashingikai/kokugo/hokoku/pdf/keigo_tosin.pdf', note: 'The official guidance. Free, and the source for the five-category split.' }]],
    ['尊敬語: the special verbs', [{ title: 'Imabi — Honorifics: Irregular Verbs', url: 'https://imabi.org/honorifics-vii-irregular-verbs-i/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['尊敬語: the regular patterns', [{ title: 'Imabi — Honorifics: Regular Verbs', url: 'https://imabi.org/honorifics-vi-regular-verbs/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['謙譲語: the special verbs', [{ title: 'Imabi — Honorifics: Irregular Verbs', url: 'https://imabi.org/honorifics-vii-irregular-verbs-i/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['謙譲語: the regular patterns', [{ title: 'Imabi — Honorifics: Regular Verbs', url: 'https://imabi.org/honorifics-vi-regular-verbs/', note: 'The same point in the grammar reference underneath the course.' }, { title: '敬語の指針 (Agency for Cultural Affairs)', url: 'https://www.bunka.go.jp/seisaku/bunkashingikai/kokugo/hokoku/pdf/keigo_tosin.pdf', note: 'The official guidance. Free, and the source for the five-category split.' }]],
    ['ございます, でございます and 美化語', [{ title: '敬語の指針 (Agency for Cultural Affairs)', url: 'https://www.bunka.go.jp/seisaku/bunkashingikai/kokugo/hokoku/pdf/keigo_tosin.pdf', note: 'The official guidance. Free, and the source for the five-category split.' }]],
    ['内 and 外: who counts as your group'],
    ['二重敬語 and over-politeness', [{ title: '敬語の指針 (Agency for Cultural Affairs)', url: 'https://www.bunka.go.jp/seisaku/bunkashingikai/kokugo/hokoku/pdf/keigo_tosin.pdf', note: 'The official guidance. Free, and the source for the five-category split.' }]],
    ['Keigo on the telephone'],
    ['Keigo in email'],
    ['Asking, refusing and apologising in keigo'],
    ['Keigo mistakes, and when not to use it', [{ title: '敬語の指針 (Agency for Cultural Affairs)', url: 'https://www.bunka.go.jp/seisaku/bunkashingikai/kokugo/hokoku/pdf/keigo_tosin.pdf', note: 'The official guidance. Free, and the source for the five-category split.' }]],
    ['A full business exchange'],
    ['Review: keigo'],
    ],
  },
  {
    name: 'Stage 9 · Living in Japanese',
    lessons: [
    ['Making Japanese the default'],
    ['Japanese for programming', [{ title: 'Qiita', url: 'https://qiita.com/', note: 'Japanese developer articles.' }]],
    ['Games in Japanese'],
    ['Novels: building the habit', [{ title: '読書メーター', url: 'https://bookmeter.com/', note: 'Book logging, in Japanese.' }]],
    ['Literature: the canon', [{ title: 'Aozora Bunko', url: 'https://www.aozora.gr.jp/', note: 'Every classical text, free. Historical kana in many editions.' }]],
    ['Poetry: 俳句 and 短歌'],
    ['The intermediate plateau'],
    ['Measuring progress when it is invisible', [{ title: 'jpdb.io', url: 'https://jpdb.io/' }]],
    ['Vocabulary past 10,000, and kanji past the jōyō', [{ title: '漢検 — Kanji Kentei', url: 'https://www.kanken.or.jp/kanken/', note: 'Past papers published free.' }, { title: 'jpdb.io', url: 'https://jpdb.io/' }]],
    ['Specialised vocabulary: your own field'],
    ['Teaching, translating and explaining'],
    ['Review: living in Japanese'],
    ],
  },
  {
    name: 'Stage 10 · Classical Japanese',
    lessons: [
    ['Classical Japanese: why bother', [{ title: 'Imabi — Introduction to Classical Japanese', url: 'https://imabi.org/intro-to-classical/', note: 'The same point in the grammar reference underneath the course.' }, { title: 'NHK高校講座 古典', url: 'https://edu.web.nhk/kokokoza/', note: 'The school course, with video. Free.' }]],
    ['歴史的仮名遣い — historical kana', [{ title: 'Imabi — Historical かな Orthography', url: 'https://imabi.org/kana-orthography/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['Classical verbs: the conjugation classes', [{ title: 'Imabi — Classical Regular Verbs: 四段', url: 'https://imabi.org/class-regular-verbs-i/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['Classical auxiliaries: き, けり, つ, ぬ, たり, り', [{ title: 'Imabi — Classical: The Auxiliary Verbs ～き & ～けり', url: 'https://imabi.org/the-auxiliary-verbs-%ef%bd%9e%e3%81%8d-%ef%bd%9e%e3%81%91%e3%82%8a/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['Classical auxiliaries: む, べし, らむ, まし', [{ title: 'Imabi — table of contents', url: 'https://imabi.org/table-of-contents-%e7%9b%ae%e6%ac%a1/', note: 'Imabi has no page for this point; the contents list the related ones.' }]],
    ['係り結び — the bound ending', [{ title: 'Imabi — Classical: Bound Particles', url: 'https://imabi.org/bound-particles/', note: 'The same point in the grammar reference underneath the course.' }]],
    ['Reading 枕草子 and 徒然草', [{ title: 'Aozora Bunko', url: 'https://www.aozora.gr.jp/', note: 'Every classical text, free. Historical kana in many editions.' }, { title: 'NHK高校講座 古典', url: 'https://edu.web.nhk/kokokoza/', note: 'The school course, with video. Free.' }]],
    ['平家物語 and the war tales', [{ title: 'Aozora Bunko', url: 'https://www.aozora.gr.jp/', note: 'Every classical text, free. Historical kana in many editions.' }]],
    ['和歌 and 百人一首', [{ title: '百人一首 (Ogura Sansō)', url: 'https://ogurasansou.jp.net/columns_category/hyakunin/', note: 'The poems one by one, with notes, in Japanese.' }]],
    ['漢文 and 訓読', [{ title: 'NHK高校講座 古典', url: 'https://edu.web.nhk/kokokoza/', note: 'The school course, with video. Free.' }]],
    ['Review: classical Japanese'],
    ],
  },
  /* No end, by instruction: "we never stop if possible, ad astra". */
  {
    name: 'Stage 11 · Ad astra',
    lessons: [
    ['What finished would mean'],
    ['A hundred books', [{ title: '読書メーター', url: 'https://bookmeter.com/', note: 'Book logging, in Japanese.' }]],
    ['Keeping it, over years'],
    ],
  },
  {
    name: 'Kanji 1 · The commonest characters',
    lessons: [
    ['Kanji 1 · 日 一 人 大 年 国 中 本', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E6%97%A5%E4%B8%80%E4%BA%BA%E5%A4%A7%E5%B9%B4%E5%9B%BD%E4%B8%AD%E6%9C%AC%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 2 · 二 三 四 五 六 七 八 九', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E4%BA%8C%E4%B8%89%E5%9B%9B%E4%BA%94%E5%85%AD%E4%B8%83%E5%85%AB%E4%B9%9D%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 3 · 十 百 千 万 円 時 分 半', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E5%8D%81%E7%99%BE%E5%8D%83%E4%B8%87%E5%86%86%E6%99%82%E5%88%86%E5%8D%8A%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 4 · 月 火 水 木 金 土 曜', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E6%9C%88%E7%81%AB%E6%B0%B4%E6%9C%A8%E9%87%91%E5%9C%9F%E6%9B%9C%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 5 · 上 下 前 後 左 右 外 行', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E4%B8%8A%E4%B8%8B%E5%89%8D%E5%BE%8C%E5%B7%A6%E5%8F%B3%E5%A4%96%E8%A1%8C%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ],
  },
  {
    name: 'Kanji 2 · Time, people and the common verbs',
    lessons: [
    ['Kanji 6 · 今 先 来 毎 週 午 間 何', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E4%BB%8A%E5%85%88%E6%9D%A5%E6%AF%8E%E9%80%B1%E5%8D%88%E9%96%93%E4%BD%95%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 7 · 口 目 耳 手 足 力 心 体', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E5%8F%A3%E7%9B%AE%E8%80%B3%E6%89%8B%E8%B6%B3%E5%8A%9B%E5%BF%83%E4%BD%93%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 8 · 子 女 男 父 母 友 名 私', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E5%AD%90%E5%A5%B3%E7%94%B7%E7%88%B6%E6%AF%8D%E5%8F%8B%E5%90%8D%E7%A7%81%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 9 · 学 校 生 字 読 書 聞 語', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E5%AD%A6%E6%A0%A1%E7%94%9F%E5%AD%97%E8%AA%AD%E6%9B%B8%E8%81%9E%E8%AA%9E%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 10 · 見 言 話 食 飲 買 出 入', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E8%A6%8B%E8%A8%80%E8%A9%B1%E9%A3%9F%E9%A3%B2%E8%B2%B7%E5%87%BA%E5%85%A5%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ],
  },
  {
    name: 'Kanji 3 · Describing, places and more verbs',
    lessons: [
    ['Kanji 11 · 高 安 新 古 多 少 長 短', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E9%AB%98%E5%AE%89%E6%96%B0%E5%8F%A4%E5%A4%9A%E5%B0%91%E9%95%B7%E7%9F%AD%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 12 · 東 西 南 北 山 川 田 町', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E6%9D%B1%E8%A5%BF%E5%8D%97%E5%8C%97%E5%B1%B1%E5%B7%9D%E7%94%B0%E7%94%BA%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 13 · 天 気 雨 風 空 海 花 色', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E5%A4%A9%E6%B0%97%E9%9B%A8%E9%A2%A8%E7%A9%BA%E6%B5%B7%E8%8A%B1%E8%89%B2%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 14 · 立 休 待 持 作 使 住 知', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E7%AB%8B%E4%BC%91%E5%BE%85%E6%8C%81%E4%BD%9C%E4%BD%BF%E4%BD%8F%E7%9F%A5%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 15 · 店 駅 道 車 電 社 事 方', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E5%BA%97%E9%A7%85%E9%81%93%E8%BB%8A%E9%9B%BB%E7%A4%BE%E4%BA%8B%E6%96%B9%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ],
  },
  {
    name: 'Kanji 4 · Doing, going and the abstract',
    lessons: [
    ['Kanji 16 · 思 考 変 動 働 遊 泳 走', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E6%80%9D%E8%80%83%E5%A4%89%E5%8B%95%E5%83%8D%E9%81%8A%E6%B3%B3%E8%B5%B0%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 17 · 乗 降 着 送 受 返 貸 借', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E4%B9%97%E9%99%8D%E7%9D%80%E9%80%81%E5%8F%97%E8%BF%94%E8%B2%B8%E5%80%9F%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 18 · 楽 悲 強 弱 近 遠 広 早', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E6%A5%BD%E6%82%B2%E5%BC%B7%E5%BC%B1%E8%BF%91%E9%81%A0%E5%BA%83%E6%97%A9%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 19 · 肉 魚 米 茶 酒 薬 服 物', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E8%82%89%E9%AD%9A%E7%B1%B3%E8%8C%B6%E9%85%92%E8%96%AC%E6%9C%8D%E7%89%A9%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ['Kanji 20 · 問 題 答 意 味 用 理 由', [{ title: 'Jisho — these characters, with stroke order', url: 'https://jisho.org/search/%E5%95%8F%E9%A1%8C%E7%AD%94%E6%84%8F%E5%91%B3%E7%94%A8%E7%90%86%E7%94%B1%20%23kanji', note: 'Each character\'s page plays its stroke order.' }]],
    ],
  },
];

// The generated modules follow Kanji 4, in frequency order.
stages.push(
  ...kanjiTrack.modules.map((module) => ({
    name: module.name,
    lessons: module.lessons.map((lesson) => [lesson.name, lesson.sources]),
  })),
);

const out = [
  '-- Generated by scripts/curriculums/japanese.mjs. Read before running.',
  '-- Apply it with `npm run curriculum japanese`, which carries ticks, detail',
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
for (const key of strayDetail) console.error(`! japanese-detail.json has no lesson: ${key}`);
for (const key of strayCards) console.error(`! japanese-cards.json has no lesson: ${key}`);

console.log(out.join('\n'));

const lessons = stages.reduce((n, s) => n + s.lessons.length, 0);
const cardCount = stages.reduce(
  (n, s) => n + s.lessons.reduce((k, [name]) => k + (cards[name]?.length ?? 0), 0),
  0,
);
console.error(`modules: ${stages.length}  lessons: ${lessons}  cards: ${cardCount}`);
