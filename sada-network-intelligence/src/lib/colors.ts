export const CAUSE_COLORS = ['#ff8a3d', '#8b6cff', '#4fd1e8', '#ffc857', '#8a98ad'];

export function scoreColor(score: number): string {
  if (score < 48) return '#ff5d6c';
  if (score < 72) return '#ffc857';
  return '#3ddc97';
}

export const CONFIDENCE_AR = { high: 'مرتفعة', medium: 'متوسطة', low: 'منخفضة' } as const;
