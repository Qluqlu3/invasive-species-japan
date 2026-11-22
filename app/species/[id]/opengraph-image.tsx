import { ImageResponse } from 'next/og';
import { OG_IMAGE_SIZE, OgFrame, OgPill } from '@/components/og/OgLayout';
import { getAllSpecies, getSpeciesById } from '@/lib/data';
import { getDesignation } from '@/lib/designation';

export const size = OG_IMAGE_SIZE;
export const contentType = 'image/png';

export function generateStaticParams() {
  return getAllSpecies().map((s) => ({ id: s.id }));
}

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const s = getSpeciesById(id);

  if (!s) {
    return new ImageResponse(
      <div
        style={{
          display: 'flex',
          width: '100%',
          height: '100%',
          backgroundColor: '#111',
        }}
      />,
      size,
    );
  }

  const designation = getDesignation(s.isConditional);

  return new ImageResponse(
    <OgFrame
      background={designation.ogBackground}
      eyebrow="日本の特定外来生物"
      footer={[s.category, designation.label].map((label) => (
        <OgPill key={label} fontSize={22} paddingX={24}>
          {label}
        </OgPill>
      ))}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            display: 'flex',
            color: 'white',
            fontSize: s.jaName.length > 10 ? 72 : 96,
            fontWeight: 'bold',
            lineHeight: 1.1,
          }}
        >
          {s.jaName}
        </div>
        <div
          style={{
            display: 'flex',
            color: 'rgba(255,255,255,0.65)',
            fontSize: 34,
            fontStyle: 'italic',
          }}
        >
          {s.scientificName}
        </div>
      </div>
    </OgFrame>,
    size,
  );
}
