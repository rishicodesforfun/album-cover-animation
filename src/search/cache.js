import { config } from "./config.js";
export class QueryCache {
  entries = new Map();
  get(key) {
    const item = this.entries.get(key);
    if (item) {
      this.entries.delete(key);
      this.entries.set(key, item);
    }
    return item;
  }
  set(key, item) {
    this.entries.delete(key);
    this.entries.set(key, item);
    if (this.entries.size > config.CACHE_SIZE)
      this.entries.delete(this.entries.keys().next().value);
    return item;
  }
  prefix(key) {
    let best = "";
    for (const value of this.entries.keys()) {
      if (key.startsWith(value) && value.length > best.length) best = value;
    }
    return this.get(best) ?? [];
  }
}
