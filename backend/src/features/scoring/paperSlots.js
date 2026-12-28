/**
 * Extract question slots from a question block or writing task.
 */
export function blockSlots(block) {
  if (!block || typeof block !== 'object') return [];
  if (String(block.type || '').startsWith('example')) return [];

  const slots = [];
  const pushQ = (node, extra = {}) => {
    if (node && node.q !== undefined && node.q !== null) {
      slots.push({ q: String(node.q), ...extra });
    }
  };

  if (block.type === 'sentenceGaps') {
    for (const sentence of block.sentences || []) {
      for (const seg of sentence?.segments || []) {
        pushQ(seg, { kind: 'text' });
      }
    }
    return slots;
  }

  if (block.type === 'imageOrderingDrop') {
    for (const slot of block.slots || []) pushQ(slot, { kind: 'text' });
    for (const img of block.images || []) pushQ(img, { kind: 'text' });
    return slots;
  }

  if (block.type === 'imageDialogueRow') {
    for (const row of block.rows || []) {
      for (const line of row?.lines || []) pushQ(line, { kind: 'text' });
    }
    return slots;
  }

  if (block.type === 'conversationOrdering') {
    const items = block.items || [];
    if (items.some((item) => item?.q != null)) {
      const group = {
        size: items.length,
        examplePositions: items.filter((item) => item?.example).map((item) => String(item.position)),
      };
      for (const item of items) pushQ(item, { kind: 'ordering', group });
    } else if (block.q != null) {
      pushQ(block, { kind: 'sequence', itemIds: items.map((item) => item?.id) });
    }
    return slots;
  }

  if (block.type === 'dialogueWordBank') {
    const group = { options: block.wordBank || [] };
    for (const line of block.lines || []) pushQ(line, { kind: 'wordBank', group });
    return slots;
  }

  if (block.type === 'matching') {
    const group = { options: (block.rightItems || []).map((item) => item?.id) };
    for (const item of block.leftItems || []) pushQ(item, { kind: 'matching', group });
    return slots;
  }

  if (block.type === 'crossword') {
    for (const entry of block.entries || []) pushQ(entry, { kind: 'text' });
    return slots;
  }

  if (block.type === 'choice' || block.type === 'imageChoice') {
    const options = Object.keys(block.options || {});
    const optionValues = Object.values(block.options || {})
      .map((val) => (typeof val === 'string' ? val : val?.text || val?.label))
      .filter(Boolean);
    pushQ(block, { kind: 'choice', options: [...options, ...optionValues], strictOptions: options });
    return slots;
  }

  if (block.type === 'sourceChoice') {
    const options = Object.keys(block.sources || {});
    pushQ(block, { kind: 'choice', options, strictOptions: options });
    return slots;
  }

  if (block.type === 'noticeChoice') {
    const options = ['richtig', 'falsch'];
    pushQ(block, { kind: 'choice', options, strictOptions: options });
    return slots;
  }

  pushQ(block, { kind: 'text' });
  for (const item of block.items || []) pushQ(item, { kind: 'text' });
  for (const item of block.questions || []) pushQ(item, { kind: 'text' });
  return slots;
}
