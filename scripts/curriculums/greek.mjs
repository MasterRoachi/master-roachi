// Builds the Modern Greek curriculum.
//
// Source: scripts/curriculums/greek.md, which is the plan and the argument.
// The material is in greek-detail.json and the cards are in greek-cards.json,
// for the reasons japanese.mjs gives: prose full of tables does not belong
// inside a JS template literal, and cards are data rather than prose.
//
// A REWRITE, NOT A REVISION. The first Greek curriculum (2026-10-09) was 98
// lessons transcribed off the FSI Basic Course and Pimsleur with no material
// in the lessons at all, on migration 0007's rule that a transcribed
// curriculum keeps its substance in its resource. That rule is overturned:
// every lesson here teaches its point in full and then directs practice.
//
// WHAT IT IS FOR, IN HIS WORDS: "liturgy and also the greek people at church".
// The second half is Modern Greek. The first half is mostly NOT — the Divine
// Liturgy is Koine and Byzantine Greek — and by his ruling that is a separate
// curriculum later: classical Greek moving into theological and liturgical
// Greek. So the learned register is deliberately skipped here, and greek.md
// says so where a reader would otherwise think it an omission.
//
// FSI IS DEMOTED, PIMSLEUR IS KEPT. FSI is free and from the 1960s — drachmas,
// the monarchy, katharevousa as a living register — so it stays as drills and
// audio and stops being the spine. Language Transfer plus the Centre for the
// Greek Language's free material is the spine instead. Pimsleur is Level 1 only
// (30 units, ruling of 24 Dec 2026: Level 2 is not used); after it, Language
// Transfer's Complete Greek carries the spoken strand.
//
// FOLLOWING THE SERVICE (24 Dec 2026): a last module of eleven lessons on
// recognising the Divine Liturgy's own words, recognition only, so the ruling
// against teaching liturgical grammar stands. Every Greek line in it is copied
// from the Greek Orthodox Archdiocese of America's published texts (the
// Digital Chant Stand and glt.goarch.org).
//
// SCRIPT FROM LESSON ONE, and handwriting taught. SPELLING IS DRILLED — "drills
// bruh" — which is why orthography is a track rather than a remark.
//
// STANDARD AND CYPRIOT, his answer, so Cyprus gets a stage rather than a
// footnote. VOCABULARY IS OPEN-ENDED: no target number, no core list.
//
// Prints SQL. Nothing is executed here — `npm run curriculum greek`.

import detail from './greek-detail.json' with { type: 'json' };
import cards from './greek-cards.json' with { type: 'json' };

