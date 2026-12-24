// Shona — zero to mastery, Standard Shona. The plan, and every ruling, is in
// scripts/curriculums/shona.md; this file is the structure. The material is
// in shona-detail.json and the cards in shona-cards.json, keyed by lesson name.
//
//   npm run curriculum shona            # the live database
//
// THE RULE FOR THIS ONE: every Shona form, tone and gloss in a lesson is taken
// from the FSI Shona Basic Course or Hazel Carter's Shona Language Course,
// read from the page images — never from memory. FSI is Manyika-based (its
// foreword says so) and the standard is Zezuru-based, so a lesson says which
// is which. Stage 11 reads Biblica's Shona Bible instead, quoted unaltered.
// Stage 12 (proverbs and respect) and the lesson *Shona today* take their forms
// from other published sources, each named in the lesson and its sources.
// Built a stage at a time; only what is written is here.

import detail from './shona-detail.json' with { type: 'json' };
import cards from './shona-cards.json' with { type: 'json' };

const SOURCE = 'scripts/curriculums/shona.md';
const NAME = 'Shona';

const q = (value) =>
  value === null || value === undefined ? 'null' : `'${String(value).replace(/'/g, "''")}'`;

const NOW = new Date().toISOString();
const CURRICULUM = `(select id from curriculums where name = ${q(NAME)})`;
/** The lesson just inserted. The other scripts use the same trick. */
const LESSON = '(select max(id) from lessons)';

/** Every key asked for, so a stray one in a data file can be found. */
const askedDetail = new Set();
const askedCards = new Set();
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

/**
 * A card's natural key, which is what the database matches on: curriculum,
 * kind and front. Two lessons claiming the same one is a silent bug -- the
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

/**
 * A lesson is either a bare name or [name, sources]. Sources are per-lesson
 * rows in `sources`; the curriculum's OWN list (lesson_id is null) is
 * dashboard-owned and no script regenerates it.
 */
const nameOf = (lesson) => (Array.isArray(lesson) ? lesson[0] : lesson);
const sourcesOf = (lesson) => (Array.isArray(lesson) ? (lesson[1] ?? []) : []);

// Where each unit begins in the PDF (printed page + 17), so a lesson opens the
// 536-page scan at its own unit. `#page=N` works in most browsers' viewers.
const FSI_PAGE = {
  1: 18, 2: 28, 3: 36, 4: 40, 5: 49, 6: 65, 7: 82, 8: 92, 9: 102, 10: 114,
  11: 123, 12: 134, 13: 142, 14: 152, 15: 162, 16: 173, 17: 182, 18: 192, 19: 202, 20: 212,
  21: 220, 22: 231, 23: 241, 24: 253, 25: 263, 26: 273, 27: 282, 28: 293, 29: 305, 30: 315,
  31: 330, 32: 338, 33: 347, 34: 355, 35: 362, 36: 371, 37: 379, 38: 385, 39: 396, 40: 406,
  41: 417, 42: 425, 43: 432, 44: 444, 45: 450, 46: 458, 47: 466, 48: 477, 49: 487,
};
const FSI_PDF = 'https://fsi-language-courses-media.nyc3.cdn.digitaloceanspaces.com/languages/Shona/Basic/FSI%20-%20Shona%20Basic%20Course%20-%20Student%20Text.pdf';
const fsiText = (n) => ({
  title: `FSI Shona Basic Course — student text, Unit ${n}`,
  url: `${FSI_PDF}#page=${FSI_PAGE[n]}`,
  note: `Unit ${n} begins on PDF page ${FSI_PAGE[n]} (printed page ${FSI_PAGE[n] - 17}). Stevick, with Mr and Mrs Mataranyika, 1965. Public domain. Manyika-based.`,
});
const FSI_GLOSSARY = {
  title: 'FSI Shona Basic Course — Glossary',
  url: `${FSI_PDF}#page=499`,
  note: 'The Glossary begins on PDF page 499; the tones given for single words come from it.',
};
const fsiUnit = (n) => ({
  title: `FSI Shona Basic Course — Unit ${n} recording`,
  url: `https://fsi-language-courses-media.nyc3.cdn.digitaloceanspaces.com/languages/Shona/Basic/FSI%20-%20Shona%20Basic%20Course%20-%20Unit%20${String(n).padStart(2, '0')}.mp3`,
  note: 'The recording for this unit. Listen before reading.',
});
const VASHONA = {
  title: 'VaShona dictionary',
  url: 'https://vashona.com/en/',
  note: 'A free Shona–English dictionary that labels dialect forms (Manyika, Zezuru, Karanga) and Standard Shona. Volunteer-made: let your partner confirm.',
};
const CARTER = {
  title: 'Hazel Carter, Shona Language Course, Books I–III (1986)',
  url: 'https://digital.library.wisc.edu/1711.dl/B75BIG2GUDWCL8G',
  note: 'Zezuru, tone-marked: the standard forms. Free to read online; in copyright.',
};

