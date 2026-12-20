'use client';

import {
  Box,
  Button,
  Checkbox,
  Flex,
  Input,
  NativeSelect,
  Text,
} from '@chakra-ui/react';
import type { ReactNode } from 'react';
import type {
  SetFilter,
  SpeciesListFilters,
} from '@/hooks/useSpeciesListParams';
import type { ConditionalFilter, SortKey } from '@/lib/species-filter';
import { ALL_PREFECTURES, CATEGORIES, STATUSES } from '@/lib/types';

interface SelectOption<T extends string = string> {
  value: T;
  label: string;
}

/** 値→ラベルの対応表から選択肢を作る（並びは対応表の記述順） */
function fromLabels<T extends string>(
  labels: Record<T, string>,
): SelectOption<T>[] {
  return (Object.entries(labels) as [T, string][]).map(([value, label]) => ({
    value,
    label,
  }));
}

/** 先頭に「すべて」（空文字）を置いた選択肢を作る。値をそのまま表示ラベルにする */
function withAllOption<T extends string>(
  allLabel: string,
  values: readonly T[],
): SelectOption<T | ''>[] {
  return [
    { value: '', label: allLabel },
    ...values.map((v) => ({ value: v, label: v })),
  ];
}

const CATEGORY_OPTIONS = withAllOption('分類群: すべて', CATEGORIES);
const STATUS_OPTIONS = withAllOption('定着状況: すべて', STATUSES);
const PREFECTURE_OPTIONS = withAllOption('都道府県: すべて', ALL_PREFECTURES);

const CONDITIONAL_OPTIONS = fromLabels<ConditionalFilter>({
  all: '指定区分: すべて',
  no: '特定外来生物のみ',
  yes: '条件付特定外来生物のみ',
});

const SORT_OPTIONS = fromLabels<SortKey>({
  '': '並び順: デフォルト',
  name: '名前順',
  category: '分類群順',
  status: '定着状況順',
  hazardous: '毒性あり優先',
  photos: '写真あり優先',
});

interface FilterSelectProps<T extends string> {
  value: T;
  options: SelectOption<T>[];
  onChange: (value: T) => void;
}

function FilterSelect<T extends string>({
  value,
  options,
  onChange,
}: FilterSelectProps<T>) {
  return (
    <NativeSelect.Root size="sm" w="auto">
      <NativeSelect.Field
        value={value}
        onChange={(e) => {
          const selected = options.find((o) => o.value === e.target.value);
          if (selected) onChange(selected.value);
        }}
        rounded="lg"
        cursor="pointer"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </NativeSelect.Field>
      <NativeSelect.Indicator />
    </NativeSelect.Root>
  );
}

interface QuickFilterButtonProps {
  active: boolean;
  colorPalette: 'purple' | 'green' | 'orange';
  onToggle: () => void;
  children: ReactNode;
}

/** クイックフィルタのトグルボタン（有効時は塗りつぶし、無効時は枠線のみ） */
function QuickFilterButton({
  active,
  colorPalette,
  onToggle,
  children,
}: QuickFilterButtonProps) {
  return (
    <Button
      size="xs"
      rounded="full"
      variant={active ? 'solid' : 'outline'}
      colorPalette={colorPalette}
      aria-pressed={active}
      onClick={onToggle}
    >
      {children}
    </Button>
  );
}

interface Props {
  filters: SpeciesListFilters;
  /** 入力中の検索語（URLへの反映はデバウンスされるため filters.query とは別に持つ） */
  query: string;
  count: number;
  onQueryChange: (v: string) => void;
  onFilterChange: SetFilter;
}

export default function SpeciesFilterBar({
  filters,
  query,
  count,
  onQueryChange,
  onFilterChange,
}: Props) {
  const {
    category,
    conditional,
    status,
    prefecture,
    sort,
    favoriteOnly,
    hazardousOnly,
    photoOnly,
  } = filters;

  return (
    <Box
      position="sticky"
      top={0}
      zIndex={10}
      bg="gray.100/90"
      backdropFilter="blur(8px)"
      borderBottomWidth="1px"
      borderColor="gray.300"
      px={4}
      py={3}
    >
      <Flex wrap="wrap" gap={2} align="center" mb={2}>
        <Text fontSize="xs" color="gray.600" mr={1}>
          クイックフィルタ:
        </Text>
        <QuickFilterButton
          active={hazardousOnly}
          colorPalette="purple"
          onToggle={() => onFilterChange('hazardousOnly', !hazardousOnly)}
        >
          ☠ 毒のある種だけ
        </QuickFilterButton>
        <QuickFilterButton
          active={photoOnly}
          colorPalette="green"
          onToggle={() => onFilterChange('photoOnly', !photoOnly)}
        >
          📷 写真ありのみ
        </QuickFilterButton>
        <QuickFilterButton
          active={conditional === 'no'}
          colorPalette="orange"
          onToggle={() =>
            onFilterChange('conditional', conditional === 'no' ? 'all' : 'no')
          }
        >
          特定外来生物のみ
        </QuickFilterButton>
      </Flex>
      <Flex wrap="wrap" gap={3} align="center">
        <Input
          type="search"
          placeholder="和名・学名・科・目で検索"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          size="sm"
          w={64}
          rounded="lg"
        />
        <FilterSelect
          value={category}
          options={CATEGORY_OPTIONS}
          onChange={(v) => onFilterChange('category', v)}
        />
        <FilterSelect
          value={conditional}
          options={CONDITIONAL_OPTIONS}
          onChange={(v) => onFilterChange('conditional', v)}
        />
        <FilterSelect
          value={status}
          options={STATUS_OPTIONS}
          onChange={(v) => onFilterChange('status', v)}
        />
        <FilterSelect
          value={prefecture}
          options={PREFECTURE_OPTIONS}
          onChange={(v) => onFilterChange('prefecture', v)}
        />
        <FilterSelect
          value={sort}
          options={SORT_OPTIONS}
          onChange={(v) => onFilterChange('sort', v)}
        />
        <Checkbox.Root
          checked={favoriteOnly}
          onCheckedChange={(d) => onFilterChange('favoriteOnly', !!d.checked)}
          size="sm"
        >
          <Checkbox.HiddenInput />
          <Checkbox.Control>
            <Checkbox.Indicator />
          </Checkbox.Control>
          <Checkbox.Label>★ お気に入りのみ</Checkbox.Label>
        </Checkbox.Root>
        <Text fontSize="sm" fontWeight="medium" color="gray.800" ml="auto">
          {count} 件
        </Text>
      </Flex>
    </Box>
  );
}
