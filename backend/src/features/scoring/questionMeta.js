function cleanText(val) {
  if (val === null || val === undefined) return '';
  return String(val).replace(/\s+/g, ' ').trim();
}

function joinParts(...parts) {
  return parts.map(cleanText).filter(Boolean).join(' ');
}

function truncateText(text, max = 180) {
  const clean = cleanText(text);
  if (!clean || clean.length <= max) return clean;
  return `${clean.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Extract per-question display prompt and section title from a module's JSON.
 */
export function extractQuestionMeta(data) {
  const meta = {};
  const setMeta = (q, questionText, section) => {
    if (q === undefined || q === null) return;
    const key = String(q);
    const existing = meta[key];
    const nextText = truncateText(questionText);
    const nextSection = cleanText(section);
    if (!existing) {
      meta[key] = { questionText: nextText, section: nextSection };
    } else if (!existing.questionText && nextText) {
      meta[key] = { questionText: nextText, section: existing.section || nextSection };
    }
  };

  for (const [sectionIndex, section] of (data?.sections || []).entries()) {
    const sectionTitle = cleanText(section?.title || section?.subtitle || `Section ${sectionIndex + 1}`);
    for (const block of section?.blocks || []) {
      if (!block || typeof block !== 'object') continue;
      const type = String(block.type || '');
      if (type.startsWith('example')) continue;

      const blockFallback =
        block.prompt ||
        block.question ||
        block.text ||
        block.noticeTitle ||
        block.title ||
        block.instruction ||
        '';

      if (type === 'sentenceGaps') {
        for (const sentence of block.sentences || []) {
          const preview = (sentence?.segments || [])
            .map((seg) => (seg?.q != null ? `[${seg.q}]` : cleanText(seg?.text || seg)))
            .join(' ');
          for (const seg of sentence?.segments || []) {
            if (seg?.q != null) setMeta(seg.q, preview || blockFallback, sectionTitle);
          }
        }
        continue;
      }

      if (type === 'imageOrderingDrop') {
        for (const slot of block.slots || []) {
          if (slot?.q != null) setMeta(slot.q, slot.label || blockFallback, sectionTitle);
        }
        for (const img of block.images || []) {
          if (img?.q != null) setMeta(img.q, img.label || blockFallback, sectionTitle);
        }
        continue;
      }

      if (type === 'imageDialogueRow') {
        for (const row of block.rows || []) {
          for (const line of row?.lines || []) {
            if (line?.q != null) {
              setMeta(line.q, joinParts(line.speaker ? `${line.speaker}:` : '', line.text, row.title, blockFallback), sectionTitle);
            }
          }
        }
        continue;
      }

      if (type === 'conversationOrdering') {
        const items = block.items || [];
        if (items.some((item) => item?.q != null)) {
          for (const item of items) {
            if (item?.q != null) setMeta(item.q, item.text || item.prompt || blockFallback, sectionTitle);
          }
        } else if (block.q != null) {
          setMeta(block.q, blockFallback || `Order ${items.length} dialogue lines`, sectionTitle);
        }
        continue;
      }

      if (type === 'dialogueWordBank') {
        for (const line of block.lines || []) {
          if (line?.q != null) {
            setMeta(
              line.q,
              joinParts(line.speaker ? `${line.speaker}:` : '', line.before, `[${line.q}]`, line.after) || blockFallback,
              sectionTitle
            );
          }
        }
        continue;
      }

      if (type === 'matching') {
        for (const item of block.leftItems || []) {
          if (item?.q != null) setMeta(item.q, item.text || item.prompt || item.label || blockFallback, sectionTitle);
        }
        continue;
      }

      if (type === 'crossword') {
        for (const entry of block.entries || []) {
          if (entry?.q != null) setMeta(entry.q, entry.clue || entry.label || blockFallback, sectionTitle);
        }
        continue;
      }

      if (block.q != null) {
        setMeta(block.q, blockFallback, sectionTitle);
      }
      for (const item of block.items || []) {
        if (item?.q != null) {
          setMeta(item.q, item.prompt || item.question || item.text || item.label || blockFallback, sectionTitle);
        }
      }
      for (const item of block.questions || []) {
        if (item?.q != null) {
          setMeta(item.q, item.prompt || item.question || item.text || item.label || blockFallback, sectionTitle);
        }
      }
    }
  }

  for (const task of data?.tasks || []) {
    const sectionTitle = cleanText(task?.title || task?.id || 'Writing');
    for (const row of task?.rows || []) {
      if (row?.q != null) setMeta(row.q, row.label || row.prompt || sectionTitle, sectionTitle);
    }
    for (const item of task?.items || []) {
      if (item?.q != null) setMeta(item.q, item.prompt || item.label || item.text || sectionTitle, sectionTitle);
    }
  }

  return meta;
}