// Stage 11 reads the Bible. The Shona is Biblica's, CC BY-SA 4.0, quoted
// unaltered; the English beside it is the Berean Standard Bible, public domain.
const chapter = (book, n) => `${book}${String(n).padStart(book === 'PSA' ? 3 : 2, '0')}`;
const BOOK = { GEN: 'Genesis', MAT: 'Matthew', LUK: 'Luke', JHN: 'John', PSA: 'Psalm', PHP: 'Philippians', '1CO': '1 Corinthians' };
const biblica = (book, n) => ({
  title: `Bhaibheri Dzvene Rakasununguka MuChiShona Chanhasi (Open Shona Contemporary Bible) — ${BOOK[book]} ${n}`,
  url: `https://ebible.org/sna/${chapter(book, n)}.htm`,
  note: 'Copyright © 2005, 2018 Biblica, Inc. CC BY-SA 4.0. Untoned, standard Shona. Quoted without alteration.',
});
const bsb = (book, n) => ({
  title: `Berean Standard Bible — ${BOOK[book]} ${n}`,
  url: `https://ebible.org/engbsb/${chapter(book, n)}.htm`,
  note: 'Public domain. The English set beside each verse.',
});
// No free recording of Biblica's text was found; Bible.is streams another
// Shona translation aloud, which gives the sound of Bible Shona.
const audio = (book, n) => ({
  title: `Bible.is — Shona Version (Bhaibheri Dzvene), ${BOOK[book]} ${n}, audio`,
  url: `https://live.bible.is/bible/SNASUV/${book}/${n}`,
  note: 'Free to stream. A different Shona translation from Biblica\'s, so the words will not always match the lesson: listen for the sound and the tones.',
});

// Stage 12, proverbs and respect. Published sources, each opened when the
// stage was written (24 Dec 2026); the copyrighted ones are quoted briefly.
const src = (title, url, note) => ({ title, url, note });
const MASHIRI = src('Pedzisai Mashiri, "Terms of Address in Shona: A Sociolinguistic Approach", Zambezia 26(1), 1999',
  'https://pdfproc.lib.msu.edu/?file=%2FDMC%2FAfrican+Journals%2Fpdfs%2FJournal+of+the+University+of+Zimbabwe%2Fvol26n1%2Fjuz026001007.pdf',
  'Who gets the plural of respect, kin terms as titles, teknonyms. University of Zimbabwe journal, free to read.');
const ATLAS = (page, what) => src(`Cultural Atlas — Zimbabwean culture: ${what}`,
  `https://theculturalatlas.org/zimbabwean-culture/zimbabwean-culture-${page}`,
  'Customs of greeting, visiting and respect, written for visitors.');
const LANGMEDIA = (file, what) => src(`LangMedia CultureTalk Zimbabwe — "${what}" (transcript)`,
  `https://langmedia.s3.us-east-2.amazonaws.com/s3fs-public/documents/${file}`,
  'Five College Center for World Languages: Zimbabweans speaking, in Shona with English.');
const CARTER_III = src('Hazel Carter, Shona Language Course, Book III — Exercises p. 20, Key p. 43',
  'https://asset.library.wisc.edu/1711.dl/GR2MXVY7LJLLP8R/E/file-fd846.pdf#page=270',
  'Proverbs and idioms with their meanings (the Key is on PDF page 293). Free to read; in copyright.');
const PONGWENI = src('Alex Pongweni, "Individual Agency and Responsibility in African Proverbial Discourse", JSHSS 5(2), 2016',
  'https://journals.unam.edu.na/index.php/JSHSS/article/view/1048',
  'Some fifty Shona proverbs, each split at its two halves and translated. Free to read.');
const MANDOVA = src('Evans Mandova and Agrippa Chingombe, "The Shona Proverb as an Expression of Unhu/Ubuntu", 2013',
  'https://hrmars.com/papers_submitted/9753/the-shona-proverb-as-an-expression-of-unhu-ubuntu.pdf',
  'Proverbs of cooperation and giving. CC BY 4.0.');
const MAKAUDZE = src('Godwin Makaudze, "Children and Childhood in Shona Proverbs", SAJFS 30(1), 2021',
  'https://unisapressjournals.co.za/index.php/SAJFS/article/view/7486',
  'Proverbs about children and teaching, and what a proverb is.');
const MPOFU = src('Nomalanga Mpofu, "The Lemmatisation of Fixed Expressions in Duramazwi Guru reChiShona", Lexikos 17, 2007',
  'https://lexikos.journals.ac.za/pub/article/view/1179/695',
  'How the University of Zimbabwe\'s Shona dictionary enters proverbs and idioms, with examples and their meanings.');
const AFRIPROV = src('African Proverbs, Sayings and Stories — January 2002 proverb (Shona)',
  'https://afriprov.tangaza.ac.ke/jan2002/', 'Kure ndokusina, with its meaning and variants.');
const CHADAMOYO = src('Patrick Chadamoyo and Emmanuel Dumbu, "Indigenous knowledge language systems as source of educational psychology principles", Research on Humanities and Social Sciences 2(6), 2012',
  null, 'IISTE journal. A second printing of several proverbs in this stage.');
const MBERI = src('E. N. Mberi, A. Masowa and J. B. Siakavuba, "The Kubata Maoko Register and Its Social Context among the Shona", Journal of Law and Social Science 6(3), 2022',
  'https://journals.unza.zm/index.php/JLSS/article/download/1582/1056/',
  'The words of condolence and their answers. University of Zambia; the site\'s certificate may warn in some browsers.');
const KAGUDA = src('Dennis Kaguda, "Death and dying: the language used in coping with death in the Shona society", JSHSS 1(2), 2012',
  'https://journals.unam.edu.na/index.php/JSHSS/article/download/866/692/2819',
  'Words of consolation, and how death is not named.');
