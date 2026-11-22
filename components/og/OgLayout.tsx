import type { ReactNode } from 'react';

/**
 * OGP画像（next/og の ImageResponse）用の共通レイアウト。
 * next/og ではChakra UIが使えず、Satoriの制約で子を持つ要素には display: flex が必須なため、
 * インラインスタイルで組んだ部品をここに集約する。
 */

export const OG_IMAGE_SIZE = { width: 1200, height: 630 };

interface OgFrameProps {
  background: string;
  /** 左上に小さく出す見出し（サイト名など） */
  eyebrow: string;
  /** 中央のタイトル・サブタイトル */
  children: ReactNode;
  /** 下部に並べるバッジ（OgPill）。複数並べるときはFragmentだとSatoriがgapを効かせないため配列で渡す */
  footer: ReactNode;
}

export function OgFrame({
  background,
  eyebrow,
  children,
  footer,
}: OgFrameProps) {
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: background,
        padding: '60px 80px',
        justifyContent: 'space-between',
        fontFamily: 'sans-serif',
      }}
    >
      <div
        style={{
          display: 'flex',
          color: 'rgba(255,255,255,0.55)',
          fontSize: 26,
          letterSpacing: 2,
        }}
      >
        {eyebrow}
      </div>
      {children}
      <div style={{ display: 'flex', gap: 16 }}>{footer}</div>
    </div>
  );
}

interface OgPillProps {
  children: ReactNode;
  fontSize: number;
  paddingX: number;
}

/** 半透明の白枠で囲んだピル型のバッジ */
export function OgPill({ children, fontSize, paddingX }: OgPillProps) {
  return (
    <div
      style={{
        display: 'flex',
        backgroundColor: 'rgba(255,255,255,0.15)',
        color: 'white',
        padding: `8px ${paddingX}px`,
        borderRadius: 100,
        fontSize,
        border: '1px solid rgba(255,255,255,0.3)',
      }}
    >
      {children}
    </div>
  );
}
