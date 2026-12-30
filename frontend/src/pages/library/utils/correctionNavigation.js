const KIND_LABELS = {
  choice: 'Multiple Choice',
  imageChoice: 'Image Choice',
  sourceChoice: 'Source Choice',
  noticeChoice: 'Richtig / Falsch',
  textInput: 'Text Input',
  multiTextInput: 'Multi Text Input',
  imageGridInputs: 'Image Grid Input',
  noteCompletion: 'Note Completion',
  sentenceGaps: 'Sentence Gaps',
  imageOrderingDrop: 'Image Ordering',
  imageDialogueRow: 'Image Dialogue',
  conversationOrdering: 'Conversation Ordering',
  sequence: 'Dialogue Sequence',
  dialogueWordBank: 'Dialogue Word Bank',
  matching: 'Matching',
  crossword: 'Crossword',
  wordSearch: 'Word Search',
  writingTask: 'Writing Task',
};

function compareQuestionIds(a, b) {
  const numA = Number(a);
  const numB = Number(b);
  if (Number.isFinite(numA) && Number.isFinite(numB) && numA !== numB) {
    return numA - numB;
  }
  return String(a).localeCompare(String(b), undefined, { numeric: true });
}

function getPromptText(node, fallbackBlock) {
  return (
    node?.prompt ||
    node?.question ||
    node?.text ||
    node?.label ||
    node?.title ||
    node?.clue ||
    fallbackBlock?.prompt ||
    fallbackBlock?.question ||
    fallbackBlock?.instruction ||
    fallbackBlock?.title ||
    ''
  );
}

/**
 * Extract ordered parts/sections for a module.
 */
export function extractModuleParts(moduleName, moduleData) {
  if (!moduleData) return [];

  if (moduleName === 'writing') {
    const tasks = Array.isArray(moduleData.tasks)
      ? moduleData.tasks
      : Array.isArray(moduleData)
        ? moduleData
        : [];
    return tasks.map((task, idx) => ({
      index: idx,
      id: task?.id || `task-${idx + 1}`,
      label: `Task ${idx + 1}`,
      title: task?.title || task?.formTitle || `Task ${idx + 1}`,
      isWriting: true,
      task,
      blocks: [],
    }));
  }

  if (Array.isArray(moduleData.sections)) {
    return moduleData.sections.map((section, idx) => ({
      index: idx,
      id: section?.id || `part-${idx + 1}`,
      label: `Part ${idx + 1}`,
      title: section?.title || section?.subtitle || `Part ${idx + 1}`,
      isWriting: false,
      section,
      blocks: Array.isArray(section?.blocks) ? section.blocks : [],
    }));
  }

  const flat = Array.isArray(moduleData.questions)
    ? moduleData.questions
    : Array.isArray(moduleData)
      ? moduleData
      : [];
  if (!flat.length) return [];

  return [
    {
      index: 0,
      id: 'part-1',
      label: 'Part 1',
      title: 'Questions',
      isWriting: false,
      section: { title: 'Questions', blocks: flat },
      blocks: flat,
    },
  ];
}

/**
 * Extract all gradable question slots from a part in display/numeric order.
 */
export function extractPartQuestions(part, answersData = {}) {
  if (!part) return [];
  if (part.isWriting) {
    const task = part.task || {};
    const qId = String(task.id || `task-${part.index + 1}`);
    return [
      {
        q: qId,
        blockType: 'writingTask',
        kindLabel: KIND_LABELS.writingTask,
        prompt: task.prompt || task.instruction || task.title || '',
        block: task,
        item: task,
        answerEntry: null,
        isWriting: true,
      },
    ];
  }

  const answerMap = answersData?.answers || answersData || {};
  const wordSearchConfig = answersData?.wordSearch || null;
  const slots = [];
  const seen = new Set();

  const pushSlot = (qRaw, block, item, typeOverride) => {
    if (qRaw === undefined || qRaw === null) return;
    const q = String(qRaw);
    if (seen.has(q)) return;
    seen.add(q);
    const blockType = typeOverride || String(block?.type || 'textInput');
    slots.push({
      q,
      blockType,
      kindLabel: KIND_LABELS[blockType] || blockType,
      prompt: getPromptText(item, block),
      block,
      item: item || block,
      answerEntry: answerMap[q] ?? null,
      isWriting: false,
    });
  };

  for (const block of part.blocks || []) {
    if (!block || typeof block !== 'object') continue;
    const type = String(block.type || '');
    if (type.startsWith('example')) continue;

    if (type === 'sentenceGaps') {
      for (const sentence of block.sentences || []) {
        for (const seg of sentence?.segments || []) {
          if (seg?.example) continue;
          pushSlot(seg?.q, block, seg, 'sentenceGaps');
        }
      }
      continue;
    }

    if (type === 'imageOrderingDrop') {
      for (const slot of block.slots || []) {
        if (!slot?.example) pushSlot(slot?.q, block, slot, 'imageOrderingDrop');
      }
      for (const img of block.images || []) {
        if (!img?.example) pushSlot(img?.q, block, img, 'imageOrderingDrop');
      }
      continue;
    }

    if (type === 'imageDialogueRow') {
      for (const row of block.rows || []) {
        for (const line of row?.lines || []) {
          if (!line?.example) pushSlot(line?.q, block, line, 'imageDialogueRow');
        }
      }
      continue;
    }

    if (type === 'conversationOrdering') {
      const items = block.items || [];
      if (items.some((item) => item?.q != null)) {
        for (const item of items) {
          if (!item?.example) pushSlot(item?.q, block, item, 'conversationOrdering');
        }
      } else if (block.q != null) {
        pushSlot(block.q, block, block, 'sequence');
      }
      continue;
    }

    if (type === 'dialogueWordBank') {
      for (const line of block.lines || []) {
        if (!line?.example) pushSlot(line?.q, block, line, 'dialogueWordBank');
      }
      continue;
    }

    if (type === 'matching') {
      for (const item of block.leftItems || []) {
        if (!item?.example) pushSlot(item?.q, block, item, 'matching');
      }
      continue;
    }

    if (type === 'crossword') {
      for (const entry of block.entries || []) {
        if (!entry?.example) pushSlot(entry?.q, block, entry, 'crossword');
      }
      continue;
    }

    if (type === 'wordSearch') {
      const qId = block.q ?? wordSearchConfig?.question;
      pushSlot(qId, block, block, 'wordSearch');
      continue;
    }

    if (block.q != null && !block.example) {
      pushSlot(block.q, block, block, type || 'textInput');
    }
    for (const item of block.items || []) {
      if (!item?.example) pushSlot(item?.q, block, item, type || 'textInput');
    }
  }

  return slots.sort((a, b) => compareQuestionIds(a.q, b.q));
}
