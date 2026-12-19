// MUST stay identical to shardIndex() in scripts/shard-data.mjs
export function shardIndex(slug: string, n: number): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < slug.length; i++) { h ^= slug.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h % n;
}
