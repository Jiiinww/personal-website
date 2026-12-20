// The homepage's Lab section reads the same list as the Lab page: lab/articles.ts. Add new pieces there.
import { ARTICLES, kindOf, formatLabDate, type LabArticle as Piece } from '../lab/articles.ts';

export interface LabArticle extends Piece {
  /** The kind's English name, shown above the title. */
  kindLabel: string;
  /** The full title in Chinese (the homepage is in Chinese). */
  title: string;
}

export const LAB_INDEX_URL = '/lab/';

/** The homepage shows the newest entry large and at most this many earlier ones under it. */
export const LAB_HOME_EARLIER_MAX = 3;

export { formatLabDate };

/** Newest first. The first one is what the homepage features. */
export const LAB_ARTICLES: LabArticle[] = ARTICLES.map((a) => ({ ...a, kindLabel: kindOf(a).en, title: a.zh }));
