import { config } from "./config.js";
export class RateLimit extends Error {
  constructor(hint = "rate") {
    super(hint);
    this.hint = hint;
  }
}
export class AppleLimiter {
  starts = [];
  take(kind, now = Date.now()) {
    while (this.starts.length && this.starts[0].now <= now - config.WINDOW_MS)
      this.starts.shift();
    if (this.starts.length >= config.APPLE_PER_MIN) throw new RateLimit();
    if (
      kind === "typeahead" &&
      (this.starts.length >= config.APPLE_PER_MIN - config.RESERVED_CALLS ||
        this.starts.filter((entry) => entry.kind === kind).length >=
          config.TYPEAHEAD_CAP)
    )
      throw new RateLimit("explicit");
    this.starts.push({ now, kind });
  }
}
export const limiter = new AppleLimiter();
