export const NOISE_DBFS_THRESHOLD = -30;
export const SILENCE_DBFS = -50;

export function rmsDbfs(samples: Float32Array): number {
  if (samples.length === 0) return -Infinity;
  let sum = 0;
  for (const s of samples) sum += s * s;
  const rms = Math.sqrt(sum / samples.length);
  return rms === 0 ? -Infinity : 20 * Math.log10(rms);
}

export function isTooNoisy(dbfs: number): boolean {
  return dbfs > NOISE_DBFS_THRESHOLD;
}

export function isSilent(dbfs: number): boolean {
  return dbfs < SILENCE_DBFS;
}
