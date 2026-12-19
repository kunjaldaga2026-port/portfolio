export const portraitWidths = [480, 720, 960, 1440] as const;

export function portraitVariant(src: string, width: number): string {
  return src.replace(/\.[^.]+$/, `-${width}.webp`);
}

export function portraitSrcset(src: string): string {
  return portraitWidths
    .map((width) => `${portraitVariant(src, width)} ${width}w`)
    .join(', ');
}
