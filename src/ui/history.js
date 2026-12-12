export class History {
  constructor(initial, clone = structuredClone) {
    this.items = [initial];
    this.index = 0;
    this.clone = clone;
  }
  push(value) {
    if (JSON.stringify(this.items[this.index]) === JSON.stringify(value))
      return;
    this.items.splice(this.index + 1);
    this.items.push(value);
    if (this.items.length > 25) this.items.shift();
    this.index = this.items.length - 1;
  }
  undo() {
    if (this.index > 0) return this.clone(this.items[--this.index]);
  }
  redo() {
    if (this.index < this.items.length - 1)
      return this.clone(this.items[++this.index]);
  }
  get canUndo() {
    return this.index > 0;
  }
  get canRedo() {
    return this.index < this.items.length - 1;
  }
}
