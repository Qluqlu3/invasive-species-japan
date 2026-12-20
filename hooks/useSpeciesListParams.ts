'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CONDITIONAL_FILTERS,
  type ConditionalFilter,
  parseOneOf,
  SORT_KEYS,
  type SortKey,
} from '@/lib/species-filter';
import {
  ALL_PREFECTURES,
  CATEGORIES,
  type Category,
  type Prefecture,
  STATUSES,
  type Status,
} from '@/lib/types';

/** 一覧画面のフィルタ・検索・ソート条件（URLクエリパラメータから復元した値）。空文字は「すべて」 */
export interface SpeciesListFilters {
  query: string;
  category: Category | '';
  conditional: ConditionalFilter;
  status: Status | '';
  prefecture: Prefecture | '';
  sort: SortKey;
  favoriteOnly: boolean;
  hazardousOnly: boolean;
  photoOnly: boolean;
}

/** setFilterで変更できる条件。検索語はデバウンスするため setInputQuery 経由で変更する */
export type EditableFilterKey = Exclude<keyof SpeciesListFilters, 'query'>;

export type SetFilter = <K extends EditableFilterKey>(
  key: K,
  value: SpeciesListFilters[K],
) => void;

export interface SpeciesListParams {
  filters: SpeciesListFilters;
  inputQuery: string;
  setInputQuery: (value: string) => void;
  setFilter: SetFilter;
}

/** 各条件に対応するURLクエリパラメータ名 */
const PARAM_KEYS: Record<keyof SpeciesListFilters, string> = {
  query: 'q',
  category: 'category',
  conditional: 'conditional',
  status: 'status',
  prefecture: 'prefecture',
  sort: 'sort',
  favoriteOnly: 'favorite',
  hazardousOnly: 'hazardous',
  photoOnly: 'photo',
};

export function parseFilters(
  searchParams: URLSearchParams,
): SpeciesListFilters {
  const get = (key: keyof SpeciesListFilters) =>
    searchParams.get(PARAM_KEYS[key]);
  const flag = (key: keyof SpeciesListFilters) => get(key) === '1';
  // 決まった値しか取らない条件は、未知の値なら「すべて」として扱う
  // （手で書き換えたURLや古いリンクで、一覧が0件なのにセレクトは「すべて」と表示されるのを防ぐ）
  const oneOf = <T extends string, F extends string>(
    key: keyof SpeciesListFilters,
    allowed: readonly T[],
    fallback: F,
  ): T | F => parseOneOf<T | F>(allowed, get(key), fallback);

  return {
    query: get('query') ?? '',
    category: oneOf('category', CATEGORIES, ''),
    conditional: oneOf('conditional', CONDITIONAL_FILTERS, 'all'),
    status: oneOf('status', STATUSES, ''),
    prefecture: oneOf('prefecture', ALL_PREFECTURES, ''),
    sort: oneOf('sort', SORT_KEYS, ''),
    favoriteOnly: flag('favoriteOnly'),
    hazardousOnly: flag('hazardousOnly'),
    photoOnly: flag('photoOnly'),
  };
}

/** 条件の値をURLクエリパラメータの値に変換する。空文字はパラメータ削除を意味する */
export function toParamValue(value: string | boolean): string {
  if (typeof value === 'boolean') return value ? '1' : '';
  return value === 'all' ? '' : value;
}

/**
 * 一覧画面のフィルタ・検索・ソート条件をURLクエリパラメータと同期させるフック。
 * 検索語（q）だけは入力のたびにURLへ反映すると重いため、300ms デバウンスして反映する。
 */
export function useSpeciesListParams(): SpeciesListParams {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // searchParamsはURLが変わらない限り同一参照のため、filtersも同一参照に保たれる
  const filters = useMemo(() => parseFilters(searchParams), [searchParams]);
  const [inputQuery, setInputQuery] = useState(filters.query);

  // router.replace の結果は、すぐには searchParams に反映されない。その間に別の条件を
  // 書き込むと、古い searchParams を元にURLを組み立てて先の変更を消してしまう
  // （例: 検索語のデバウンスが、直前に選んだ都道府県を消す）。そこで最後に書き込んだ
  // クエリ文字列を、書き込んだ時点の searchParams と組で覚えておき、URLがまだ
  // 追いついていなければそれに重ねて書き込む。
  const pendingRef = useRef<{
    base: typeof searchParams;
    qs: string;
  } | null>(null);

  const setParam = useCallback(
    (key: keyof SpeciesListFilters, value: string | boolean) => {
      const pending = pendingRef.current;
      const currentQs =
        pending?.base === searchParams ? pending.qs : searchParams.toString();
      const params = new URLSearchParams(currentQs);
      const paramValue = toParamValue(value);
      if (paramValue) {
        params.set(PARAM_KEYS[key], paramValue);
      } else {
        params.delete(PARAM_KEYS[key]);
      }
      const qs = params.toString();
      if (qs === currentQs) return;
      pendingRef.current = { base: searchParams, qs };
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [router, pathname, searchParams],
  );

  const setParamRef = useRef(setParam);
  setParamRef.current = setParam;

  useEffect(() => {
    const timer = setTimeout(() => {
      setParamRef.current('query', inputQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [inputQuery]);

  return {
    filters,
    inputQuery,
    setInputQuery,
    setFilter: setParam,
  };
}
