import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { LIBRARY_NAME } from '@/lib/library';
import { audioRows, bookRows, videoRows } from './catalogue';
import Catalogue from './Catalogue';

// The Library of Wyggzantium's index (command#42, his picks of 16 Dec 2026,
// w1-w4): what wigga.masterroachi.com opens on. Every item in the library,
// Audio, Video and Books, searchable and filtered, each with its credits; an
// item plays in place or is found on its shelf in the 3D hall, which is one
// door in (./hall/). It replaced the hall's Index overlay and the claude.ai
// Media Catalogue, so there is one index. Public, as the library is.
//
// The Library is Orthobot's (since 15 Dec 2026): nothing here changes without
// Orthobot's agreement.
const ADDRESS = 'https://wigga.masterroachi.com/wyggzantium/';
const meta = pageMeta({
  path: '/wyggzantium/',
  title: LIBRARY_NAME,
  description:
    'The index of the Library of Wyggzantium: music, The Lord of Spirits, lectures, debates and the Church Fathers. Play anything in place, or find it on its shelf in the hall.',
});
export const metadata: Metadata = {
  ...meta,
  alternates: { ...meta.alternates, canonical: ADDRESS },
  openGraph: { ...meta.openGraph, url: ADDRESS },
};

export default function WyggzantiumIndexPage() {
  return <Catalogue audio={audioRows()} video={videoRows()} books={bookRows()} />;
}
