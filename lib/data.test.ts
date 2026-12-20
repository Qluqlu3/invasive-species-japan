import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Species } from './types';

const RACCOON: Species = {
  id: 'procyon-lotor',
  jaName: 'アライグマ',
  scientificName: 'Procyon lotor',
  category: '哺乳類',
  order: '食肉目',
  family: 'アライグマ科',
  genus: 'Procyon',
  status: '定着',
  isConditional: false,
  photos: [],
  prefectures: ['東京'],
};

describe('getAllSpecies', () => {
  let tmpDir: string;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'species-data-'));
    vi.stubEnv('DATA_DIR', tmpDir);
    // 読み込み結果をモジュール内にキャッシュするため、テストごとに読み直す
    vi.resetModules();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  async function loadWith(data: unknown) {
    fs.writeFileSync(
      path.join(tmpDir, 'species.json'),
      JSON.stringify(data),
      'utf-8',
    );
    const { getAllSpecies } = await import('./data');
    return getAllSpecies();
  }

  it('正しい形式のデータを読み込める', async () => {
    await expect(loadWith([RACCOON])).resolves.toEqual([RACCOON]);
  });

  it('未知の分類群があれば読み込み時にエラーにする', async () => {
    await expect(loadWith([{ ...RACCOON, category: '菌類' }])).rejects.toThrow(
      /0番目の "category" が未知の値です: 菌類/,
    );
  });

  it('未知の定着状況があれば読み込み時にエラーにする', async () => {
    await expect(loadWith([{ ...RACCOON, status: '謎' }])).rejects.toThrow(
      /0番目の "status" が未知の値です: 謎/,
    );
  });

  it('未知の都道府県があれば読み込み時にエラーにする', async () => {
    await expect(
      loadWith([{ ...RACCOON, prefectures: ['東京', '東京都'] }]),
    ).rejects.toThrow(
      /0番目の "prefectures" に未知の都道府県があります: 東京都/,
    );
  });
});
