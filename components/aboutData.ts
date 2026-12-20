// What hangs in the About me layer (components/AboutLayer.tsx): three boards, read left to right.
// Edit the words here. Every line in `items` is an item of its own, at the same level as the others:
// the Chinese, and the small English line under it.

export interface AboutBoard {
  id: 'believe' | 'chase' | 'dont';
  hand: string; // the English heading, in the site's handwriting
  title: string;
  face?: string; // a round picture stuck on the board's top right corner (public/about/)
  items: { zh: string; en: string }[];
}

export const ABOUT_BOARDS: AboutBoard[] = [
  {
    id: 'believe',
    hand: 'I believe',
    title: '我相信',
    face: '/about/face.svg',
    items: [
      { zh: '写一件你相信的事', en: 'One thing you believe' },
      { zh: '再写一件', en: 'And another' },
    ],
  },
  {
    id: 'chase',
    hand: 'I chase',
    title: '我追的',
    items: [
      { zh: '我喜欢的', en: 'What I like' },
      { zh: '写一件你在追的事', en: 'Something you are after' },
      { zh: '再写一件', en: 'And another' },
    ],
  },
  {
    id: 'dont',
    hand: 'I don’t',
    title: '我不追的',
    items: [
      { zh: '我不喜欢的', en: 'What I don’t like' },
      { zh: '写一件你不追的事', en: 'Something you let go of' },
    ],
  },
];