const SOURCE = 'scripts/curriculums/greek.md';
const NAME = 'Greek';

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
    name: 'Stage 1 · The alphabet, the sounds and the hand',
    lessons: [
    ['How this curriculum works'],
    ['What this curriculum is for, and what it is not'],
    ['The alphabet: twenty-four letters', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }, { title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words, free.' }]],
    ['Α α, Β β, Γ γ, Δ δ', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words, free.' }]],
    ['Ε ε, Ζ ζ, Η η, Θ θ', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words, free.' }]],
    ['Ι ι, Κ κ, Λ λ, Μ μ', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words, free.' }]],
    ['Ν ν, Ξ ξ, Ο ο, Π π', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words, free.' }]],
    ['Ρ ρ, Σ σ ς, Τ τ, Υ υ', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words, free.' }]],
    ['Φ φ, Χ χ, Ψ ψ, Ω ω', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words, free.' }]],
    ['The two sigmas, and the shapes that catch you out'],
    ['The five vowel sounds, and the many ways to write them', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['The vowel digraphs: αι ει οι ου υι', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words, free.' }]],
    ['αυ and ευ — where the υ turns into a consonant', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words, free.' }]],
    ['The consonant digraphs: μπ ντ γκ γγ', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words, free.' }]],
    ['τσ and τζ', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words, free.' }]],
    ['γ before ε and ι, and the γι sound', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words, free.' }, { title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons. The grammar by reasoning rather than drilling.' }]],
    ['The stress accent: what it marks, and why it is compulsory', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['Where the stress falls: the last three syllables', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['Reading your first sentences aloud', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons. The grammar by reasoning rather than drilling.' }, { title: 'Pimsleur Modern Greek, Level 1', note: 'Units 1–2 (excuse me, do you understand, how are you). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['Handwriting: the lowercase letters', [{ title: 'Γλώσσα Α΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/1993/Glossa_A-Dimotikou_html-empl/', note: 'The first-year primary reader Greek children learn to read and write from. Free.' }]],
    ['Handwriting: the capitals, and when Greek uses them', [{ title: 'Γλώσσα Α΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/1993/Glossa_A-Dimotikou_html-empl/', note: 'The first-year primary reader Greek children learn to read and write from. Free.' }]],
    ['Typing Greek'],
    ['Double consonants, and what they do not do', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['The sounds Greek has, and the ones it has not', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words, free.' }]],
    ['Punctuation, and the question mark that is not a semicolon', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['Numbers 0 to 20', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words, free.' }]],
    ['Greek letters as numbers'],
    ['Listening from day one', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons. The grammar by reasoning rather than drilling.' }, { title: 'Super Easy Greek (YouTube playlist)', url: 'https://www.youtube.com/playlist?list=PLA5UIoabheFNO4VVJO7qL5lu7kJofgu5s', note: 'Easy Greek’s beginner series: slow, simple Greek with subtitles in Greek and English.' }, { title: 'Kypros.org — Learn Greek Online (Internet Archive copy)', url: 'http://web.archive.org/web/20261024182658/http://kypros.org/LearnGreek/', note: '105 audio lessons of about fifteen minutes, made with the Cyprus Broadcasting Corporation. The live site was not answering on 24 Dec 2026; this is the Internet Archive’s copy of its index. Its terms ask that the audio is not downloaded or redistributed.' }, { title: 'stixoi.info', url: 'https://stixoi.info/', note: 'The lyrics of essentially every Greek song.' }, { title: 'Pimsleur Modern Greek, Level 1', note: 'Units 1–2 (excuse me, do you understand, how are you). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['Reading from day one: signs, labels and menus', [{ title: 'Γλώσσα Α΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/1993/Glossa_A-Dimotikou_html-empl/', note: 'The first-year primary reader Greek children learn to read and write from. Free.' }, { title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['Review: the script and the sounds'],
    ],
  },
  {
    name: 'Stage 2 · First Greek: being, having, and the noun',
    lessons: [
    ['The shape of a Greek sentence', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons. The grammar by reasoning rather than drilling.' }]],
    ['είμαι — I am', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words.' }, { title: 'Pimsleur Modern Greek, Level 1', note: 'Units 3 (I am, you are; American, Greek). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 4, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The three genders', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }, { title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons. The grammar by reasoning rather than drilling.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 3, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The definite article', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, units 1–2, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['ένας, μία, ένα — a and an'],
    ['Nominative and accusative', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }, { title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons. The grammar by reasoning rather than drilling.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 5, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Masculine nouns in -ος', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Inflects any Greek word. Free, capped daily.' }]],
    ['Masculine nouns in -ας and -ης', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Inflects any Greek word. Free, capped daily.' }]],
    ['Feminine nouns in -α and -η', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Inflects any Greek word. Free, capped daily.' }]],
    ['Neuter nouns in -ο, -ι and -μα', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Inflects any Greek word. Free, capped daily.' }]],
    ['The noun system, in one table', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['έχω — I have', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 12–13 (how many, how much). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['Verbs in -ω: the present tense', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons. The grammar by reasoning rather than drilling.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Inflects any Greek word. Free, capped daily.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 4, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Verbs in -άω and -ώ: the second class', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons. The grammar by reasoning rather than drilling.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Inflects any Greek word. Free, capped daily.' }]],
    ['δεν — how Greek says not', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons. The grammar by reasoning rather than drilling.' }]],
    ['Questions, and the question words', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 3 and 6–7 (questions; where and when). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['Adjectives, and agreement', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The personal pronouns, and when Greek uses them', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons. The grammar by reasoning rather than drilling.' }]],
    ['αυτός and εκείνος — this and that'],
    ['υπάρχει — there is'],
    ['μου, σου, του — saying whose', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons. The grammar by reasoning rather than drilling.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 8, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['με, σε, τον — the object pronouns', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons. The grammar by reasoning rather than drilling.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 8, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['μου αρέσει — liking things', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons. The grammar by reasoning rather than drilling.' }, { title: 'Pimsleur Modern Greek, Level 1', note: 'Thirty units of half an hour; answer out loud. A paid course; this curriculum uses Level 1 only, then Language Transfer.' }]],
    ['Prepositions: σε, από, για, με', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons. The grammar by reasoning rather than drilling.' }]],
    ['στον, στη, στο — σε plus the article', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['Where things are', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 4 (where is…, here, over there). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['Politeness: εσύ and εσείς', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 5 and 28 (polite requests; the familiar "you"). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['Numbers 20 to 100, and prices', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words.' }, { title: 'Pimsleur Modern Greek, Level 1', note: 'Units 12–13 (how much do I owe, numbers, how many). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['Telling the time', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 9–11 (what time, at one, this evening). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 25, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Days, months and the church year', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/', note: 'Native recordings of individual words.' }]],
    ['At church: the words you will hear first'],
    ['Ordering a coffee: your first real exchange', [{ title: 'Super Easy Greek (YouTube playlist)', url: 'https://www.youtube.com/playlist?list=PLA5UIoabheFNO4VVJO7qL5lu7kJofgu5s', note: 'Easy Greek’s beginner series: slow, simple Greek with subtitles in Greek and English.' }, { title: 'Pimsleur Modern Greek, Level 1', note: 'Units 5–8 (I want, I would like; restaurant, wine, two beers). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['Shadowing, and how to do it', [{ title: 'Super Easy Greek (YouTube playlist)', url: 'https://www.youtube.com/playlist?list=PLA5UIoabheFNO4VVJO7qL5lu7kJofgu5s', note: 'Easy Greek’s beginner series: slow, simple Greek with subtitles in Greek and English.' }, { title: 'stixoi.info', url: 'https://stixoi.info/', note: 'The lyrics of essentially every Greek song.' }, { title: 'Pimsleur Modern Greek, Level 1', note: 'Thirty units of half an hour; answer out loud. A paid course; this curriculum uses Level 1 only, then Language Transfer.' }]],
    ['Writing, from the first week', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Inflects any Greek word. Free, capped daily.' }]],
    ['Reading: the school readers', [{ title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Α΄–Β΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2160/Anthologio_A-B-Dimotikou_html-empl/', note: 'The school anthology for the first two primary years: short stories and poems. Free.' }]],
    ['Review: stage 2'],
    ],
  },
  {
    name: 'Stage 3 · The cases, in use',
    lessons: [
    ['The genitive: what it is for', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons.' }]],
    ['The genitive of the article', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The genitive: masculine nouns', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 7, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The genitive: feminine nouns', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 7, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The genitive: neuter nouns', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 7, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The genitive plural', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['Possession: the two ways', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons.' }]],
    ['Names in the genitive'],
    ['Dates', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/' }]],
    ['Age, and how long things last', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 20–21 (children, big and small). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['The indirect object', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons.' }]],
    ['The vocative', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 12, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['κύριε, κυρία and how Greeks address each other'],
    ['The full adjective table', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['More adjective patterns', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['Comparatives', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons.' }, { title: 'Pimsleur Modern Greek, Level 1', note: 'Units 18 (more quickly). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 16, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Superlatives', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['The irregular comparatives'],
    ['The pronouns in full', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['που — the relative pronoun', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons.' }]],
    ['ο οποίος, and when it is needed', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['όλος, κάποιος, κανένας, τίποτα', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: '120 free audio lessons.' }]],
    ['Numbers in the other cases, and the ordinals', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 14, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The neuter nouns in -ος, and other survivors', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, units 9 and 21, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Word order, now that the cases do the work', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Dual subtitles, and two free podcasts.' }]],
    ['Quantities, containers and measures', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 14–17 and 22 (some, enough, too much; litres). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['Weather, and the impersonal verbs', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/' }, { title: 'FSI Greek Basic Course', note: 'Volume 2, unit 29, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Describing a person', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 20–21 (boys and girls, big and small). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['Describing a place', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 19 (where do you live). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['The case system, in one place', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['Talking about your family and your parish', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 18 and 22 (my wife, my husband; family members). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['Reading: moving up a level', [{ title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Γ΄–Δ΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2168/Anthologio_G-D-Dimotikou_html-empl/', note: 'The school anthology for primary years three and four. Free.' }]],
    ['Listening: when to move up', [{ title: 'Super Easy Greek (YouTube playlist)', url: 'https://www.youtube.com/playlist?list=PLA5UIoabheFNO4VVJO7qL5lu7kJofgu5s', note: 'Easy Greek’s beginner series: slow, simple Greek with subtitles in Greek and English.' }, { title: 'stixoi.info', url: 'https://stixoi.info/' }]],
    ['Writing with cases', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['Review: stage 3'],
    ],
  },
  {
    name: 'Stage 4 · Verbs and aspect',
    lessons: [
    ['Aspect: the one thing to understand about Greek verbs', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: 'Its treatment of the two stems and of να is the best free explanation there is.' }]],
    ['The two stems', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: 'Its treatment of the two stems and of να is the best free explanation there is.' }, { title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 6, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Forming the perfective stem', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any verb form and gives the whole paradigm.' }]],
    ['Perfective stems to learn as pairs', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any verb form and gives the whole paradigm.' }]],
    ['Why Greek has no infinitive', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: 'Its treatment of the two stems and of να is the best free explanation there is.' }]],
    ['να, and what it does', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: 'Its treatment of the two stems and of να is the best free explanation there is.' }]],
    ['The subjunctive with the imperfective', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: 'Its treatment of the two stems and of να is the best free explanation there is.' }]],
    ['The subjunctive with the perfective', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: 'Its treatment of the two stems and of να is the best free explanation there is.' }]],
    ['The aspect decision, in practice', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: 'Its treatment of the two stems and of να is the best free explanation there is.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, units 13 and 15, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['θέλω να, μπορώ να, πρέπει να', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 14–17 (I can give you, I want to). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['The future with θα', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: 'Its treatment of the two stems and of να is the best free explanation there is.' }, { title: 'Pimsleur Modern Greek, Level 1', note: 'Units 26–27 (going, leaving, together). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 6, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The continuous future', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: 'Its treatment of the two stems and of να is the best free explanation there is.' }]],
    ['The imperative: telling someone to do something', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, units 12, 17 and 22, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Negative commands, and ας', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, units 17 and 22, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The past: Greek\'s two past tenses', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: 'Its treatment of the two stems and of να is the best free explanation there is.' }]],
    ['The aorist: how it is formed', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any verb form and gives the whole paradigm.' }, { title: 'Pimsleur Modern Greek, Level 1', note: 'Units 29–30 (did you buy, I ate, I went). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, units 10–11, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The augment, and where the stress goes', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['The aorist of the irregular verbs', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any verb form and gives the whole paradigm.' }]],
    ['The imperfect', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['Aorist or imperfect', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: 'Its treatment of the two stems and of να is the best free explanation there is.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, units 10–11, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['ήμουν and είχα', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 29–30 (the past). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['The mediopassive: what it is', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The mediopassive present', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any verb form and gives the whole paradigm.' }]],
    ['The past of the mediopassive verbs', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any verb form and gives the whole paradigm.' }]],
    ['έρχομαι, πάω, λέω, τρώω', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any verb form and gives the whole paradigm.' }]],
    ['Compound verbs and the prefixes', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, units 23–24, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Verbs of motion', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 23–24 and 26–27 (the road to Athens; leaving, seeing friends). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['Time words for the past'],
    ['How often: the frequency words'],
    ['Asking about the past', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews with Greek and English subtitles, and the Super Easy Greek series for beginners. Free.' }, { title: 'Pimsleur Modern Greek, Level 1', note: 'Units 29–30 (did you buy, I ate, I went, yesterday). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['Telling a story in the past', [{ title: 'Helinika', url: 'https://www.youtube.com/@Helinika', note: 'Comprehensible-input stories, free.' }]],
    ['At church: talking about the service afterwards'],
    ['How to store a verb', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any verb form and gives the whole paradigm.' }]],
    ['The aspect drill', [{ title: 'FSI Greek Basic Course', note: 'Volume 1, units 10–11, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The hundred verbs', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any verb form and gives the whole paradigm.' }]],
    ['Reading: the narrative past', [{ title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Γ΄–Δ΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2168/Anthologio_G-D-Dimotikou_html-empl/', note: 'The school anthology for primary years three and four. Free.' }, { title: 'Greek Wikisource', url: 'https://el.wikisource.org/', note: 'Aesop, folk tales and out-of-copyright texts, free.' }]],
    ['Listening: following a story', [{ title: 'Helinika', url: 'https://www.youtube.com/@Helinika', note: 'Comprehensible-input stories, free.' }, { title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews with Greek and English subtitles, and the Super Easy Greek series for beginners. Free.' }]],
    ['Writing: a paragraph in the past', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any verb form and gives the whole paradigm.' }]],
    ['Where you should be: Pimsleur, Language Transfer, and the deck', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek', note: 'Its treatment of the two stems and of να is the best free explanation there is.' }, { title: 'Pimsleur Modern Greek, Level 1', note: 'Thirty units of half an hour; answer out loud. A paid course; this curriculum uses Level 1 only, then Language Transfer.' }, { title: 'FSI Greek Basic Course', note: 'A 1960s course in three volumes (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine.' }]],
    ['Review: stage 4'],
    ],
  },
  {
    name: 'Stage 5 · Everyday Greek',
    lessons: [
    ['What stage 5 is: use, not study'],
    ['The house and the rooms'],
    ['Things in the house', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/' }]],
    ['The day: morning to night'],
    ['Food: the basics', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/' }]],
    ['At the bakery and the butcher'],
    ['At the supermarket'],
    ['Fruit and vegetables', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/' }]],
    ['At the taverna: the menu', [{ title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, with audio. Free.' }]],
    ['Ordering a meal, in full', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 6–8 (restaurant, wine, lunch). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }, { title: 'FSI Greek Basic Course', note: 'A 1960s course in three volumes (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine.' }]],
    ['Greek food: what the dishes actually are', [{ title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, with audio. Free.' }, { title: 'Helinika', url: 'https://www.youtube.com/@Helinika', note: 'Comprehensible-input stories, and short culture pieces.' }]],
    ['The kafeneio, properly', [{ title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, with audio. Free.' }, { title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews on exactly these subjects.' }, { title: 'FSI Greek Basic Course', note: 'Volume 2, unit 31, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Clothes', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/' }]],
    ['Shopping for clothes', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 25 (shops, buying for someone). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }, { title: 'FSI Greek Basic Course', note: 'Volume 2, unit 26, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The body', [{ title: 'Forvo — Greek', url: 'https://forvo.com/languages/el/' }]],
    ['At the doctor', [{ title: 'FSI Greek Basic Course', note: 'Volume 1, unit 25 (its opening dialogue), student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['At the pharmacy'],
    ['Money and the bank', [{ title: 'FSI Greek Basic Course', note: 'A 1960s course in three volumes (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine.' }]],
    ['The post office and deliveries'],
    ['The telephone', [{ title: 'FSI Greek Basic Course', note: 'Volume 2, units 27–28, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Making an appointment', [{ title: 'FSI Greek Basic Course', note: 'Volume 1, unit 25, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Travel: buses, trains and boats', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 28 (how long are you staying). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }, { title: 'FSI Greek Basic Course', note: 'Volume 2, units 34–35 (text only: these two units have no audio), student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['At the airport', [{ title: 'FSI Greek Basic Course', note: 'Volume 2, units 34–35 (text only: these two units have no audio), student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Booking a room', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 8 (the hotel). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }, { title: 'FSI Greek Basic Course', note: 'Volume 2, units 27–28, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Directions, in full', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 23–24 (left, right, straight on). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }, { title: 'FSI Greek Basic Course', note: 'Volume 2, units 32–33, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The city and its services', [{ title: 'Pimsleur Modern Greek, Level 1', note: 'Units 25 (the shops are closed). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['Work and jobs', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews on exactly these subjects.' }]],
    ['School and studies', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['The family, in full', [{ title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, with audio. Free.' }]],
    ['Feelings and opinions', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek' }]],
    ['Agreeing and disagreeing', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews on exactly these subjects.' }]],
    ['Small talk, Greek style', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews on exactly these subjects.' }, { title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, with audio. Free.' }]],
    ['Invitations: accepting and refusing', [{ title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, with audio. Free.' }, { title: 'FSI Greek Basic Course', note: 'Volume 2, unit 30, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['At someone\'s house', [{ title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, with audio. Free.' }, { title: 'Pimsleur Modern Greek, Level 1', note: 'Units 19 (come in). Half an hour each; answer out loud. A paid course; this curriculum uses Level 1 only (30 units). Dated (drachmas), which does not matter for the mouth.' }]],
    ['The parish hall'],
    ['Name days, feasts and what to say', [{ title: 'Omilo — Greek wishes for celebrations', url: 'https://omilo.com/wish-greek-celebrations-events/', note: 'The wishes for name days, feasts and other occasions, explained in English.' }]],
    ['Reading: menus, notices and messages', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['Listening: the shop, the hall and the phone', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews on exactly these subjects.' }, { title: 'Helinika', url: 'https://www.youtube.com/@Helinika', note: 'Comprehensible-input stories, and short culture pieces.' }]],
    ['Speaking: your first real conversations'],
    ['Review: stage 5'],
    ],
  },
  {
    name: 'Stage 6 · The perfect, the passive and the conditional',
    lessons: [
    ['What stage 6 adds'],
    ['The perfect: έχω γράψει', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, units 18–20, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['What the perfect is for', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek' }]],
    ['The pluperfect and the future perfect', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, units 18–20, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The conditional: θα έγραφα', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek' }]],
    ['Real conditions: αν', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 16, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Unreal conditions', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, unit 16, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The passive: how it is formed', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, units 18–20, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Using the passive', [{ title: 'ΕΡΤ news', url: 'https://www.ert.gr/', note: 'The state broadcaster writes and reads plainly. Free.' }]],
    ['The participles: γράφοντας and γραμμένος', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'FSI Greek Basic Course', note: 'Volume 1, units 23–24, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Reported speech', [{ title: 'FSI Greek Basic Course', note: 'A 1960s course in three volumes (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine.' }]],
    ['The modal system in full'],
    ['Wishes, regrets and μακάρι'],
    ['Deponent verbs in full', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm' }]],
    ['The imperative in full', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['Impersonal verbs and constructions', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['Indirect questions and embedded clauses', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['The verb, consolidated', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm' }]],
    ['Written Greek: what it uses that speech does not', [{ title: 'ΕΡΤ news', url: 'https://www.ert.gr/', note: 'The state broadcaster writes and reads plainly. Free.' }, { title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['Nominalisation: verbs as nouns', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The verbs that carry everything: κάνω, βάζω, παίρνω, πάω'],
    ['Knowing, thinking and understanding', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek' }]],
    ['Politeness, in full'],
    ['What English speakers get wrong'],
    ['The deck at this level'],
    ['The verbs of church life', [{ title: 'Romfea — church news', url: 'https://www.romfea.gr/', note: 'Church news in modern Greek, about subjects he already knows.' }]],
    ['At church: death, memory and the words around them', [{ title: 'Romfea — church news', url: 'https://www.romfea.gr/', note: 'Church news in modern Greek, about subjects he already knows.' }]],
    ['Reading: the news paragraph', [{ title: 'ΕΡΤ news', url: 'https://www.ert.gr/', note: 'The state broadcaster writes and reads plainly. Free.' }, { title: 'Romfea — church news', url: 'https://www.romfea.gr/', note: 'Church news in modern Greek, about subjects he already knows.' }, { title: 'FSI Greek Basic Course', note: 'Volume 3, units 71–73, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Reading: a story, and your first book', [{ title: 'Greek Wikisource', url: 'https://el.wikisource.org/', note: 'Aesop, folk tales and out-of-copyright texts.' }, { title: 'openbook.gr', url: 'https://www.openbook.gr/', note: 'Free legal Greek ebooks.' }, { title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Ε΄–ΣΤ΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2003/Anthologio_E-ST-Dimotikou_html-empl/', note: 'The school anthology for the last two primary years, with real Greek authors. Free.' }]],
    ['Listening: the news and the sermon', [{ title: 'ΕΡΤ news', url: 'https://www.ert.gr/', note: 'The state broadcaster writes and reads plainly. Free.' }, { title: 'Romfea — church news', url: 'https://www.romfea.gr/', note: 'Church news in modern Greek, about subjects he already knows.' }]],
    ['Listening at natural speed', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews with Greek and English subtitles, and the Super Easy Greek series for beginners. Free.' }, { title: 'stixoi.info', url: 'https://stixoi.info/' }]],
    ['Writing: letters and emails', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['Speaking: narrating and explaining'],
    ['Where you should be at the end of stage 6', [{ title: 'Language Transfer — Complete Greek', url: 'https://www.languagetransfer.org/greek' }]],
    ['Review: stage 6'],
    ],
  },
  {
    name: 'Stage 7 · Connected speech and the natural register',
    lessons: [
    ['What stage 7 is: from correct to natural', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews — the register this whole stage is about.' }]],
    ['The particles: λοιπόν, δηλαδή, βασικά', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews — the register this whole stage is about.' }]],
    ['ρε, βρε, μωρέ', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews — the register this whole stage is about.' }]],
    ['Emphasis: order, repetition and the doubled pronoun', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['Fillers, hesitation and buying time', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews — the register this whole stage is about.' }]],
    ['Interrupting, and holding the floor', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews — the register this whole stage is about.' }]],
    ['Backchannelling: showing you are listening', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews — the register this whole stage is about.' }]],
    ['Diminutives and augmentatives', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['Idioms: the body', [{ title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, idiom and festivals, with audio.' }]],
    ['Idioms: food, drink and the table', [{ title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, idiom and festivals, with audio.' }]],
    ['Idioms: God, saints and the devil', [{ title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, idiom and festivals, with audio.' }, { title: 'Romfea — church news', url: 'https://www.romfea.gr/' }]],
    ['Idioms: animals, weather and the rest', [{ title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, idiom and festivals, with audio.' }]],
    ['Proverbs', [{ title: 'Omilo — 10 important Greek proverbs', url: 'https://omilo.com/10-important-greek-proverbs/', note: 'Ten common proverbs, explained in English.' }, { title: 'Helinika', url: 'https://www.youtube.com/@Helinika', note: 'Also does idiom, history and culture explainers.' }]],
    ['Gestures', [{ title: 'Helinika', url: 'https://www.youtube.com/@Helinika', note: 'Also does idiom, history and culture explainers.' }]],
    ['The colloquial grammar', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews — the register this whole stage is about.' }, { title: 'stixoi.info', url: 'https://stixoi.info/', note: 'Every Greek lyric, searchable.' }]],
    ['Register: five ways to say one thing', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['Loanwords: Turkish, Italian, English', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['Slang, the internet and youth language', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews — the register this whole stage is about.' }]],
    ['What you need to recognise and not say'],
    ['Regional accents and what varies', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews — the register this whole stage is about.' }, { title: 'Helinika', url: 'https://www.youtube.com/@Helinika', note: 'Also does idiom, history and culture explainers.' }]],
    ['The learned fossils in daily speech', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }, { title: 'FSI Greek Basic Course', note: 'Volume 3, units 62–65, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Loanwords in the other direction', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['Telling a joke, and being teased', [{ title: 'Αρκάς', url: 'https://arkas.gr/', note: 'The great Greek cartoonist. A few colloquial lines per strip, and every Greek knows them.' }]],
    ['Complaining, sympathising and arguing', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews — the register this whole stage is about.' }]],
    ['Toasts, speeches and set pieces', [{ title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, idiom and festivals, with audio.' }]],
    ['Emphasis and intonation', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews — the register this whole stage is about.' }, { title: 'stixoi.info', url: 'https://stixoi.info/', note: 'Every Greek lyric, searchable.' }]],
    ['Keeping up at speed', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews — the register this whole stage is about.' }]],
    ['Greek music, and why it matters', [{ title: 'stixoi.info', url: 'https://stixoi.info/', note: 'Every Greek lyric, searchable.' }, { title: 'FSI Greek Basic Course', note: 'Volume 3, units 53 and 56, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['The history everyone refers to', [{ title: 'Greek Wikipedia', url: 'https://el.wikipedia.org/', note: 'For the history, the regions and the names — in Greek.' }, { title: 'Helinika', url: 'https://www.youtube.com/@Helinika', note: 'Also does idiom, history and culture explainers.' }, { title: 'FSI Greek Basic Course', note: 'Volume 3, units 59–60, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Politics and football, carefully', [{ title: 'ΕΡΤ', url: 'https://www.ert.gr/' }]],
    ['Where people are from: the village and the island', [{ title: 'Greek Wikipedia', url: 'https://el.wikipedia.org/', note: 'For the history, the regions and the names — in Greek.' }]],
    ['Names: what they mean and how they work', [{ title: 'Greek Wikipedia', url: 'https://el.wikipedia.org/', note: 'For the history, the regions and the names — in Greek.' }]],
    ['Hospitality: the whole system', [{ title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, idiom and festivals, with audio.' }]],
    ['Time, lateness and the Greek clock', [{ title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, idiom and festivals, with audio.' }]],
    ['Money, generosity and who pays'],
    ['Reading: dialogue and the way people talk', [{ title: 'Αρκάς', url: 'https://arkas.gr/', note: 'The great Greek cartoonist. A few colloquial lines per strip, and every Greek knows them.' }]],
    ['Listening: the parish hall at full speed'],
    ['Speaking: sounding Greek', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews — the register this whole stage is about.' }]],
    ['Where you should be at the end of stage 7'],
    ['Review: stage 7'],
    ],
  },
  {
    name: 'Stage 8 · Real Greek: listening and reading',
    lessons: [
    ['What stage 8 is: input at volume'],
    ['How comprehension builds'],
    ['Choosing material at the right level', [{ title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Ε΄–ΣΤ΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2003/Anthologio_E-ST-Dimotikou_html-empl/', note: 'The school anthology for the last two primary years, with real Greek authors. Free.' }, { title: 'Certificate of Attainment in Greek — sample papers (Centre for the Greek Language)', url: 'https://www.greek-language.gr/certification/node/12.html', note: 'Free sample exam papers for every level, A1 to C2, each with its listening audio. Used here as graded practice, not to sit an exam.' }]],
    ['Intensive and extensive'],
    ['The news, daily', [{ title: 'ERT — the state broadcaster', url: 'https://www.ert.gr/', note: 'News in plain standard Greek, plus radio and the ERTFLIX archive.' }, { title: 'Romfea — church news', url: 'https://www.romfea.gr/', note: 'Church news in moderate modern Greek, about the events your parish talks about.' }]],
    ['Podcasts and radio', [{ title: 'Easy Greek podcast', url: 'https://www.easygreek.fm/episodes', note: 'Two Greeks talking about everyday life, with transcripts. There is also a beginners’ podcast at beginners.easygreek.fm.' }, { title: 'ERT — the state broadcaster', url: 'https://www.ert.gr/', note: 'News in plain standard Greek, plus radio and the ERTFLIX archive.' }]],
    ['Television, film and subtitles', [{ title: 'ERT — the state broadcaster', url: 'https://www.ert.gr/', note: 'News in plain standard Greek, plus radio and the ERTFLIX archive.' }]],
    ['Greek on the internet', [{ title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Street interviews with dual subtitles, and two podcasts with transcripts.' }]],
    ['Reading your first novel', [{ title: 'Hellenic Bible Society (Ελληνική Βιβλική Εταιρία)', url: 'https://greek.bible/', note: 'The Bible Society’s own site; its "Διαβάστε τη Βίβλο" link opens the Bible free online, and its app is free.' }, { title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Ε΄–ΣΤ΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2003/Anthologio_E-ST-Dimotikou_html-empl/', note: 'The school anthology for the last two primary years, with real Greek authors. Free.' }]],
    ['Modern Greek literature: where to start', [{ title: 'Ανεμόσκαλα — modern Greek poetry concordance (Portal for the Greek Language)', url: 'https://www.greek-language.gr/digitalResources/literature/tools/concordance/index.html', note: 'The poems of Cavafy, Seferis, Elytis, Ritsos and others as searchable text. Free.' }]],
    ['The Church\'s modern Greek', [{ title: 'Romfea — church news', url: 'https://www.romfea.gr/', note: 'Church news in moderate modern Greek, about the events your parish talks about.' }, { title: 'Hellenic Bible Society (Ελληνική Βιβλική Εταιρία)', url: 'https://greek.bible/', note: 'The Bible Society’s own site; its "Διαβάστε τη Βίβλο" link opens the Bible free online, and its app is free.' }]],
    ['The lives of the saints, in modern Greek', [{ title: 'saint.gr — the daily saint', url: 'https://www.saint.gr/', note: 'Today’s saint, every day, in short modern Greek. Four minutes.' }]],
    ['Non-fiction: history, politics, essays', [{ title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Ε΄–ΣΤ΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2003/Anthologio_E-ST-Dimotikou_html-empl/', note: 'The school anthology for the last two primary years, with real Greek authors. Free.' }]],
    ['Children\'s and young-adult Greek', [{ title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Ε΄–ΣΤ΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2003/Anthologio_E-ST-Dimotikou_html-empl/', note: 'The school anthology for the last two primary years, with real Greek authors. Free.' }]],
    ['Song as text', [{ title: 'stixoi.info', url: 'https://stixoi.info/', note: 'The lyrics of essentially every Greek song, usually with a translation.' }]],
    ['Audiobooks, and reading with your ears', [{ title: 'Ανεμόσκαλα — modern Greek poetry concordance (Portal for the Greek Language)', url: 'https://www.greek-language.gr/digitalResources/literature/tools/concordance/index.html', note: 'The poems of Cavafy, Seferis, Elytis, Ritsos and others as searchable text. Free.' }, { title: 'Hellenic Bible Society (Ελληνική Βιβλική Εταιρία)', url: 'https://greek.bible/', note: 'The Bible Society’s own site; its "Διαβάστε τη Βίβλο" link opens the Bible free online, and its app is free.' }, { title: 'Easy Greek podcast', url: 'https://www.easygreek.fm/episodes', note: 'Two Greeks talking about everyday life, with transcripts. There is also a beginners’ podcast at beginners.easygreek.fm.' }]],
    ['Reading aloud at length', [{ title: 'Ανεμόσκαλα — modern Greek poetry concordance (Portal for the Greek Language)', url: 'https://www.greek-language.gr/digitalResources/literature/tools/concordance/index.html', note: 'The poems of Cavafy, Seferis, Elytis, Ritsos and others as searchable text. Free.' }]],
    ['Vocabulary mining: what to card, what to let go', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['The reading journal'],
    ['From input to speech'],
    ['Imitation as writing practice', [{ title: 'ERT — the state broadcaster', url: 'https://www.ert.gr/', note: 'News in plain standard Greek, plus radio and the ERTFLIX archive.' }, { title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Ε΄–ΣΤ΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2003/Anthologio_E-ST-Dimotikou_html-empl/', note: 'The school anthology for the last two primary years, with real Greek authors. Free.' }]],
    ['Plateaus, and what they are'],
    ['Making a Greek environment', [{ title: 'saint.gr — the daily saint', url: 'https://www.saint.gr/', note: 'Today’s saint, every day, in short modern Greek. Four minutes.' }]],
    ['Dictionaries and tools, used properly', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Inflects any Greek word and names its forms. Free, capped daily.' }]],
    ['Keeping the spoken side alive', [{ title: 'Omilo — free articles and podcasts', url: 'https://omilo.com/for-free/', note: 'Short pieces on Greek customs, idiom and festivals, with audio.' }]],
    ['Measuring progress honestly'],
    ['A diagnostic: the Ellinomatheia paper', [{ title: 'Certificate of Attainment in Greek — sample papers (Centre for the Greek Language)', url: 'https://www.greek-language.gr/certification/node/12.html', note: 'Free sample exam papers for every level, A1 to C2, each with its listening audio. Used here as graded practice, not to sit an exam.' }]],
    ['A week of stage 8, written out', [{ title: 'saint.gr — the daily saint', url: 'https://www.saint.gr/', note: 'Today’s saint, every day, in short modern Greek. Four minutes.' }]],
    ['The long game'],
    ['Review: stage 8', [{ title: 'Certificate of Attainment in Greek — sample papers (Centre for the Greek Language)', url: 'https://www.greek-language.gr/certification/node/12.html', note: 'Free sample exam papers for every level, A1 to C2, each with its listening audio. Used here as graded practice, not to sit an exam.' }]],
    ],
  },
  {
    name: 'Stage 9 · Writing, argument and register',
    lessons: [
    ['What stage 9 is: producing Greek', [{ title: 'Certificate of Attainment in Greek — sample papers (Centre for the Greek Language)', url: 'https://www.greek-language.gr/certification/node/12.html', note: 'Free sample exam papers for every level, A1 to C2, each with its listening audio. Used here as graded practice, not to sit an exam.' }]],
    ['Handwriting at speed'],
    ['Spelling under pressure', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['Punctuation in full', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['The sentence: from short to long', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }, { title: 'Ανεμόσκαλα — modern Greek poetry concordance (Portal for the Greek Language)', url: 'https://www.greek-language.gr/digitalResources/literature/tools/concordance/index.html', note: 'The poems of Cavafy, Seferis, Elytis, Ritsos and others as searchable text. Free.' }]],
    ['The connective inventory', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['Paragraphs, and how a Greek text is organised', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }, { title: 'Certificate of Attainment in Greek — sample papers (Centre for the Greek Language)', url: 'https://www.greek-language.gr/certification/node/12.html', note: 'Free sample exam papers for every level, A1 to C2, each with its listening audio. Used here as graded practice, not to sit an exam.' }]],
    ['Register: the four levels', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['The passive and the impersonal in writing', [{ title: 'ERT — the state broadcaster', url: 'https://www.ert.gr/', note: 'News Greek: the passive, the nominalisation and the headline register.' }]],
    ['Nominalisation', [{ title: 'ERT — the state broadcaster', url: 'https://www.ert.gr/', note: 'News Greek: the passive, the nominalisation and the headline register.' }, { title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['The participles in writing', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The learned forms you cannot avoid', [{ title: 'Romfea — church news', url: 'https://www.romfea.gr/', note: 'Church Greek in its written register, including encyclicals and notices.' }, { title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['Messages, and the internet\'s Greek'],
    ['An email', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Inflects any Greek word — the vocative and the genitive included.' }]],
    ['A formal letter'],
    ['Forms, applications and officialdom'],
    ['A notice, a programme, an announcement', [{ title: 'Romfea — church news', url: 'https://www.romfea.gr/', note: 'Church Greek in its written register, including encyclicals and notices.' }]],
    ['The CV and the covering letter'],
    ['Describing', [{ title: 'Ανεμόσκαλα — modern Greek poetry concordance (Portal for the Greek Language)', url: 'https://www.greek-language.gr/digitalResources/literature/tools/concordance/index.html', note: 'The poems of Cavafy, Seferis, Elytis, Ritsos and others as searchable text. Free.' }]],
    ['Narrating', [{ title: 'Ανεμόσκαλα — modern Greek poetry concordance (Portal for the Greek Language)', url: 'https://www.greek-language.gr/digitalResources/literature/tools/concordance/index.html', note: 'The poems of Cavafy, Seferis, Elytis, Ritsos and others as searchable text. Free.' }]],
    ['Explaining', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['Arguing: building a position', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }, { title: 'Certificate of Attainment in Greek — sample papers (Centre for the Greek Language)', url: 'https://www.greek-language.gr/certification/node/12.html', note: 'Free sample exam papers for every level, A1 to C2, each with its listening audio. Used here as graded practice, not to sit an exam.' }]],
    ['Arguing: conceding and refuting', [{ title: 'Certificate of Attainment in Greek — sample papers (Centre for the Greek Language)', url: 'https://www.greek-language.gr/certification/node/12.html', note: 'Free sample exam papers for every level, A1 to C2, each with its listening audio. Used here as graded practice, not to sit an exam.' }]],
    ['Summarising', [{ title: 'Certificate of Attainment in Greek — sample papers (Centre for the Greek Language)', url: 'https://www.greek-language.gr/certification/node/12.html', note: 'Free sample exam papers for every level, A1 to C2, each with its listening audio. Used here as graded practice, not to sit an exam.' }]],
    ['A review, and an opinion piece'],
    ['Writing to the Church', [{ title: 'Romfea — church news', url: 'https://www.romfea.gr/', note: 'Church Greek in its written register, including encyclicals and notices.' }]],
    ['Editing your own Greek', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['Getting corrected'],
    ['Where you should be at the end of stage 9', [{ title: 'Certificate of Attainment in Greek — sample papers (Centre for the Greek Language)', url: 'https://www.greek-language.gr/certification/node/12.html', note: 'Free sample exam papers for every level, A1 to C2, each with its listening audio. Used here as graded practice, not to sit an exam.' }]],
    ['Review: stage 9'],
    ],
  },
  {
    name: 'Stage 10 · Cypriot Greek',
    lessons: [
    ['What stage 10 is, and why Cyprus', [{ title: 'Kypros.org — Learn Greek Online (Internet Archive copy)', url: 'http://web.archive.org/web/20261024182658/http://kypros.org/LearnGreek/', note: '105 audio lessons of about fifteen minutes, made with the Cyprus Broadcasting Corporation. The live site was not answering on 24 Dec 2026; this is the Internet Archive’s copy of its index. Its terms ask that the audio is not downloaded or redistributed.' }]],
    ['The sounds of Cypriot', [{ title: 'Kypros.org — Learn Greek Online (Internet Archive copy)', url: 'http://web.archive.org/web/20261024182658/http://kypros.org/LearnGreek/', note: '105 audio lessons of about fifteen minutes, made with the Cyprus Broadcasting Corporation. The live site was not answering on 24 Dec 2026; this is the Internet Archive’s copy of its index. Its terms ask that the audio is not downloaded or redistributed.' }, { title: 'ΡΙΚ — Cyprus Broadcasting Corporation', url: 'https://www.rik.cy/', note: 'News in standard Greek, drama and comedy in dialect, and a large free archive.' }]],
    ['Writing Cypriot: there is no standard spelling', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['The grammar: pronouns and negation', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The vocabulary that is genuinely different', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['The four foreign layers'],
    ['Food and the table in Cyprus'],
    ['Greetings and the Cypriot manner', [{ title: 'Kypros.org — Learn Greek Online (Internet Archive copy)', url: 'http://web.archive.org/web/20261024182658/http://kypros.org/LearnGreek/', note: '105 audio lessons of about fifteen minutes, made with the Cyprus Broadcasting Corporation. The live site was not answering on 24 Dec 2026; this is the Internet Archive’s copy of its index. Its terms ask that the audio is not downloaded or redistributed.' }]],
    ['The Church of Cyprus', [{ title: 'saint.gr — the daily saint', url: 'https://www.saint.gr/', note: 'The daily saint, Cypriot ones included.' }]],
    ['Cypriot history, in brief'],
    ['1974, and what not to say'],
    ['The diaspora: Cypriot Greek in Britain'],
    ['Cypriot music', [{ title: 'stixoi.info', url: 'https://stixoi.info/', note: 'Lyrics, including the Cypriot repertoire, often with the dialect words glossed in the comments.' }]],
    ['Dialect poetry: Michaelides and Lipertis', [{ title: 'Ανεμόσκαλα — modern Greek poetry concordance (Portal for the Greek Language)', url: 'https://www.greek-language.gr/digitalResources/literature/tools/concordance/index.html', note: 'The poems of Cavafy, Seferis, Elytis, Ritsos and others as searchable text. Free.' }]],
    ['Cypriot humour, and the sitcoms', [{ title: 'ΡΙΚ — Cyprus Broadcasting Corporation', url: 'https://www.rik.cy/', note: 'News in standard Greek, drama and comedy in dialect, and a large free archive.' }]],
    ['Where to find Cypriot', [{ title: 'ΡΙΚ — Cyprus Broadcasting Corporation', url: 'https://www.rik.cy/', note: 'News in standard Greek, drama and comedy in dialect, and a large free archive.' }, { title: 'Kypros.org — Learn Greek Online (Internet Archive copy)', url: 'http://web.archive.org/web/20261024182658/http://kypros.org/LearnGreek/', note: '105 audio lessons of about fifteen minutes, made with the Cyprus Broadcasting Corporation. The live site was not answering on 24 Dec 2026; this is the Internet Archive’s copy of its index. Its terms ask that the audio is not downloaded or redistributed.' }]],
    ['The island itself: places and names'],
    ['Speaking with Cypriots'],
    ['Where you should be at the end of stage 10'],
    ['Review: stage 10'],
    ],
  },
  {
    name: 'Stage 11 · Literature, and ad astra',
    lessons: [
    ['What stage 11 is: no more course', [{ title: 'Ανεμόσκαλα — modern Greek poetry concordance (Portal for the Greek Language)', url: 'https://www.greek-language.gr/digitalResources/literature/tools/concordance/index.html', note: 'The poems of Cavafy, Seferis, Elytis, Ritsos and others as searchable text. Free.' }]],
    ['How to read a Greek poem', [{ title: 'Ανεμόσκαλα — modern Greek poetry concordance (Portal for the Greek Language)', url: 'https://www.greek-language.gr/digitalResources/literature/tools/concordance/index.html', note: 'The poems of Cavafy, Seferis, Elytis, Ritsos and others as searchable text. Free.' }]],
    ['Cavafy', [{ title: 'The Cavafy Archive', url: 'https://www.onassis.org/initiatives/cavafy-archive', note: 'The complete poems with manuscripts, variants and translations. Free.' }, { title: 'Η πόλις — Greek Wikisource', url: 'https://el.wikisource.org/wiki/%CE%97_%CF%80%CF%8C%CE%BB%CE%B9%CF%82', note: 'The poem in full, sixteen lines.' }]],
    ['Seferis', [{ title: 'Seferis — Nobel lecture, 1963', url: 'https://www.nobelprize.org/prizes/literature/1963/seferis/lecture/', note: 'His Nobel lecture, given in Greek.' }, { title: 'Seferis concordance (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/literature/tools/concordance/seferis/index.html', note: 'His poems as searchable text.' }]],
    ['Elytis', [{ title: 'Elytis — Nobel lecture, 1979', url: 'https://www.nobelprize.org/prizes/literature/1979/elytis/lecture/', note: 'His Nobel lecture.' }, { title: 'ERT Archive — Οδυσσέας Ελύτης', url: 'https://archive.ert.gr/154730-2/', note: 'A television programme about Elytis from the Greek state broadcaster’s free archive.' }, { title: 'stixoi.info', url: 'https://stixoi.info/', note: 'The poems that became songs, with the texts.' }]],
    ['Ritsos, and the poems that became songs', [{ title: 'stixoi.info', url: 'https://stixoi.info/', note: 'The poems that became songs, with the texts.' }, { title: 'ERT Archive — Γιάννης Ρίτσος, αφιέρωμα', url: 'https://archive.ert.gr/giannis-ritsos-afieroma/', note: 'A television tribute to Ritsos from the Greek state broadcaster’s free archive.' }, { title: 'Ανεμόσκαλα — modern Greek poetry concordance (Portal for the Greek Language)', url: 'https://www.greek-language.gr/digitalResources/literature/tools/concordance/index.html', note: 'The poems of Cavafy, Seferis, Elytis, Ritsos and others as searchable text. Free.' }]],
    ['Solomos, Palamas and the nineteenth century', [{ title: 'Greek Wikisource', url: 'https://el.wikisource.org/', note: 'The out-of-copyright canon in full: Solomos, Palamas, Papadiamantis, the folk songs.' }, { title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Ε΄–ΣΤ΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2003/Anthologio_E-ST-Dimotikou_html-empl/', note: 'The school anthology for the last two primary years, with real Greek authors. Free.' }]],
    ['The folk song, and Crete', [{ title: 'Greek Wikisource', url: 'https://el.wikisource.org/', note: 'The out-of-copyright canon in full: Solomos, Palamas, Papadiamantis, the folk songs.' }, { title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Ε΄–ΣΤ΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2003/Anthologio_E-ST-Dimotikou_html-empl/', note: 'The school anthology for the last two primary years, with real Greek authors. Free.' }, { title: 'stixoi.info', url: 'https://stixoi.info/', note: 'The poems that became songs, with the texts.' }, { title: 'FSI Greek Basic Course', note: 'Volume 3, units 53 and 56, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Papadiamantis', [{ title: 'Όνειρο στο κύμα — Greek Wikisource', url: 'https://el.wikisource.org/wiki/%CE%8C%CE%BD%CE%B5%CE%B9%CF%81%CE%BF_%CF%83%CF%84%CE%BF_%CE%BA%CF%8D%CE%BC%CE%B1', note: 'The full story, free. (The first two paragraphs are in the old spelling, the rest in modern spelling.)' }, { title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Ε΄–ΣΤ΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2003/Anthologio_E-ST-Dimotikou_html-empl/', note: 'The school anthology for the last two primary years, with real Greek authors. Free.' }]],
    ['Kazantzakis'],
    ['The Generation of the Thirties, and Asia Minor', [{ title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Ε΄–ΣΤ΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2003/Anthologio_E-ST-Dimotikou_html-empl/', note: 'The school anthology for the last two primary years, with real Greek authors. Free.' }]],
    ['The civil war, and the post-war novel', [{ title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Ε΄–ΣΤ΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2003/Anthologio_E-ST-Dimotikou_html-empl/', note: 'The school anthology for the last two primary years, with real Greek authors. Free.' }]],
    ['Contemporary Greek writing', [{ title: 'Χάρτης', url: 'https://www.hartismag.gr/', note: 'A free online literary monthly: current Greek poetry, prose and essays.' }]],
    ['Kontoglou and the Orthodox writers', [{ title: 'Pemptousia', url: 'https://www.pemptousia.gr/', note: 'Essays on theology, the Fathers and Greek culture, in modern Greek.' }]],
    ['Modern Greek theology', [{ title: 'Pemptousia', url: 'https://www.pemptousia.gr/', note: 'Essays on theology, the Fathers and Greek culture, in modern Greek.' }]],
    ['The essayists, and the lost centre', [{ title: 'Triantafyllidis dictionary (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/lexica/triantafyllides/index.html', note: 'The standard modern Greek dictionary, free, with an inflection table for every word. Type a word in the search box; accents are optional.' }]],
    ['How Greeks talk about their literature', [{ title: 'Ανθολόγιο Λογοτεχνικών Κειμένων, Ε΄–ΣΤ΄ Δημοτικού (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2003/Anthologio_E-ST-Dimotikou_html-empl/', note: 'The school anthology for the last two primary years, with real Greek authors. Free.' }]],
    ['Ad astra'],
    ['Review: stage 11, and the end of the route'],
    ],
  },
  {
    name: 'Spelling 1 · The sounds and the endings',
    lessons: [
    ['What the Spelling track is for', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The i sounds: ι η υ ει οι', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['The e sounds: ε and αι', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The o sounds: ο and ω', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The endings, drilled', [{ title: 'FSI Greek Basic Course', note: 'Volume 1, unit 5, student text and audio. A 1960s course (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine. Units 34–35 have no audio, and units 56–75 only a few minutes each.' }]],
    ['Final -ν: when to write it', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['The accent rules in full', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }, { title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['Diaeresis, apostrophe and syllables', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ],
  },
  {
    name: 'Spelling 2 · The noun and adjective endings',
    lessons: [
    ['Why the endings carry the leverage', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The masculine endings', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['The feminine endings', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['The neuter endings', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['The genitive, in all three genders', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The plurals, in all three genders', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['The adjective endings', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['Spelling drill: the noun in a sentence', [{ title: 'Certificate of Attainment in Greek — sample papers (Centre for the Greek Language)', url: 'https://www.greek-language.gr/certification/node/12.html', note: 'Free sample exam papers for every level, A1 to C2, each with its listening audio. Used here as graded practice, not to sit an exam.' }, { title: 'FSI Greek Basic Course', note: 'A 1960s course in three volumes (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine.' }]],
    ],
  },
  {
    name: 'Spelling 3 · The verb endings and the stems',
    lessons: [
    ['The verb endings, and the -ει problem', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }, { title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The present and the -άω verbs', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }, { title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The past endings, and the augment', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['The perfective stems, spelt', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['The passive endings', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The subjunctive, which has no spelling of its own', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['Spelling drill: the verb in a sentence', [{ title: 'Certificate of Attainment in Greek — sample papers (Centre for the Greek Language)', url: 'https://www.greek-language.gr/certification/node/12.html', note: 'Free sample exam papers for every level, A1 to C2, each with its listening audio. Used here as graded practice, not to sit an exam.' }, { title: 'FSI Greek Basic Course', note: 'A 1960s course in three volumes (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine.' }]],
    ],
  },
  {
    name: 'Spelling 4 · Roots, prefixes and the hard words',
    lessons: [
    ['Double consonants', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The prefixes, and how they assimilate', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The root spellings, by pattern', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['Homophones, and spelling as meaning', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['Spelling drill: dictation', [{ title: 'Certificate of Attainment in Greek — sample papers (Centre for the Greek Language)', url: 'https://www.greek-language.gr/certification/node/12.html', note: 'Free sample exam papers for every level, A1 to C2, each with its listening audio. Used here as graded practice, not to sit an exam.' }, { title: 'Easy Greek', url: 'https://www.easy-languages.org/easy-greek', note: 'Podcasts with transcripts, at two speeds — usable for dictation.' }]],
    ],
  },
  {
    name: 'Spelling 5 · Punctuation, numerals and the hand',
    lessons: [
    ['Abbreviations, in full', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['The numerals, in full', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }, { title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['Capitalisation, hyphens and syllables', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['Typing and writing Greek, as reference'],
    ['The spelling checklist, and self-testing', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Certificate of Attainment in Greek — sample papers (Centre for the Greek Language)', url: 'https://www.greek-language.gr/certification/node/12.html', note: 'Free sample exam papers for every level, A1 to C2, each with its listening audio. Used here as graded practice, not to sit an exam.' }]],
    ],
  },
  {
    name: 'Forms 1 · The noun, the article and the adjective',
    lessons: [
    ['What the Forms track is for', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['The article and the pronouns, in full', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['Masculine nouns: every pattern', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['Feminine nouns: every pattern', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['Neuter nouns: every pattern', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['Adjectives: every pattern', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['How to use a declension table', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }, { title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ],
  },
  {
    name: 'Forms 2 · The verb: present and imperfective',
    lessons: [
    ['How the Greek verb is organised', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['The two conjugations, in full', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }, { title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The imperfect, in full', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['The imperfective future, subjunctive and imperative', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['είμαι, έχω, and the state verbs', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['How to use a conjugation table', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }, { title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ],
  },
  {
    name: 'Forms 3 · The perfective stems and the aorist',
    lessons: [
    ['The perfective stem, formed', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['The irregular perfectives', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['The aorist, in full', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['The perfective future, subjunctive and imperative', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['The aspect pairs: the hundred verbs', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['Drilling the pairs', [{ title: 'FSI Greek Basic Course', note: 'A 1960s course in three volumes (drachmas, formal Greek of its day): use it for its pattern drills, not as a spine.' }]],
    ],
  },
  {
    name: 'Forms 4 · The passive, the perfect and the participles',
    lessons: [
    ['The passive present and imperfect', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }, { title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The aorist passive', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['The perfect tenses', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }]],
    ['The participles', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['The full verb, on one page', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['Deponents, and the verbs with no active', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ],
  },
  {
    name: 'Forms 5 · Numerals, the irregulars and the learned forms',
    lessons: [
    ['The numerals and the pronouns, as reference', [{ title: 'Γραμματική Νέας Ελληνικής Γλώσσας, Α΄–Γ΄ Γυμνασίου (ebooks.edu.gr)', url: 'https://ebooks.edu.gr/ebooks/v/html/8547/2334/Grammatiki-Neas-Ellinikis-Glossas_A-B-G-Gymnasiou_html-apli/', note: 'The official Greek school grammar for 12- to 15-year-olds, free online.' }, { title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['The irregular nouns and adjectives', [{ title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }, { title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ['The irregular verbs, in one list', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }, { title: 'Modern Greek grammars (Portal for the Greek Language)', url: 'https://www.greek-language.gr/greekLang/modern_greek/tools/grammars/index.html', note: 'Free grammars of modern Greek, including the Triantafyllidis Νεοελληνική Γραμματική as a PDF.' }]],
    ['When a form defeats you', [{ title: 'Neurolingo Lexiscope', url: 'http://www.neurolingo.gr/en/online_tools/lexiscope.htm', note: 'Takes any inflected form and gives its lemma and full paradigm.' }]],
    ],
  },
  {
    name: 'Following the service · The Divine Liturgy, recognised',
    lessons: [
    ['Following the service: what this strand is', [{ title: 'Digital Chant Stand — Divine Liturgy of St John Chrysostom (Greek–English)', url: 'https://dcs.goarch.org/goa/dcs/h/b/skeleton/liturgy/chrys/gr-en/index.html', note: 'Greek Orthodox Archdiocese of America. The fixed text of the Liturgy, Greek and English side by side, with recordings of the hymns. Free.' }]],
    ['Church Greek is said like modern Greek', [{ title: 'Digital Chant Stand — Divine Liturgy of St John Chrysostom (Greek–English)', url: 'https://dcs.goarch.org/goa/dcs/h/b/skeleton/liturgy/chrys/gr-en/index.html', note: 'Greek Orthodox Archdiocese of America. The fixed text of the Liturgy, Greek and English side by side, with recordings of the hymns. Free.' }]],
    ['Reading the old accents and breathings', [{ title: 'Digital Chant Stand — Divine Liturgy of St John Chrysostom (Greek–English)', url: 'https://dcs.goarch.org/goa/dcs/h/b/skeleton/liturgy/chrys/gr-en/index.html', note: 'Greek Orthodox Archdiocese of America. The fixed text of the Liturgy, Greek and English side by side, with recordings of the hymns. Free.' }]],
    ['The people\'s responses', [{ title: 'Digital Chant Stand — Divine Liturgy of St John Chrysostom (Greek–English)', url: 'https://dcs.goarch.org/goa/dcs/h/b/skeleton/liturgy/chrys/gr-en/index.html', note: 'Greek Orthodox Archdiocese of America. The fixed text of the Liturgy, Greek and English side by side, with recordings of the hymns. Free.' }]],
    ['The Trisagion', [{ title: 'Digital Chant Stand — daily services', url: 'https://dcs.goarch.org/goa/dcs/servicesindex.html', note: 'Pick a Sunday, then "Liturgy": the parts that change each week (the hymns of the day, the Trisagion or its replacement, the Communion hymn).' }, { title: 'Digital Chant Stand — Divine Liturgy of St John Chrysostom (Greek–English)', url: 'https://dcs.goarch.org/goa/dcs/h/b/skeleton/liturgy/chrys/gr-en/index.html', note: 'Greek Orthodox Archdiocese of America. The fixed text of the Liturgy, Greek and English side by side, with recordings of the hymns. Free.' }]],
    ['The Lord\'s Prayer', [{ title: 'Digital Chant Stand — Divine Liturgy of St John Chrysostom (Greek–English)', url: 'https://dcs.goarch.org/goa/dcs/h/b/skeleton/liturgy/chrys/gr-en/index.html', note: 'Greek Orthodox Archdiocese of America. The fixed text of the Liturgy, Greek and English side by side, with recordings of the hymns. Free.' }]],
    ['The Creed', [{ title: 'Digital Chant Stand — Divine Liturgy of St John Chrysostom (Greek–English)', url: 'https://dcs.goarch.org/goa/dcs/h/b/skeleton/liturgy/chrys/gr-en/index.html', note: 'Greek Orthodox Archdiocese of America. The fixed text of the Liturgy, Greek and English side by side, with recordings of the hymns. Free.' }]],
    ['The Cherubic Hymn', [{ title: 'Digital Chant Stand — Divine Liturgy of St John Chrysostom (Greek–English)', url: 'https://dcs.goarch.org/goa/dcs/h/b/skeleton/liturgy/chrys/gr-en/index.html', note: 'Greek Orthodox Archdiocese of America. The fixed text of the Liturgy, Greek and English side by side, with recordings of the hymns. Free.' }]],
    ['Communion: the call, the chalice and the hymns', [{ title: 'Digital Chant Stand — Divine Liturgy of St John Chrysostom (Greek–English)', url: 'https://dcs.goarch.org/goa/dcs/h/b/skeleton/liturgy/chrys/gr-en/index.html', note: 'Greek Orthodox Archdiocese of America. The fixed text of the Liturgy, Greek and English side by side, with recordings of the hymns. Free.' }, { title: 'Digital Chant Stand — daily services', url: 'https://dcs.goarch.org/goa/dcs/servicesindex.html', note: 'Pick a Sunday, then "Liturgy": the parts that change each week (the hymns of the day, the Trisagion or its replacement, the Communion hymn).' }]],
    ['Χριστὸς ἀνέστη', [{ title: 'Greek liturgical texts — the Easter service', url: 'https://glt.goarch.org/daily/Pascha.html', note: 'Greek Orthodox Archdiocese of America. The full Greek text of the Paschal service, including Χριστὸς ἀνέστη.' }]],
    ['Following a whole Liturgy with text and sound', [{ title: 'Digital Chant Stand — Divine Liturgy of St John Chrysostom (Greek–English)', url: 'https://dcs.goarch.org/goa/dcs/h/b/skeleton/liturgy/chrys/gr-en/index.html', note: 'Greek Orthodox Archdiocese of America. The fixed text of the Liturgy, Greek and English side by side, with recordings of the hymns. Free.' }, { title: 'Digital Chant Stand — daily services', url: 'https://dcs.goarch.org/goa/dcs/servicesindex.html', note: 'Pick a Sunday, then "Liturgy": the parts that change each week (the hymns of the day, the Trisagion or its replacement, the Communion hymn).' }]],
    ],
  },
];


const out = [
  '-- Generated by scripts/curriculums/greek.mjs. Read before running.',
  '-- Apply it with `npm run curriculum greek`, which carries ticks, detail',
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
for (const key of strayDetail) console.error(`! greek-detail.json has no lesson: ${key}`);
for (const key of strayCards) console.error(`! greek-cards.json has no lesson: ${key}`);

console.log(out.join('\n'));

const lessons = stages.reduce((n, s) => n + s.lessons.length, 0);
const cardCount = stages.reduce(
  (n, s) => n + s.lessons.reduce((k, [name]) => k + (cards[name]?.length ?? 0), 0),
  0,
);
console.error(`modules: ${stages.length}  lessons: ${lessons}  cards: ${cardCount}`);
