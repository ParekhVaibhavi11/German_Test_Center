import React, { useState, useRef, useEffect } from 'react';
import { Highlighter, FilePenLine, X, Eraser } from 'lucide-react';

// Get exact string index based on DOM selection
function getAbsoluteOffset(container, node, offset) {
  let absoluteOffset = 0;
  const walk = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null, false);
  let currentNode = walk.nextNode();
  while (currentNode) {
    if (currentNode === node) {
      return absoluteOffset + offset;
    }
    absoluteOffset += currentNode.nodeValue.length;
    currentNode = walk.nextNode();
  }
  return absoluteOffset + offset;
}

export default function PassageHighlighter({
  text,
  highlights = [],
  onHighlightsChange,
  autoShowOnSelect = false,
}) {
  const containerRef = useRef(null);
  const [menu, setMenu] = useState(null); // { x, y, start, end, existingId }
  const [noteModal, setNoteModal] = useState(null); // { id, start, end, text }
  const [hoveredNote, setHoveredNote] = useState(null); // { x, y, text }

  // Close menus when clicking outside
  useEffect(() => {
    const handleClick = () => setMenu(null);
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, []);

  const handleContextMenu = (e) => {
    e.preventDefault();
    setMenu(null);

    // Check if we clicked on an existing highlight
    let target = e.target;
    if (target.tagName === 'MARK') {
      const id = target.getAttribute('data-id');
      if (id) {
        setMenu({
          x: e.clientX,
          y: e.clientY,
          existingId: id,
        });
        return;
      }
    }

    // Otherwise, check for new text selection
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;

    // Ensure selection is inside our container
    if (!containerRef.current.contains(selection.anchorNode)) return;

    let start = getAbsoluteOffset(
      containerRef.current,
      selection.anchorNode,
      selection.anchorOffset
    );
    let end = getAbsoluteOffset(containerRef.current, selection.focusNode, selection.focusOffset);

    if (start > end) {
      const temp = start;
      start = end;
      end = temp;
    }

    // Don't allow empty or invalid selections
    if (start === end) return;

    setMenu({
      x: e.clientX,
      y: e.clientY,
      start,
      end,
    });
  };

  const handleMouseUp = (e) => {
    if (!autoShowOnSelect) return;

    const selection = window.getSelection();
    if (!selection || selection.isCollapsed) return;
    if (!containerRef.current.contains(selection.anchorNode)) return;

    let start = getAbsoluteOffset(
      containerRef.current,
      selection.anchorNode,
      selection.anchorOffset
    );
    let end = getAbsoluteOffset(containerRef.current, selection.focusNode, selection.focusOffset);

    if (start > end) {
      const temp = start;
      start = end;
      end = temp;
    }

    if (start === end) return;

    const menuPosition = { x: e.clientX, y: e.clientY };

    // The mouseup that ends a selection is immediately followed by a native
    // 'click' event, which the outside-click listener below would use to
    // close this menu right after it opens. Deferring past that click lets
    // the menu survive it.
    setTimeout(() => {
      setMenu({ ...menuPosition, start, end });
    }, 0);
  };

  const addHighlight = (withNote = false) => {
    if (!menu || menu.existingId) return;

    const newId = Date.now().toString();
    const newHighlights = [
      ...highlights,
      {
        id: newId,
        start: menu.start,
        end: menu.end,
        note: '',
      },
    ];

    onHighlightsChange(newHighlights);

    if (withNote) {
      setNoteModal({ id: newId, text: '' });
    }

    setMenu(null);
    window.getSelection().removeAllRanges();
  };

  const removeHighlight = () => {
    if (!menu || !menu.existingId) return;
    onHighlightsChange(highlights.filter((h) => h.id !== menu.existingId));
    setMenu(null);
  };

  const editNote = () => {
    if (!menu || !menu.existingId) return;
    const h = highlights.find((h) => h.id === menu.existingId);
    if (h) {
      setNoteModal({ id: h.id, text: h.note || '' });
    }
    setMenu(null);
  };

  const saveNote = (id, noteText) => {
    onHighlightsChange(highlights.map((h) => (h.id === id ? { ...h, note: noteText } : h)));
    setNoteModal(null);
  };

  const handleMarkEnter = (e, note) => {
    if (!note) return;
    const rect = e.target.getBoundingClientRect();
    setHoveredNote({
      text: note,
      x: rect.left + rect.width / 2,
      y: rect.top - 10,
    });
  };

  const handleMarkLeave = () => {
    setHoveredNote(null);
  };

  // Render the text with highlights
  const renderText = () => {
    if (!highlights || highlights.length === 0) {
      return text;
    }

    // Sort by start index
    const sorted = highlights.toSorted((a, b) => a.start - b.start);

    const chunks = [];
    let currentIndex = 0;

    sorted.forEach((h) => {
      // Ignore overlapping highlights to prevent crashes
      if (h.start < currentIndex) return;

      // Add normal text before the highlight
      if (h.start > currentIndex) {
        chunks.push(
          <span key={`text-${currentIndex}`}>{text.substring(currentIndex, h.start)}</span>
        );
      }

      // Add the highlight
      chunks.push(
        <mark
          key={`mark-${h.id}`}
          data-id={h.id}
          className={h.note ? 'has-note' : ''}
          onMouseEnter={(e) => handleMarkEnter(e, h.note)}
          onMouseLeave={handleMarkLeave}
        >
          {text.substring(h.start, h.end)}
        </mark>
      );

      currentIndex = h.end;
    });

    // Add remaining text
    if (currentIndex < text.length) {
      chunks.push(<span key={`text-${currentIndex}`}>{text.substring(currentIndex)}</span>);
    }

    return chunks;
  };

  return (
    <div className="passage-highlighter-wrapper">
      <div
        className="passage-text"
        style={{ whiteSpace: 'pre-wrap' }}
        ref={containerRef}
        onContextMenu={handleContextMenu}
        onMouseUp={handleMouseUp}
      >
        {renderText()}
      </div>

      {/* Custom Context Menu */}
      {menu && (
        <div
          className="custom-context-menu"
          style={{ top: menu.y, left: menu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          {menu.existingId ? (
            <>
              <button type="button" onClick={editNote}>
                <FilePenLine size={16} /> Edit Note
              </button>
              <button type="button" onClick={removeHighlight} className="danger-text">
                <Eraser size={16} /> Clear
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => addHighlight(false)}>
                <Highlighter size={16} /> Highlight
              </button>
              <button type="button" onClick={() => addHighlight(true)}>
                <FilePenLine size={16} /> Notes
              </button>
            </>
          )}
        </div>
      )}

      {/* Note Editor Modal */}
      {noteModal && (
        <div className="note-editor-overlay">
          <div className="note-editor-card">
            <div className="note-header">
              <h3>Exam Note</h3>
              <button
                type="button"
                aria-label="Close Note"
                onClick={() => setNoteModal(null)}
                className="icon-btn"
              >
                <X size={20} />
              </button>
            </div>
            <textarea
              value={noteModal.text}
              onChange={(e) => setNoteModal({ ...noteModal, text: e.target.value })}
              placeholder="Type your notes here..."
            />
            <div className="note-actions">
              <button
                type="button"
                className="primary-button"
                onClick={() => saveNote(noteModal.id, noteModal.text)}
              >
                Save Note
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hover Tooltip for Notes */}
      {hoveredNote && (
        <div className="hover-note-tooltip" style={{ top: hoveredNote.y, left: hoveredNote.x }}>
          {hoveredNote.text}
        </div>
      )}
    </div>
  );
}
