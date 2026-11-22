import {
  CATEGORIES,
  type Category,
  STATUS_PRIORITY,
  STATUSES,
  type Status,
} from './types';

/** 指定区分フィルタ（yes: 条件付特定外来生物のみ / no: 特定外来生物のみ） */
export type ConditionalFilter = 'all' | 'yes' | 'no';

export const CONDITIONAL_FILTERS: readonly ConditionalFilter[] = [
  'all',
  'yes',
  'no',
];

export interface SpeciesFilters {
  query?: string;
  category?: string;
  conditional?: ConditionalFilter;
  status?: string;
  prefecture?: string;
  hazardousOnly?: boolean;
  photoOnly?: boolean;
}

/** フィルタ・ソートに必要な最小限のフィールド（一覧画面のフルデータ/軽量DTOのどちらでも使える） */
export interface FilterableSpecies {
  jaName: string;
  scientificName: string;
  category: string;
  order: string;
  family: string;
  genus: string;
  status: string;
  isConditional: boolean;
  prefectures: string[];
  photos: string[];
  /** 一覧の軽量DTOにのみ存在するため、フルデータ（Species型）では常にundefined扱い */
  hazardous?: boolean;
}

/** 一覧画面のフィルタ条件（カテゴリ・条件付き・定着状況・都道府県・検索語）を適用する */
export function filterSpecies<T extends FilterableSpecies>(
  species: T[],
  filters: SpeciesFilters,
): T[] {
  const {
    query,
    category,
    conditional,
    status,
    prefecture,
    hazardousOnly,
    photoOnly,
  } = filters;

  return species.filter((s) => {
    if (category && s.category !== category) return false;
    if (conditional === 'yes' && !s.isConditional) return false;
    if (conditional === 'no' && s.isConditional) return false;
    if (status && s.status !== status) return false;
    if (prefecture && !s.prefectures.includes(prefecture)) return false;
    if (hazardousOnly && !s.hazardous) return false;
    if (photoOnly && s.photos.length === 0) return false;
    if (query) {
      const q = query.toLowerCase();
      return (
        s.jaName.includes(q) ||
        s.scientificName.toLowerCase().includes(q) ||
        s.family.includes(q) ||
        s.order.includes(q) ||
        s.genus.includes(q)
      );
    }
    return true;
  });
}

type Comparator = (a: FilterableSpecies, b: FilterableSpecies) => number;

/** 並び順ごとの比較関数。キーを増やすときは一覧画面の選択肢ラベル（SORT_LABELS）も型エラーで追加を求められる */
const SORT_COMPARATORS = {
  name: (a, b) => a.jaName.localeCompare(b.jaName, 'ja'),
  category: (a, b) =>
    CATEGORIES.indexOf(a.category as Category) -
    CATEGORIES.indexOf(b.category as Category),
  status: (a, b) =>
    STATUSES.indexOf(a.status as Status) - STATUSES.indexOf(b.status as Status),
  hazardous: (a, b) => Number(!!b.hazardous) - Number(!!a.hazardous),
  photos: (a, b) => Number(b.photos.length > 0) - Number(a.photos.length > 0),
} satisfies Record<string, Comparator>;

/** 一覧画面の並び順（空文字はデータの元の順＝デフォルト） */
export type SortKey = '' | keyof typeof SORT_COMPARATORS;

export const SORT_KEYS: readonly SortKey[] = [
  '',
  ...(Object.keys(SORT_COMPARATORS) as (keyof typeof SORT_COMPARATORS)[]),
];

/** 一覧画面のソート条件を適用する（元の配列は変更しない） */
export function sortSpecies<T extends FilterableSpecies>(
  species: T[],
  sort: SortKey,
): T[] {
  if (sort === '') return [...species];
  return [...species].sort(SORT_COMPARATORS[sort]);
}

export function filterAndSortSpecies<T extends FilterableSpecies>(
  species: T[],
  filters: SpeciesFilters & { sort?: SortKey },
): T[] {
  return sortSpecies(filterSpecies(species, filters), filters.sort ?? '');
}

/** 許可された値の一覧に含まれていればその値を、なければ fallback を返す（URLクエリの検証用） */
export function parseOneOf<T extends string>(
  allowed: readonly T[],
  value: string | null,
  fallback: T,
): T {
  return allowed.find((v) => v === value) ?? fallback;
}

export interface Page<T> {
  visible: T[];
  hasMore: boolean;
}

/** 先頭から visibleCount 件を切り出し、まだ続きがあるかどうかを返す */
export function paginate<T>(items: T[], visibleCount: number): Page<T> {
  return {
    visible: items.slice(0, visibleCount),
    hasMore: visibleCount < items.length,
  };
}

export interface PrefectureAggregation {
  /** その都道府県に該当する種の数（定着状況が未知の値でもカウントする） */
  count: number;
  /** STATUS_PRIORITY の順で最も懸念度が高い定着状況（該当種が無ければ undefined） */
  dominantStatus?: Status;
}

/**
 * 都道府県ごとに、該当する種の数と最も懸念度が高い定着状況を集計する。
 * 一覧画面の地図フィルタで、都道府県を定着状況の色で塗り分けるために使う。
 */
export function aggregatePrefectureStatus<
  T extends { status: string; prefectures: string[] },
>(
  species: T[],
  prefectures: readonly string[],
): Record<string, PrefectureAggregation> {
  const knownStatuses: readonly string[] = STATUSES;
  const result: Record<string, PrefectureAggregation> = {};
  const statusesByPrefecture = new Map<string, Set<Status>>();
  for (const p of prefectures) {
    result[p] = { count: 0 };
    statusesByPrefecture.set(p, new Set());
  }

  for (const s of species) {
    const status = knownStatuses.includes(s.status)
      ? (s.status as Status)
      : undefined;
    for (const pref of s.prefectures) {
      const agg = result[pref];
      if (!agg) continue;
      agg.count += 1;
      if (status) statusesByPrefecture.get(pref)?.add(status);
    }
  }

  for (const p of prefectures) {
    const statuses = statusesByPrefecture.get(p);
    if (!statuses) continue;
    result[p].dominantStatus = STATUS_PRIORITY.find((st) => statuses.has(st));
  }

  return result;
}
