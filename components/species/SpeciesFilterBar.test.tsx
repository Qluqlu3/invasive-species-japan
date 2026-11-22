import { fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithChakra, screen } from '@/components/test-utils';
import { parseFilters } from '@/hooks/useSpeciesListParams';
import SpeciesFilterBar from './SpeciesFilterBar';

function renderBar(search = '') {
  const onFilterChange = vi.fn();
  renderWithChakra(
    <SpeciesFilterBar
      filters={parseFilters(new URLSearchParams(search))}
      query=""
      count={3}
      onQueryChange={vi.fn()}
      onFilterChange={onFilterChange}
    />,
  );
  return { onFilterChange };
}

describe('SpeciesFilterBar', () => {
  it('クイックフィルタは有効状態をaria-pressedで示す', () => {
    renderBar('hazardous=1');
    expect(
      screen.getByRole('button', { name: '☠ 毒のある種だけ' }),
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', { name: '📷 写真ありのみ' }),
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('クイックフィルタを押すと条件を反転して通知する', () => {
    const { onFilterChange } = renderBar('hazardous=1');
    fireEvent.click(screen.getByRole('button', { name: '☠ 毒のある種だけ' }));
    expect(onFilterChange).toHaveBeenCalledWith('hazardousOnly', false);
  });

  it('「特定外来生物のみ」は指定区分をno⇔allで切り替える', () => {
    const { onFilterChange } = renderBar('conditional=no');
    fireEvent.click(screen.getByRole('button', { name: '特定外来生物のみ' }));
    expect(onFilterChange).toHaveBeenCalledWith('conditional', 'all');
  });

  it('並び順を選ぶとSortKeyとして通知する', () => {
    const { onFilterChange } = renderBar();
    const sortSelect = screen.getByDisplayValue('並び順: デフォルト');
    fireEvent.change(sortSelect, { target: { value: 'photos' } });
    expect(onFilterChange).toHaveBeenCalledWith('sort', 'photos');
  });
});
