export function applyCorrectionToEntry(originalEntry, correctionJson) {
  if (!correctionJson) return originalEntry;
  const value =
    correctionJson?.updatedAnswer ??
    correctionJson?.answer ??
    correctionJson?.correctAnswer ??
    correctionJson;
  const weighted =
    originalEntry && typeof originalEntry === 'object' && !Array.isArray(originalEntry);
  if (weighted && (Array.isArray(value) || typeof value === 'string')) {
    return { ...originalEntry, acceptedAnswers: [].concat(value) };
  }
  if (weighted && value && typeof value === 'object') {
    return { ...originalEntry, ...value };
  }
  return value;
}

export function getAcceptedList(entry) {
  if (entry === null || entry === undefined) return [];
  if (typeof entry === 'string' || typeof entry === 'number') {
    const str = String(entry).trim();
    return str ? [str] : [];
  }
  if (Array.isArray(entry)) {
    return entry.map((v) => String(v ?? '').trim()).filter(Boolean);
  }
  if (typeof entry === 'object' && Array.isArray(entry.acceptedAnswers)) {
    return entry.acceptedAnswers.map((v) => String(v ?? '').trim()).filter(Boolean);
  }
  return [];
}

export function getEditorMode(blockType, entry) {
  if (blockType === 'wordSearch') return 'wordSearch';
  if (blockType === 'writingTask') return 'writing';
  if (blockType === 'sequence' || (entry && typeof entry === 'object' && Array.isArray(entry.correctOrder))) {
    return 'sequence';
  }
  if (entry && typeof entry === 'object' && Array.isArray(entry.parts)) {
    return 'parts';
  }
  if (['choice', 'imageChoice', 'sourceChoice', 'noticeChoice'].includes(blockType)) {
    return 'choice';
  }
  if (blockType === 'conversationOrdering') return 'ordering';
  if (blockType === 'matching') return 'matching';
  if (blockType === 'dialogueWordBank') return 'wordBank';
  return 'textVariants';
}

export function extractChoiceOptions(block) {
  if (!block || typeof block !== 'object') return [];
  if (block.type === 'noticeChoice') {
    return [
      { key: 'richtig', label: 'Richtig' },
      { key: 'falsch', label: 'Falsch' },
    ];
  }
  if (block.type === 'sourceChoice') {
    const opts = Object.entries(block.sources || {}).map(([key, val]) => ({
      key,
      label: typeof val === 'string' ? val : val?.title || val?.text || val?.label || key,
    }));
    if (block.allowNoInformation) {
      opts.push({ key: '0', label: 'No information (0)' });
    }
    return opts;
  }
  if (block.type === 'choice' || block.type === 'imageChoice') {
    return Object.entries(block.options || {}).map(([key, val]) => {
      const raw = typeof val === 'string' ? val.trim() : val?.text || val?.label || '';
      const fallback = ['richtig', 'falsch', 'ja', 'nein'].includes(key.toLowerCase())
        ? key.charAt(0).toUpperCase() + key.slice(1).toLowerCase()
        : key;
      return {
        key,
        label: raw || fallback,
        image: typeof val === 'object' ? val?.image || null : null,
      };
    });
  }
  return [];
}

export function extractOrderingOptions(block) {
  const items = block?.items || [];
  const taken = new Set(
    items.filter((item) => item?.example && item?.position != null).map((item) => String(item.position))
  );
  const options = [];
  for (let i = 1; i <= items.length; i += 1) {
    const key = String(i);
    if (!taken.has(key)) {
      options.push({ key, label: `Position ${key}` });
    }
  }
  return options;
}

export function extractMatchingOptions(block) {
  return (block?.rightItems || []).map((item) => ({
    key: String(item?.id ?? ''),
    label: item?.text || item?.label || String(item?.id ?? ''),
  }));
}

export function extractWordBankOptions(block) {
  return (block?.wordBank || []).map((item) => {
    const key = typeof item === 'string' ? item : String(item?.id ?? item?.text ?? item?.label ?? '');
    const label = typeof item === 'string' ? item : item?.text || item?.label || key;
    return { key, label };
  });
}

export function entryToEditorState(blockType, entry) {
  const mode = getEditorMode(blockType, entry);
  if (mode === 'sequence') {
    return {
      mode,
      order: Array.isArray(entry?.correctOrder) ? [...entry.correctOrder] : [],
    };
  }
  if (mode === 'parts') {
    const parts = Array.isArray(entry?.parts) ? entry.parts : [];
    return {
      mode,
      parts: parts.map((part) => {
        const list = getAcceptedList(part);
        return list.length ? list : [''];
      }),
    };
  }
  if (mode === 'choice') {
    const list = getAcceptedList(entry);
    return {
      mode,
      selectedKeys: list,
      multi: list.length > 1,
    };
  }
  if (mode === 'ordering' || mode === 'matching' || mode === 'wordBank') {
    const list = getAcceptedList(entry);
    return {
      mode,
      selectedKey: list[0] || '',
    };
  }
  const variants = getAcceptedList(entry);
  return {
    mode,
    variants: variants.length ? variants : [''],
  };
}