const MUSIYIWA = src('Mickias Musiyiwa, "Shona Praise Poetry (Zimbabwe)", Poetry International, 2003',
  'https://poetryinternationalweb.org/pi/site/poet/item/5751/Shona-Praise-Poetry',
  'Totems and their praise names.');
const LIVING_DICTIONARY = src('Shona Living Dictionary', 'https://livingdictionaries.app/shona',
  '704 entries with recordings by Shona speakers: hear a word\'s tone.');
const FSI_COURSE_PAGE = src('FSI Shona Basic Course — all units', 'https://fsi-languages.yojik.eu/languages/FSI/fsi-shona.html',
  'The student text, the 35 recordings and a zip of everything, for keeping a copy.');
const BIBLICA_ALL = src('Bhaibheri Dzvene Rakasununguka MuChiShona Chanhasi — every book', 'https://ebible.org/sna/index.htm',
  'Biblica, CC BY-SA 4.0: the Shona Bible to read straight through.');

const stages = [
  {
    name: 'Stage 1 · The sounds, tone, and greeting someone',
    lessons: [
      ['How this curriculum works', [fsiText(1), fsiUnit(1), CARTER]],
      ['Stress: the next-to-last syllable', [fsiText(1), fsiUnit(1)]],
      ['High and low tone', [fsiText(1), fsiUnit(1), CARTER]],
      ['Reading the tone marks', [fsiText(1), fsiUnit(1), CARTER]],
      ['The w-sounds: ngw, mw, pw', [fsiText(1), fsiUnit(1)]],
      ['The letter v, and vh and w', [fsiText(1), fsiUnit(1)]],
      ['The whistled sounds: zv and sv', [fsiText(1), fsiUnit(1), CARTER]],
      ['The heavy h, and mh and nh', [fsiText(1), fsiUnit(1), fsiUnit(2)]],
      ['The dialect marks in FSI', [fsiText(1), fsiUnit(1), CARTER]],
      ['Good morning', [fsiText(1), fsiUnit(1), CARTER]],
      ['A tone that changes in the sentence', [fsiText(1), fsiUnit(1), fsiUnit(2)]],
      ['Asking after the children', [fsiText(1), fsiUnit(1), fsiUnit(2)]],
      ['Forms of address', [fsiText(2), fsiUnit(2)]],
      ['A low raised after a high', [fsiText(2), fsiUnit(2)]],
      ['I slept, you slept, they slept', [fsiText(2), fsiUnit(2)]],
      ['Saying it gently: zvangu, zvavo, zvayo', [fsiText(2), fsiUnit(2)]],
      ['Concord: the first look', [fsiText(2), fsiUnit(2)]],
      ['Drilling: substitution, and the notched card', [fsiText(2), fsiUnit(2)]],
      ['Good afternoon: spending the day', [fsiText(3), fsiUnit(3), CARTER]],
      ['High verbs and low verbs', [fsiText(3), fsiUnit(3)]],
      ['"If you also": the polite return', [fsiText(3), fsiUnit(3), CARTER]],
      ['The plural of respect', [fsiText(3), fsiUnit(3)]],
      ['Sons, daughters, girls and boys', [fsiText(4), fsiUnit(4)]],
      ['Noun classes: the table', [fsiText(4), fsiUnit(4)]],
      ['Which "they slept"?', [fsiText(4), fsiUnit(4)]],
      ['The pro-verbs: how, like that, like this', [fsiText(4), fsiUnit(4)]],
      ['Leaving, thanks, and getting by', [CARTER]],
      ['Greeting for real: practice conversations', [fsiText(4), fsiUnit(4)]],
    ],
  },
  {
    name: 'Stage 2 · Who, where, when, and how many',
    lessons: [
      ['Meeting on the road: who are you?', [fsiText(5), fsiUnit(5)]],
      ['Where do you live?', [fsiText(5), fsiUnit(5)]],
      ['The -no- tense: now, usually, or later', [fsiText(5), fsiUnit(5)]],
      ['Subject prefixes for every class', [fsiText(5), fsiUnit(5)]],
      ['The tones of the -no- tense', [fsiText(5), fsiUnit(5)]],
      ['What do you do? Work and its verbs', [fsiText(5), fsiUnit(5)]],
      ['Places: in, at, to', [fsiText(5), fsiUnit(5)]],
      ['"Where?" questions', [fsiText(5), fsiUnit(5)]],
      ['When did you come?', [fsiText(6), fsiUnit(6)]],
      ['The -ka- tense: yesterday or before', [fsiText(6), fsiUnit(6)]],
      ['The days of the week', [fsiText(6), fsiUnit(6)]],
      ['Numbers from one to ten', [fsiText(6), fsiUnit(6)]],
      ['Numbers agree with what they count', [fsiText(6), fsiUnit(6), fsiUnit(8)]],
      ['Weeks, months and years', [fsiText(6), fsiUnit(6)]],
      ['"Ago": the time that has ended', [fsiText(6), fsiUnit(6)]],
      ['-ndo- and -zo-: go and do, and do later', [fsiText(6), fsiUnit(6)]],
      ['A large family', [fsiText(7), fsiUnit(7)]],
      ['The -cha- tense: will, and still', [fsiText(7), fsiUnit(7)]],
      ['One-syllable verbs', [fsiText(7), fsiUnit(7)]],
      ['My, your, his: possessives', [fsiText(7), fsiUnit(7)]],
      ['Its, of it: possessives for every class', [fsiText(7), fsiUnit(7)]],
      ['At the store: what would you like?', [fsiText(8), fsiUnit(8)]],
      ['The -nga- tense: can, may, would like', [fsiText(8), fsiUnit(8)]],
      ['I, you, he, we, they', [fsiText(8), fsiUnit(8)]],
      ['Places one might go', [fsiText(8), fsiUnit(8)]],
      ['Big, small, narrow, white: strong adjectives', [fsiText(7), fsiUnit(7), fsiUnit(8)]],
      ['He said "I will go": reported speech', [fsiText(8), fsiUnit(8)]],
      ['Shona today: the words that changed', [VASHONA]],
      ['Stage 2 in conversation', [fsiText(6), fsiUnit(6), fsiUnit(8)]],
    ],
  },
  {
    name: 'Stage 3 · Being, doing, this and that, and not',
    lessons: [
      ['Selling bananas', [fsiText(9), fsiUnit(9)]],
      ['-ri: am, is, are', [fsiText(9), fsiUnit(9)]],
      ['I am doing: -ri with the infinitive', [fsiText(9), fsiUnit(9)]],
      ['What? The ending -nyi', [fsiText(9), fsiUnit(9)]],
      ['This and that: the demonstratives', [fsiText(9), fsiUnit(9)]],
      ['How much is this one?', [fsiText(9), fsiUnit(9)]],
      ['Looking for someone', [fsiText(10), fsiUnit(10)]],
      ['The past of today', [fsiText(10), fsiUnit(10)]],
      ['What did you do today?', [fsiText(10), fsiUnit(10)]],
      ['The -i- tense: used to, and would like', [fsiText(10), fsiUnit(10)]],
      ['Which path goes to town?', [fsiText(11), fsiUnit(11)]],
      ['Relative verbs: the one that …', [fsiText(11), fsiUnit(11)]],
      ['Adjectives that are verbs', [fsiText(11), fsiUnit(11)]],
      ['It is, that is the one: ndi-', [fsiText(11), fsiUnit(11)]],
      ['Who is doing it?', [fsiText(11), fsiUnit(11)]],
      ['I don\'t speak Shona well', [fsiText(12), fsiUnit(12)]],
      ['Not: the negative of -no-', [fsiText(12), fsiUnit(12)]],
      ['Can\'t, and don\'t want to', [fsiText(12), fsiUnit(12)]],
      ['Stage 3 in conversation', [fsiText(10), fsiUnit(10), fsiUnit(11), fsiUnit(12)]],
    ],
  },
  {
    name: 'Stage 4 · Commands, having, and him, her, it',
    lessons: [
      ['Shona for the lesson itself', [fsiText(13), fsiUnit(13)]],
      ['Didn\'t: the past negative', [fsiText(13), fsiUnit(13)]],
      ['Commands', [fsiText(13), fsiUnit(13)]],
      ['Again: -zve', [fsiText(13), fsiUnit(13)]],
      ['What do you have? At the vegetable stall', [fsiText(14), fsiUnit(14)]],
      ['And, with: na', [fsiText(14), fsiUnit(14)]],
      ['Having: -ne', [fsiText(14), fsiUnit(14)]],
      ['Friends are coming', [fsiText(15), fsiUnit(15)]],
      ['Me, you, him, them: object prefixes', [fsiText(15), fsiUnit(15)]],
      ['Object prefixes and tone', [fsiText(15), fsiUnit(15)]],
      ['Do you know me?', [fsiText(15), fsiUnit(15)]],
      ['Not, with an object', [fsiText(15), fsiUnit(15), fsiUnit(16)]],
      ['My house is small', [fsiText(16), fsiUnit(16)]],
      ['It is small: the independent form', [fsiText(16), fsiUnit(16)]],
      ['About to: the -o- form, and beginning', [fsiText(16), fsiUnit(16)]],
      ['Stage 4 in conversation', [fsiText(13), fsiUnit(13), fsiUnit(16)]],
    ],
  },
  {
    name: 'Stage 5 · In and at, ever, too, and all',
    lessons: [
      ['Going to the hospital', [fsiText(17), fsiUnit(17)]],
      ['Pa-, ku-, mu-: the place classes', [fsiText(17), fsiUnit(17)]],
      ['There are many: a place as the subject', [fsiText(17), fsiUnit(17)]],
      ['At our place, at whose place: kwa-', [fsiText(17), fsiUnit(17), fsiUnit(19)]],
      ['Just, for a while, ever: -mbo-', [fsiText(17), fsiUnit(17)]],
      ['The first sign, the second town: ordinals', [fsiText(17), fsiUnit(17)]],
      ['Are you enjoying the sadza?', [fsiText(18), fsiUnit(18)]],
      ['Too, also: -wo', [fsiText(18), fsiUnit(18)]],
      ['With me, with him: na and the pronouns', [fsiText(18), fsiUnit(18)]],
      ['Put it on the table, take it out of the pot', [fsiText(18), fsiUnit(18)]],
      ['All of us, every one: -ose', [fsiText(18), fsiUnit(18)]],
      ['Yes and no in every tense', [fsiText(18), fsiUnit(18)]],
      ['Groundnuts by the sack', [fsiText(19), fsiUnit(19)]],
      ['With it, with them: na and the class pronouns', [fsiText(19), fsiUnit(19)]],
      ['Of millet, of rice: the linking prefix', [fsiText(19), fsiUnit(19)]],
      ['Sentences without a verb', [fsiText(19), fsiUnit(19), fsiUnit(20)]],
      ['Peanut butter soup', [fsiText(20), fsiUnit(20)]],
      ['What is it like? -dini again', [fsiText(20), fsiUnit(20)]],
      ['Stage 5 in conversation', [fsiText(17), fsiUnit(17), fsiUnit(18), fsiUnit(19), fsiUnit(20)]],
    ],
  },
  {
    name: "Stage 6 · For and by, if and why, now, and mine",
    lessons: [
      ["Six shillings of sugar", [fsiText(21), fsiUnit(21)]],
      ["For you, for us: the applicative -ir-, -er-", [fsiText(21), fsiUnit(21)]],
      ["Where did you get the firewood?", [fsiText(21), fsiUnit(21)]],
      ["Stop, must, do well, refuse", [fsiText(21), fsiUnit(21)]],
      ["With what? The prefix nge-", [fsiText(21), fsiUnit(21)]],
      ["An axe for cutting trees", [fsiText(21), fsiUnit(21)]],
      ["I come from another state", [fsiText(22), fsiUnit(22)]],
      ["Zezuru, Manyika, Ndau: peoples and customs", [fsiText(22), fsiUnit(22)]],
      ["Alike and different: -fanana and -siyana", [fsiText(22), fsiUnit(22)]],
      ["For ourselves: the reflexive -zvi-", [fsiText(22), fsiUnit(22)]],
      ["Like a child: sa-", [fsiText(22), fsiUnit(22)]],
      ["A letter from Bulawayo", [fsiText(23), fsiUnit(23)]],
      ["Brothers, sisters, grandfathers", [fsiText(23), fsiUnit(23)]],
      ["Was eaten: the passive -w-", [fsiText(23), fsiUnit(23)]],
      ["By whom? The doer after a passive", [fsiText(23), fsiUnit(23)]],
      ["If you wish: the -chi- form", [fsiText(23), fsiUnit(23)]],
      ["By bus, by train: getting about", [fsiText(23), fsiUnit(23)]],
      ["My flowers have grown", [fsiText(24), fsiUnit(24)]],
      ["Why? Ngenyi and the -chi- form", [fsiText(24), fsiUnit(24)]],
      ["Visible, edible, drinkable: -ik-, -ek-", [fsiText(24), fsiUnit(24)]],
      ["Cuttable, or cut by Father", [fsiText(24), fsiUnit(24)]],
      ["The seeds are coming up", [fsiText(25), fsiUnit(25)]],
      ["Now it is: the -aya tense of -va", [fsiText(25), fsiUnit(25)]],
      ["Go on, or refuse: -ramba", [fsiText(25), fsiUnit(25)]],
      ["Really: -bvira", [fsiText(25), fsiUnit(25)]],
      ["Are these children yours?", [fsiText(26), fsiUnit(26)]],
      ["We have it: -na- with -o", [fsiText(26), fsiUnit(26)]],
      ["Mine, yours, theirs: nde- with possessives", [fsiText(26), fsiUnit(26)]],
      ["There, in there: -po, -ko, -mwo", [fsiText(26), fsiUnit(26)]],
      ["Stage 6 in conversation", [fsiText(21), fsiUnit(21), fsiUnit(22), fsiUnit(23), fsiUnit(24), fsiUnit(25), fsiUnit(26)]],
    ],
  },
  {
    name: "Stage 7 · When, without, one another, and let's",
    lessons: [
      ["Planting flowers", [fsiText(27), fsiUnit(27)]],
      ["Cooking sadza, step by step", [fsiText(27), fsiUnit(27)]],
      ["When I've finished: tonal participials", [fsiText(27), fsiUnit(27)]],
      ["I saw him at home: -ri as a participial", [fsiText(27), fsiUnit(27)]],
      ["What will you do when …?", [fsiText(27), fsiUnit(27)]],
      ["Picking stones, ploughing, sowing", [fsiText(27), fsiUnit(27)]],
      ["Which way to Muradzikwa?", [fsiText(28), fsiUnit(28)]],
      ["Planting maize", [fsiText(28), fsiUnit(28)]],
      ["Bear left: participials with -na", [fsiText(28), fsiUnit(28)]],
      ["The school itself: chaipo, chaizvo", [fsiText(28), fsiUnit(28)]],
      ["Without stopping: the negative participial", [fsiText(28), fsiUnit(28)]],
      ["Why are there no trees? -sina", [fsiText(28), fsiUnit(28)]],
      ["The one who doesn't: negative relatives", [fsiText(28), fsiUnit(28)]],
      ["A trip to America", [fsiText(29), fsiUnit(29)]],
      ["Its buildings: possessives with two concords", [fsiText(29), fsiUnit(29)]],
      ["It is a road: independent nouns", [fsiText(29), fsiUnit(29)]],
      ["Seeing one another: -ana", [fsiText(29), fsiUnit(29)]],
      ["The road to Nyanga", [fsiText(29), fsiUnit(29)]],
      ["I lost my money", [fsiText(30), fsiUnit(30)]],
      ["Starting a new school", [fsiText(30), fsiUnit(30)]],
      ["That we may go: the subjunctive", [fsiText(30), fsiUnit(30)]],
      ["Let's go: the hortative", [fsiText(30), fsiUnit(30)]],
      ["The field that they ploughed", [fsiText(30), fsiUnit(30)]],
      ["The money that was lost", [fsiText(30), fsiUnit(30)]],
      ["At the headman's council", [fsiText(31), fsiUnit(31)]],
      ["We left him without speaking", [fsiText(31), fsiUnit(31)]],
      ["A letter I can't read", [fsiText(31), fsiUnit(31)]],
      ["Go and water the seeds", [fsiText(31), fsiUnit(31)]],
      ["Stage 7 in conversation", [fsiText(27), fsiUnit(27), fsiUnit(28), fsiUnit(29), fsiUnit(30), fsiUnit(31)]],
    ],
  },
  {
    name: "Stage 8 · Don't, must, still, had, and if",
    lessons: [
      ["An invitation to a wedding", [fsiText(32), fsiUnit(32)]],
      ["Singer and singing: nouns made from verbs", [fsiText(32), fsiUnit(32)]],
      ["Don't: usa- and the negative command", [fsiText(32), fsiUnit(32)]],
      ["They told us not to: tisa-, with and without an object", [fsiText(32), fsiUnit(32)]],
      ["Who finished it? The causative answer", [fsiText(32), fsiUnit(32)]],
      ["Not yet: -sati and the -a- tense", [fsiText(32), fsiUnit(32)]],
      ["Bathing the baby", [fsiText(33), fsiUnit(33)]],
      ["Like what? Like soap: -dai", [fsiText(33), fsiUnit(33)]],
      ["You must: the prefix -na-", [fsiText(33), fsiUnit(33)]],
      ["On the bus to Mutambara", [fsiText(33), fsiUnit(33)]],
      ["Lotion, a shirt, and to bed", [fsiText(34), fsiUnit(34)]],
      ["Give it to Father: -pa, -mwa, -dya with an object", [fsiText(34), fsiUnit(34)]],
      ["Not on the bed, where it is dry", [fsiText(34), fsiUnit(34)]],
      ["Give us axes so we can split wood", [fsiText(34), fsiUnit(34)]],
      ["Minding the children", [fsiText(35), fsiUnit(35)]],
      ["Ka- and tu-: little things", [fsiText(35), fsiUnit(35)]],
      ["So you have one, have you? -su", [fsiText(35), fsiUnit(35)]],
      ["Chi- before a command", [fsiText(35), fsiUnit(35)]],
      ["Do it well: -natsa", [fsiText(35), fsiUnit(35)]],
      ["A girl to help in the house", [fsiText(36)]],
      ["Still at it: -chi(ri) and -ndo-", [fsiText(36)]],
      ["Had arrived, will have arrived: -nga", [fsiText(36)]],
      ["Who had been ploughing? -nga in questions and relatives", [fsiText(36)]],
      ["A bright boy and no money", [fsiText(37)]],
      ["If it were possible: dai", [fsiText(37)]],
      ["Whose is it? Nde- before \"of\", and something to do", [fsiText(37)]],
      ["Three times a week: ka- for how often", [fsiText(37)]],
      ["Stage 8 in conversation", [fsiText(32), fsiUnit(32), fsiUnit(34), fsiUnit(35)]],
    ],
  },
  {
    name: "Stage 9 · If and when, the one we both know, and the first stories",
    lessons: [
      ["Writing home: stamps and the post office", [fsiText(38)]],
      ["Paying the car tax, and a meeting in town", [fsiText(38)]],
      ["Potatoes for Penhalonga, and a burned dress", [fsiText(38)]],
      ["Gogogo: coming in, and visiting the sick", [fsiText(38)]],
      ["Zv- with no noun: a little, well, come in", [fsiText(38)]],
      ["That one we both know: -ya", [fsiText(38)]],
      ["She slept a little better: the ideophonic form", [fsiText(38)]],
      ["If he goes: the dependent -ka- tense", [fsiText(38)]],
      ["When it is over: -kange, and -ka- beside -cha-", [fsiText(38)]],
      ["The rains, the heat, the harvest: the seasons", [fsiText(39)]],
      ["The time for fertilizing: a farmer's dialogue", [fsiText(39)]],
      ["We've read enough: the classroom, and greeting travellers", [fsiText(39)]],
      ["We move constantly: moving house, and seasons abroad", [fsiText(39)]],
      ["Some, other: -mwe", [fsiText(39)]],
      ["Nouns made from verbs", [fsiText(39)]],
      ["Dug a little: crops, participials and ideophones", [fsiText(39)]],
      ["The time of sowing: the linking prefix before a verb", [fsiText(39)]],
      ["Still hot, cool now: -chi- and -ya-", [fsiText(39)]],
      ["Congratulations on the new dress", [fsiText(40)]],
      ["Two-line conversations: at home and on the farm", [fsiText(40)]],
      ["Two-line conversations: in town and on the road", [fsiText(40)]],
      ["Tsuro and Diro steal sweet potatoes", [fsiText(41)]],
      ["Asking about the story: here?, ndiani?, -nyi?", [fsiText(41)]],
      ["Tsuro and Diro in Zvanyanya's field", [fsiText(42)]],
      ["Hyena breaks a leg", [fsiText(42)]],
      ["Chuma and Chibharo, and the manyana", [fsiText(43)]],
      ["The kudu hunt", [fsiText(43)]],
      ["The forgotten axe", [fsiText(43)]],
      ["Stage 9 in conversation", [fsiText(38)]],
    ],
  },
  {
    name: "Stage 10 · Reading alone: three tales, a country, and the news",
    lessons: [
      ["Reading on your own: how FSI's last units work", [fsiText(41)]],
      ["The monkey and the gourd", [fsiText(44)]],
      ["Being, while: the tilde forms", [fsiText(27)]],
      ["Without: -sina, and not: -sika-", [fsiText(28)]],
      ["Nge-: by, because of, with", [fsiText(21)]],
      ["The drought and the well", [fsiText(45)]],
      ["The hare ties the guard", [fsiText(45)]],
      ["Was tied, was given: the passive -wa", [fsiText(23)]],
      ["Ka-: how the hare is spoken of", [fsiText(45)]],
      ["W for v: the Manyika spellings", [fsiText(45)]],
      ["The hyena and the hare", [fsiText(46)]],
      ["The hyena in the anthill", [fsiText(46)]],
      ["Let's go, tie me: the subjunctive in the texts", [fsiText(30)]],
      ["Saying, thinking, running: -chi- in a story", [fsiText(23)]],
      ["Had been, had already: -kange and -nga", [fsiText(36)]],
      ["Already, now: -a-, -aa- and -ava", [fsiText(25)]],
      ["Then, so, afterwards: how the stories join", [fsiText(44)]],
      ["Southern Rhodesia: what the land yields", [fsiText(47)]],
      ["Bounded by rivers: north, south, east and west", [fsiText(47)]],
      ["Rhodesia in the news, 1965", [fsiText(48)]],
      ["Printed every day: the newspapers", [fsiText(48)]],
      ["Women's clubs: misono", [fsiText(49)]],
      ["Each and every: rimwe narimwe", [fsiText(48)]],
      ["A cough that spreads", [fsiText(49)]],
      ["Totems: mitupo", [fsiText(49)]],
      ["Here? Who? Why? FSI's four questions", [fsiText(44)]],
      ["Stage 10 in conversation", [fsiText(44)]],
    ],
  },
  {
    name: "Stage 11 · Reading the Shona Bible",
    lessons: [
      ["Let there be light: the Shona Bible", [biblica('GEN', 1), bsb('GEN', 1), audio('GEN', 1), FSI_GLOSSARY]],
      ["Our Father: Baba vedu", [biblica('MAT', 6), bsb('MAT', 6), audio('MAT', 6), FSI_GLOSSARY]],
      ["God, have mercy on me: the publican", [biblica('LUK', 18), bsb('LUK', 18), audio('LUK', 18), FSI_GLOSSARY]],
      ["Lord, now you dismiss your servant: Simeon", [biblica('LUK', 2), bsb('LUK', 2), audio('LUK', 2), FSI_GLOSSARY]],
      ["Blessed are the poor in spirit: the Beatitudes", [biblica('MAT', 5), bsb('MAT', 5), audio('MAT', 5), FSI_GLOSSARY]],
      ["Have mercy on me, O God: Psalm 51 (50), verses 1–9", [biblica('PSA', 51), bsb('PSA', 51), audio('PSA', 51), FSI_GLOSSARY]],
      ["Create in me a clean heart: Psalm 51 (50), verses 10–19", [biblica('PSA', 51), bsb('PSA', 51), audio('PSA', 51), FSI_GLOSSARY]],
      ["Bless the Lord, O my soul: Psalm 103 (102), verses 1–11", [biblica('PSA', 103), bsb('PSA', 103), audio('PSA', 103), FSI_GLOSSARY]],
      ["As far as the east is from the west: Psalm 103 (102), verses 12–22", [biblica('PSA', 103), bsb('PSA', 103), audio('PSA', 103), FSI_GLOSSARY]],
      ["Rejoice, highly favoured: the Annunciation", [biblica('LUK', 1), bsb('LUK', 1), audio('LUK', 1), FSI_GLOSSARY]],
      ["My soul magnifies the Lord: the Magnificat", [biblica('LUK', 1), bsb('LUK', 1), audio('LUK', 1), FSI_GLOSSARY]],
      ["No room at the inn: the Nativity", [biblica('LUK', 2), bsb('LUK', 2), audio('LUK', 2), FSI_GLOSSARY]],
      ["Glory to God in the highest: the shepherds", [biblica('LUK', 2), bsb('LUK', 2), audio('LUK', 2), FSI_GLOSSARY]],
      ["In the beginning was the Word", [biblica('JHN', 1), bsb('JHN', 1), audio('JHN', 1), FSI_GLOSSARY]],
      ["Every knee shall bow: Philippians 2", [biblica('PHP', 2), bsb('PHP', 2), audio('PHP', 2), FSI_GLOSSARY]],
      ["Who is my neighbour? The Good Samaritan", [biblica('LUK', 10), bsb('LUK', 10), audio('LUK', 10), FSI_GLOSSARY]],
      ["The younger son: the Prodigal, verses 11–24", [biblica('LUK', 15), bsb('LUK', 15), audio('LUK', 15), FSI_GLOSSARY]],
      ["The older brother: the Prodigal, verses 25–32", [biblica('LUK', 15), bsb('LUK', 15), audio('LUK', 15), FSI_GLOSSARY]],
      ["The greatest of these is love: 1 Corinthians 13", [biblica('1CO', 13), bsb('1CO', 13), audio('1CO', 13), FSI_GLOSSARY]],
      ["He is not here: the myrrh-bearers", [biblica('MAT', 28), bsb('MAT', 28), audio('MAT', 28), FSI_GLOSSARY]],
      ["My Lord and my God: Thomas", [biblica('JHN', 20), bsb('JHN', 20), audio('JHN', 20), FSI_GLOSSARY]],
      ["Were not our hearts burning? Emmaus, verses 13–24", [biblica('LUK', 24), bsb('LUK', 24), audio('LUK', 24), FSI_GLOSSARY]],
      ["Known in the breaking of the bread: Emmaus, verses 25–35", [biblica('LUK', 24), bsb('LUK', 24), audio('LUK', 24), FSI_GLOSSARY]],
      ["Stage 11 in conversation", [biblica('PSA', 23), biblica('MAT', 11), bsb('PSA', 23), bsb('MAT', 11), audio('PSA', 23), FSI_GLOSSARY]],
    ],
  },
  {
    name: "Stage 12 · Proverbs and respect",
    lessons: [
      ["Imi, not iwe: who gets the plural", [MASHIRI, fsiText(3), CARTER]],
      ["Clapping, kneeling and who greets first", [ATLAS('greetings', 'Greetings'), ATLAS('communication', 'Communication'), LANGMEDIA('zw_adults_converse_g1e.pdf', 'Asking After a Friend\'s Family'), VASHONA]],
      ["Greeting and thanking by totem", [LANGMEDIA('zw_totems_g3e.pdf', 'Totems and Expressions of Gratitude'), LANGMEDIA('zw_totems_c1e.pdf', 'What Is a Totem?'), MUSIYIWA, fsiText(38)]],
      ["In-laws, aunts and uncles", [MASHIRI, CARTER, VASHONA, ATLAS('family', 'Family')]],
      ["Visiting: gogogo, the meal, and thanks", [ATLAS('etiquette', 'Etiquette'), fsiText(38), CARTER]],
      ["Condolence: nematambudziko", [MBERI, KAGUDA, VASHONA]],
      ["How a proverb is built: tsumo", [MPOFU, PONGWENI, MAKAUDZE, MANDOVA]],
      ["Work: the bush gives to the tired", [PONGWENI, CARTER_III, CHADAMOYO]],
      ["Patience: far is where there is nothing", [AFRIPROV, MPOFU, PONGWENI]],
      ["Kinship: two dogs and one piece of meat", [MANDOVA, PONGWENI, CHADAMOYO]],
      ["Speech: a child who does not cry", [PONGWENI, MAKAUDZE, CHADAMOYO]],
      ["Caution: the ladle that looks clean", [PONGWENI, MPOFU, CHADAMOYO]],
      ["Idioms: madimikira", [MPOFU, CARTER_III, PONGWENI]],
      ["Stage 12 in conversation", [PONGWENI, ATLAS('greetings', 'Greetings')]],
    ],
  },
  {
    name: "Stage 13 · Ad astra",
    lessons: [
      ["What comes after the course", [FSI_COURSE_PAGE, LIVING_DICTIONARY]],
      ["A Shona shelf, and Shona on the air", [BIBLICA_ALL, LIVING_DICTIONARY, VASHONA]],
      ["Keeping Shona, year on year", [LIVING_DICTIONARY, VASHONA]],
    ],
  },
];

