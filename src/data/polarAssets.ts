import manifest from './polarManifest.json';

export type PolarSceneKey =
  | 'polar-hero-desktop'
  | 'polar-hero-mobile'
  | 'polar-fox'
  | 'polar-observatory'
  | 'polar-laboratory'
  | 'polar-library'
  | 'polar-footer';

export interface PolarVariant {
  width: number;
  height: number;
  webp: string;
  avif: string;
}

export interface PolarAssetInfo {
  available: boolean;
  reason?: string;
  sourceWidth?: number;
  sourceHeight?: number;
  variants?: PolarVariant[];
}

export function getPolarAsset(key: PolarSceneKey): PolarAssetInfo {
  return (manifest as Record<string, PolarAssetInfo>)[key] ?? { available: false, reason: 'not-registered' };
}