export function editorStateToCorrectionPayload(blockType, originalEntry, state) {
  const weighted =
    originalEntry && typeof originalEntry === 'object' && !Array.isArray(originalEntry);
  const marks = weighted && originalEntry.marks != null ? { marks: originalEntry.marks } : {};

  if (state.mode === 'sequence') {
    return { ...marks, correctOrder: [...(state.order || [])] };
  }
  if (state.mode === 'parts') {
    const cleanedParts = (state.parts || []).map((partList) => {
      const cleaned = partList.map((v) => v.trim()).filter(Boolean);
      return cleaned.length <= 1 ? (cleaned[0] || '') : cleaned;
    });
    return { ...marks, parts: cleanedParts };
  }
  if (state.mode === 'choice') {
    const keys = (state.selectedKeys || []).map((v) => String(v).trim()).filter(Boolean);
    const value = keys.length <= 1 ? (keys[0] || '') : keys;
    return weighted ? { ...marks, acceptedAnswers: keys } : value;
  }
  if (state.mode === 'ordering' || state.mode === 'matching' || state.mode === 'wordBank') {
    const key = String(state.selectedKey || '').trim();
    return weighted ? { ...marks, acceptedAnswers: key ? [key] : [] } : key;
  }

  const variants = (state.variants || []).map((v) => v.trim()).filter(Boolean);
  if (weighted) {
    return { ...marks, acceptedAnswers: variants };
  }
  return variants.length <= 1 ? (variants[0] || '') : variants;
}

export function formatAnswerSummary(entry) {
  if (entry === null || entry === undefined || entry === '') return '—';
  if (typeof entry === 'string' || typeof entry === 'number') return String(entry);
  if (Array.isArray(entry)) return entry.join(' / ');
  if (Array.isArray(entry.correctOrder)) return entry.correctOrder.join(' → ');
  if (Array.isArray(entry.parts)) {
    return entry.parts
      .map((part) => {
        const list = getAcceptedList(part);
        return list.join(' / ') || '—';
      })
      .join(' | ');
  }
  if (Array.isArray(entry.acceptedAnswers)) return entry.acceptedAnswers.join(' / ');
  return JSON.stringify(entry);
}

export function entryToPreviewValue(entry) {
  if (entry === null || entry === undefined) return '';
  if (typeof entry === 'string' || typeof entry === 'number') return String(entry);
  if (Array.isArray(entry)) return entry[0] ?? '';
  if (Array.isArray(entry.correctOrder)) return entry.correctOrder;
  if (Array.isArray(entry.parts)) {
    return entry.parts.map((part) => getAcceptedList(part)[0] || '');
  }
  if (Array.isArray(entry.acceptedAnswers)) return entry.acceptedAnswers[0] ?? '';
  return '';
}

export function buildPreviewAnswersMap(partQuestions, activeQuestionId, draftEntry) {
  const map = {};
  for (const slot of partQuestions || []) {
    const entry = slot.q === activeQuestionId && draftEntry !== undefined ? draftEntry : slot.answerEntry;
    map[slot.q] = entryToPreviewValue(entry);
  }
  return map;
}

export function validateEditorState(editorState) {
  if (!editorState) return 'No answer editor state.';
  if (editorState.mode === 'wordSearch') {
    return 'Word Search answers cannot be overridden per question.';
  }
  if (editorState.mode === 'writing') {
    return 'Writing tasks are manually evaluated.';
  }
  if (editorState.mode === 'choice') {
    const keys = (editorState.selectedKeys || []).map((v) => String(v).trim()).filter(Boolean);
    if (!keys.length) return 'Please select at least one accepted option.';
    return '';
  }
  if (
    editorState.mode === 'ordering' ||
    editorState.mode === 'matching' ||
    editorState.mode === 'wordBank'
  ) {
    if (!String(editorState.selectedKey || '').trim()) {
      return 'Please select a valid answer.';
    }
    return '';
  }
  if (editorState.mode === 'sequence') {
    if (!Array.isArray(editorState.order) || !editorState.order.length) {
      return 'Dialogue sequence cannot be empty.';
    }
    return '';
  }
  if (editorState.mode === 'parts') {
    const parts = editorState.parts || [];
    if (!parts.length || parts.some((list) => !list.some((v) => String(v || '').trim()))) {
      return 'Each blank must have at least one non-empty accepted answer.';
    }
    return '';
  }
  const variants = (editorState.variants || []).map((v) => String(v || '').trim()).filter(Boolean);
  if (!variants.length) {
    return 'Please enter at least one non-empty accepted answer.';
  }
  return '';
}
