export class SlidingWindowRateLimiter {
  private readonly timestamps = new Map<string, number[]>();

  constructor(
    private readonly maxEvents: number,
    private readonly windowMs: number
  ) {}

  allow(key: string, now: number = Date.now()): boolean {
    const cutoff = now - this.windowMs;
    const existing = this.timestamps.get(key) ?? [];
    const active = existing.filter((ts) => ts > cutoff);

    if (active.length >= this.maxEvents) {
      this.timestamps.set(key, active);
      return false;
    }

    active.push(now);
    this.timestamps.set(key, active);
    return true;
  }

  prune(now: number = Date.now()): void {
    const cutoff = now - this.windowMs;
    for (const [key, list] of this.timestamps.entries()) {
      const active = list.filter((ts) => ts > cutoff);
      if (active.length === 0) {
        this.timestamps.delete(key);
      } else {
        this.timestamps.set(key, active);
      }
    }
  }
}