const out = [
  '-- Generated by scripts/curriculums/shona.mjs. Read before running.',
  '-- Apply it with `npm run curriculum shona`, which carries ticks,',
  "-- detail typed at the dashboard and every card's review history across the",
  '-- rebuild below. Running this file through wrangler by hand discards them.',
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
  // ON DELETE CASCADE would cover it wherever foreign keys are enforced -- D1
  // enforces them, node:sqlite does not -- so it is written out rather than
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

  stage.lessons.forEach((lesson, l) => {
    const name = nameOf(lesson);
    out.push(
      `insert into lessons (module_id, name, position, on_route, detail)\n` +
        `  values ((select max(id) from modules), ${q(name)}, ${l + 1}, 1, ${q(detailFor(name))});`,
    );

    sourcesOf(lesson).forEach((source, s) => {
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
for (const key of strayDetail) console.error(`! shona-detail.json has no lesson: ${key}`);
for (const key of strayCards) console.error(`! shona-cards.json has no lesson: ${key}`);

console.log(out.join('\n'));

const lessons = stages.reduce((n, s) => n + s.lessons.length, 0);
const sources = stages.reduce(
  (n, s) => n + s.lessons.reduce((k, lesson) => k + sourcesOf(lesson).length, 0),
  0,
);
const cardCount = stages.reduce(
  (n, s) => n + s.lessons.reduce((k, lesson) => k + (cards[nameOf(lesson)]?.length ?? 0), 0),
  0,
);
console.error(
  `modules: ${stages.length}  lessons: ${lessons}  cards: ${cardCount}  lesson sources: ${sources}`,
);
