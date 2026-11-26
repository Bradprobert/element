// Hashes incoming screen buffers and caches MobileSAM image embeddings for
// unchanged screens, so repeated precision-path calls on a static screen
// hit a <10ms target (cache hit skips the expensive MobileSAM encode).
// TODO: pick a fast perceptual/exact hash, LRU eviction policy, TTL.

export function getCachedEmbedding(_screenHash: string): unknown | undefined {
  throw new Error("TODO: implement getCachedEmbedding");
}

export function setCachedEmbedding(_screenHash: string, _embedding: unknown): void {
  throw new Error("TODO: implement setCachedEmbedding");
}
