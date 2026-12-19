const base = import.meta.env.BASE_URL.replace(/\/$/, '');

export function assetPath(path: string) {
  return base + path;
}

export function pagePath(path: string) {
  return assetPath(path) + (base && path !== '/' ? '/' : '');
}
