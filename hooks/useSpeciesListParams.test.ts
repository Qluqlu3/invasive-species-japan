import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const replace = vi.fn();
let currentParams = new URLSearchParams();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace }),
  usePathname: () => '/',
  useSearchParams: () => currentParams,
}));

import {
  parseFilters,
  toParamValue,
  useSpeciesListParams,
} from './useSpeciesListParams';

describe('parseFilters', () => {
  it('パラメータが無い場合は既定値になる', () => {
    expect(parseFilters(new URLSearchParams())).toEqual({
      query: '',
      category: '',
      conditional: 'all',
      status: '',
      prefecture: '',
      sort: '',
      favoriteOnly: false,
      hazardousOnly: false,
      photoOnly: false,
    });
  });

  it('URLのパラメータ名から各条件を復元する', () => {
    const filters = parseFilters(
      new URLSearchParams(
        'q=アライグマ&category=哺乳類&conditional=yes&status=定着&prefecture=東京&sort=name&favorite=1&hazardous=1&photo=1',
      ),
    );
    expect(filters).toEqual({
      query: 'アライグマ',
      category: '哺乳類',
      conditional: 'yes',
      status: '定着',
      prefecture: '東京',
      sort: 'name',
      favoriteOnly: true,
      hazardousOnly: true,
      photoOnly: true,
    });
  });

  it('conditionalに未知の値が来た場合はallとして扱う', () => {
    expect(
      parseFilters(new URLSearchParams('conditional=foo')).conditional,
    ).toBe('all');
  });

  it('分類群・定着状況・都道府県に未知の値が来た場合は「すべて」（空文字）として扱う', () => {
    expect(
      parseFilters(
        new URLSearchParams('category=foo&status=bar&prefecture=東京都'),
      ),
    ).toMatchObject({ category: '', status: '', prefecture: '' });
  });

  it('sortに未知の値が来た場合はデフォルト（空文字）として扱う', () => {
    expect(parseFilters(new URLSearchParams('sort=foo')).sort).toBe('');
  });

  it('フラグは"1"の場合だけ真になる', () => {
    expect(
      parseFilters(new URLSearchParams('favorite=true')).favoriteOnly,
    ).toBe(false);
  });
});

describe('toParamValue', () => {
  it('真偽値は"1"/空文字に変換する', () => {
    expect(toParamValue(true)).toBe('1');
    expect(toParamValue(false)).toBe('');
  });

  it('"all"は空文字（パラメータ削除）に変換する', () => {
    expect(toParamValue('all')).toBe('');
  });

  it('それ以外の文字列はそのまま返す', () => {
    expect(toParamValue('東京')).toBe('東京');
    expect(toParamValue('')).toBe('');
  });
});

/** router.replace が URL（searchParams）に反映されたことにして再描画する */
function commitLastReplace(rerender: () => void) {
  const url = replace.mock.lastCall?.[0] as string;
  currentParams = new URLSearchParams(url.split('?')[1] ?? '');
  rerender();
}

describe('useSpeciesListParams のURL同期', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    replace.mockClear();
    currentParams = new URLSearchParams();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('検索語が変わっていなければ、デバウンス後にURLを書き換えない', () => {
    renderHook(() => useSpeciesListParams());
    act(() => vi.advanceTimersByTime(300));
    expect(replace).not.toHaveBeenCalled();
  });

  it('URLへの反映前にデバウンスが動いても、直前のフィルタ変更を消さない', () => {
    const { result } = renderHook(() => useSpeciesListParams());
    act(() => result.current.setFilter('prefecture', '東京'));
    act(() => vi.advanceTimersByTime(300));

    expect(replace).toHaveBeenCalledTimes(1);
    expect(replace).toHaveBeenLastCalledWith(
      `/?prefecture=${encodeURIComponent('東京')}`,
      { scroll: false },
    );
  });

  it('入力直後に別のフィルタを変えても、検索語とフィルタの両方が残る', () => {
    const { result } = renderHook(() => useSpeciesListParams());
    act(() => {
      result.current.setInputQuery('アライ');
      result.current.setFilter('category', '哺乳類');
    });
    act(() => vi.advanceTimersByTime(300));

    const last = new URLSearchParams(
      (replace.mock.lastCall?.[0] as string).split('?')[1],
    );
    expect(last.get('q')).toBe('アライ');
    expect(last.get('category')).toBe('哺乳類');
  });

  it('URLへの反映後は、反映されたURLを元に書き換える', () => {
    const { result, rerender } = renderHook(() => useSpeciesListParams());
    act(() => result.current.setFilter('prefecture', '東京'));
    commitLastReplace(rerender);
    act(() => result.current.setFilter('prefecture', ''));

    expect(replace).toHaveBeenLastCalledWith('/', { scroll: false });
  });
});
