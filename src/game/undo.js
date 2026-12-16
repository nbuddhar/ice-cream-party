// Multi-step undo: a stack of snapshots of the creation state.
export class UndoStack {
  constructor(limit = 60) {
    this.limit = limit;
    this.stack = [];
  }
  push(state) {
    this.stack.push(JSON.stringify(state));
    if (this.stack.length > this.limit) this.stack.shift();
  }
  pop() {
    const s = this.stack.pop();
    return s ? JSON.parse(s) : null;
  }
  get canUndo() { return this.stack.length > 0; }
  clear() { this.stack = []; }
}
