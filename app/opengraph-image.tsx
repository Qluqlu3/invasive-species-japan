import { ImageResponse } from 'next/og';
import { OG_IMAGE_SIZE, OgFrame, OgPill } from '@/components/og/OgLayout';
import { getAllSpecies } from '@/lib/data';

export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';
export const alt = '日本の特定外来生物';

export default function Image() {
  const count = getAllSpecies().length;

  return new ImageResponse(
    <OgFrame
      background="#166534"
      eyebrow="invasive.jp"
      footer={
        <OgPill fontSize={24} paddingX={28}>
          特定外来生物・条件付特定外来生物
        </OgPill>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div
          style={{
            display: 'flex',
            color: 'white',
            fontSize: 80,
            fontWeight: 'bold',
            lineHeight: 1.15,
          }}
        >
          日本の特定外来生物
        </div>
        <div
          style={{
            display: 'flex',
            color: 'rgba(255,255,255,0.7)',
            fontSize: 36,
          }}
        >
          環境省指定 {count} 種の外来生物を検索・閲覧
        </div>
      </div>
    </OgFrame>,
    size,
  );
}
