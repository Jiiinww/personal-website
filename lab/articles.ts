// Every published Lab piece, in one place. The Lab page (lab/home.js) and the homepage's Lab section
// (components/labData.ts) both read this list, so a new piece is added here once.
// A kind with no piece in it is not shown anywhere (no chip, no pile, no list section) until one is added.
// `min` (how long it takes to read) is written by scripts/read-minutes.mjs, never by hand.
// A new piece also needs its page in vite.config.ts (rollupOptions.input); tests/labArticles.test.mjs checks that.

export type LabKind = 'evaluation' | 'teardown' | 'experiment' | 'notes';

export interface LabCategory {
  key: LabKind;
  en: string;
  zh: string;
}

export interface LabPiece {
  slug: string;
  /** Short English handle, set in the display face. */
  name: string;
  kind: LabKind;
  /** Publication date, ISO (YYYY-MM-DD). */
  date: string;
  /** Minutes to read, in each language. Counted from the text: node scripts/read-minutes.mjs writes it. */
  min: { en: number; zh: number };
  /** The piece's full title, as on its own page. */
  en: string;
  zh: string;
  href: string;
  /** Path stem of the cover art: `${cover}.svg` is the ink layer, `${cover}-accent.svg` the red layer. */
  cover: string;
  /**
   * A face drawn in place of the cover art (see dish.css). A piece about one product uses that product's
   * own look; a piece that compares several draws what they share.
   * 'eyes': Xiaowei's two green eyes, which blink on hover.
   * 'wave' / 'wave-mic': a voice-input level meter, bars alone or bars round a microphone; it talks on hover.
   * 'runs': four tasks by five runs; the red row is right every time. The runs replay on hover.
   * 'claude': Claude's own mark, the orange spark, for a piece about Claude's models. It spins on hover.
   * 'typing': a chat bubble with three dots, the middle one red, for a piece on assistants you text with.
   *   The dots type on hover.
   * 'feed': a phone showing one interest card (red, a finger tapping it). On hover it taps, then the feed swipes on.
   *   Small dishes get a simpler drawing of it (dish.css).
   */
  face?: 'eyes' | 'wave' | 'wave-mic' | 'runs' | 'claude' | 'typing' | 'feed';
  /** The reviewed product's mark (an SVG, used as a mask, so it takes the ink colour). It turns in 3D on hover. */
  logo?: string;
}

export interface LabArticle extends LabPiece {
  /** Number in order of publication: the oldest piece is 01. */
  no: string;
}

export const CATEGORIES: LabCategory[] = [
  { key: 'evaluation', en: 'Evaluation', zh: '测评' },
  { key: 'teardown', en: 'Teardown', zh: '拆解' },
  { key: 'experiment', en: 'Experiment', zh: '实验' },
  { key: 'notes', en: 'Notes', zh: '碎碎念' },
];

const PIECES: LabPiece[] = [
  {
    slug: 'douyin-interest-cards',
    name: 'Playable, in the feed',
    kind: 'teardown',
    date: '2026-12-10',
    min: { en: 1, zh: 1 },
    en: 'Why everyone wants playable things made by AI',
    zh: '大平台和创业公司都在抢 AI 做的能玩的小东西',
    href: '/lab/douyin-interest-cards/',
    cover: '/lab/covers/douyin-interest-cards',
    face: 'feed',
  },
  {
    slug: 'agent-harness-evals',
    name: 'Harness evals, end to end',
    kind: 'teardown',
    date: '2026-12-05',
    min: { en: 1, zh: 1 },
    en: 'A beginner’s guide to testing an agent harness',
    zh: '怎么测一个 agent harness（小白入门）',
    href: '/lab/agent-harness-evals/',
    cover: '/lab/covers/agent-harness-evals',
    face: 'runs',
  },
  {
    slug: 'wechat-xiaowei',
    name: 'Xiaowei, half done',
    kind: 'evaluation',
    date: '2026-11-29',
    min: { en: 1, zh: 1 },
    en: 'WeChat’s Xiaowei does what you ask inside WeChat and gets about half way outside it',
    zh: '微信小微在微信里很听话，出了微信只办成一小半',
    href: '/lab/wechat-xiaowei/',
    cover: '/lab/covers/wechat-xiaowei',
    face: 'eyes',
  },
  {
    slug: 'world-labs-atlas',
    name: 'Atlas, in the middle',
    kind: 'evaluation',
    date: '2026-11-20',
    min: { en: 1, zh: 1 },
    en: 'World Labs’ Atlas makes both video and 3D, and neither is good enough yet',
    zh: '李飞飞的 Atlas 能出视频也能出 3D，两样都还不够好用',
    href: '/lab/world-labs-atlas/',
    cover: '/lab/covers/world-labs-atlas',
    logo: '/lab/logos/worldlabs.svg',
  },
  {
    slug: 'voice-input-six-apps',
    name: 'WeType, free and first',
    kind: 'evaluation',
    date: '2026-11-11',
    min: { en: 1, zh: 1 },
    en: 'Six dictation apps heard the same recordings, and free WeType came first',
    zh: '六款语音输入听同一份录音，免费的微信输入法排第一',
    href: '/lab/voice-input-six-apps/',
    cover: '/lab/covers/voice-input-ab',
    face: 'wave-mic',
  },
  {
    slug: 'three-personal-agents',
    name: 'Three assistants, cold to warm',
    kind: 'evaluation',
    date: '2026-10-28',
    min: { en: 1, zh: 1 },
    en: 'Say one thing to three assistants, and each answers in its own way',
    zh: '同一句话说给三个助理，回得都不一样',
    href: '/lab/three-personal-agents/',
    cover: '/lab/covers/agents-side-by-side',
    face: 'typing',
  },
  {
    slug: 'opus-video-making',
    name: 'It can see now',
    kind: 'teardown',
    date: '2026-10-10',
    min: { en: 1, zh: 1 },
    en: 'Opus 5.5 now looks at what it renders, but it still can’t hear and can’t tell correct from good',
    zh: 'Opus 5.5 学会了看自己渲出来的画面，但还听不见，也分不清没错和好看',
    href: '/lab/opus-video-making/',
    cover: '/lab/covers/opus-video-making',
    face: 'claude',
  },
];

/** Newest first, whatever order they are written in above; numbered from the oldest (01) up. */
export const ARTICLES: LabArticle[] = [...PIECES]
  .sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
  .map((a, i, all) => ({ ...a, no: String(all.length - i).padStart(2, '0') }));

/** Only the kinds that have something in them, in the order above. */
export const KINDS: LabCategory[] = CATEGORIES.filter((c) => ARTICLES.some((a) => a.kind === c.key));

export const kindOf = (a: LabPiece): LabCategory => CATEGORIES.find((c) => c.key === a.kind)!;

/** 2026-11-10 -> 2026.11.10 */
export const formatLabDate = (date: string): string => date.replaceAll('-', '.');
