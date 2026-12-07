export class Trie {
  constructor() {
    this.root = { children: new Map(), items: new Set() };
  }

  insert(text, item) {
    if (!text) return;
    const normalized = String(text).trim().toLowerCase();
    let node = this.root;
    for (const ch of normalized) {
      if (!node.children.has(ch)) {
        node.children.set(ch, { children: new Map(), items: new Set() });
      }
      node = node.children.get(ch);
      node.items.add(item);
    }
  }

  searchPrefix(prefix) {
    const normalized = String(prefix || '').trim().toLowerCase();
    if (!normalized) return null;
    let node = this.root;
    for (const ch of normalized) {
      if (!node.children.has(ch)) return [];
      node = node.children.get(ch);
    }
    return Array.from(node.items);
  }
}
