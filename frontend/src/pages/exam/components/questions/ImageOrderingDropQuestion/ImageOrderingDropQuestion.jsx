import React, { useState } from 'react';

export function ImageOrderingDropQuestion({ block, answers = {}, setAnswer = () => {} }) {
  const images = block.images || [];
  const slots = block.slots || [];
  const slotColumns = block.slotColumns || block.columns;
  const [selectedImgId, setSelectedImgId] = useState(null);
  const [dragOverSlot, setDragOverSlot] = useState(null);

  const isSlotQuestionMode = slots.some((s) => s.q != null);

  const slotAssignments = {};
  const assignedImageIds = new Set();

  if (isSlotQuestionMode) {
    slots.forEach((slot) => {
      const val = answers[slot.q];
      if (val) {
        const foundImg = images.find((im) => String(im.value || im.id) === String(val));
        if (foundImg) {
          slotAssignments[String(slot.value)] = foundImg;
          assignedImageIds.add(foundImg.id);
        }
      }
    });
  } else {
    images.forEach((img) => {
      const val = answers[img.q];
      if (val) {
        slotAssignments[String(val)] = img;
        assignedImageIds.add(img.id);
      }
    });
  }

  const handleDragStart = (e, imgId) => {
    e.dataTransfer.setData('text/plain', imgId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const assignImageToSlot = (imgId, slotValue) => {
    const targetImg = images.find((im) => im.id === imgId);
    if (!targetImg) return;

    if (isSlotQuestionMode) {
      const targetSlot = slots.find((s) => String(s.value) === String(slotValue));
      if (!targetSlot) return;

      slots.forEach((s) => {
        if (String(answers[s.q]) === String(targetImg.value || targetImg.id)) {
          setAnswer(s.q, '');
        }
      });

      setAnswer(targetSlot.q, String(targetImg.value || targetImg.id));
    } else {
      const currentOccupant = slotAssignments[slotValue];
      if (currentOccupant && currentOccupant.id !== imgId) {
        setAnswer(currentOccupant.q, '');
      }
      setAnswer(targetImg.q, String(slotValue));
    }

    setSelectedImgId(null);
    setDragOverSlot(null);
  };

  const removeImageFromSlot = (slotValue, occupantImg) => {
    if (isSlotQuestionMode) {
      const targetSlot = slots.find((s) => String(s.value) === String(slotValue));
      if (targetSlot) {
        setAnswer(targetSlot.q, '');
      }
    } else if (occupantImg) {
      setAnswer(occupantImg.q, '');
    }
    if (occupantImg && selectedImgId === occupantImg.id) setSelectedImgId(null);
  };

  const handleDrop = (e, slotValue) => {
    e.preventDefault();
    setDragOverSlot(null);
    const imgId = e.dataTransfer.getData('text/plain');
    if (imgId) {
      assignImageToSlot(imgId, slotValue);
    }
  };

  const handleSlotClick = (slotValue) => {
    if (selectedImgId) {
      assignImageToSlot(selectedImgId, slotValue);
    }
  };

  const handleImageClick = (img) => {
    if (assignedImageIds.has(img.id)) return;
    setSelectedImgId((prev) => (prev === img.id ? null : img.id));
  };

  return (
    <div className="image-ordering-drop-container">
      {block.instruction && (
        <div className="instruction-box german-instruction">
          {block.instruction}
        </div>
      )}

      <div className="image-pool-section">
        <div className="image-pool-header">
          <span className="image-pool-title">
            {block.poolTitle || 'Bilder (Klicken oder Ziehen):'}
          </span>
          {selectedImgId && (
            <span className="image-pool-selected-hint">
              Ausgewählt:{' '}
              <strong>
                {images.find((im) => im.id === selectedImgId)?.label ||
                  `Bild ${selectedImgId.toUpperCase()}`}
              </strong>{' '}
              – Klicke auf ein Zielfeld unten
            </span>
          )}
        </div>
        <div
          className="image-pool-grid"
          style={
            block.columns ? { gridTemplateColumns: `repeat(${block.columns}, 1fr)` } : undefined
          }
        >
          {images.map((img) => {
            const isAssigned = assignedImageIds.has(img.id);
            const isSelected = selectedImgId === img.id;
            return (
              <button
                key={img.id}
                type="button"
                id={img.q != null ? `q-${img.q}` : undefined}
                aria-pressed={isSelected}
                aria-disabled={isAssigned}
                className={`image-pool-card ${isAssigned ? 'assigned' : ''} ${isSelected ? 'selected' : ''}`}
                draggable={!isAssigned}
                onDragStart={(e) => !isAssigned && handleDragStart(e, img.id)}
                onClick={() => handleImageClick(img)}
              >
                <span className="image-card-badge">
                  {img.label || `Bild ${img.id.toUpperCase()}`}
                </span>
                <span className="image-card-thumb-wrap">
                  <img src={img.src} alt={img.label || `Bild ${img.id}`} draggable="false" />
                </span>
                {isAssigned && <span className="image-assigned-overlay">✓ Platziert</span>}
              </button>
            );
          })}
        </div>
      </div>

      <div className="image-slots-section">
        <div className="image-slots-header">
          <span className="image-slots-title">{block.slotsTitle || 'Übungen (Reihenfolge):'}</span>
        </div>
        <div
          className="image-slots-grid"
          style={slotColumns ? { gridTemplateColumns: `repeat(${slotColumns}, 1fr)` } : undefined}
        >
          {block.example && (
            <div className="image-slot-card has-image example-slot">
              <div className="slot-badge example-badge">
                {block.example.label || 'Beispiel: 1. der Koffer'}
              </div>
              <div className="slot-dropzone">
                <div className="slot-placed-image-wrap">
                  <img
                    src={block.example.src}
                    alt={block.example.label || 'Beispiel'}
                    draggable="false"
                  />
                  <div className="slot-placed-label">
                    {block.example.imageLabel || 'Gegenstand 1'}
                  </div>
                  <span className="example-lock-tag">Beispiel</span>
                </div>
              </div>
            </div>
          )}
          {slots.map((slot) => {
            const occupant = slotAssignments[slot.value];
            const isDragOver = dragOverSlot === slot.value;
            return (
              <div
                key={slot.value}
                className={`image-slot-card ${occupant ? 'has-image' : 'empty'} ${isDragOver ? 'drag-over' : ''} ${selectedImgId && !occupant ? 'ready-to-place' : ''}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverSlot(slot.value);
                }}
                onDragLeave={() => setDragOverSlot((curr) => (curr === slot.value ? null : curr))}
                onDrop={(e) => handleDrop(e, slot.value)}
                onClick={() => handleSlotClick(slot.value)}
                id={slot.q != null ? `q-${slot.q}` : undefined}
              >
                <button type="button" className="slot-badge" disabled={!selectedImgId}>
                  {slot.label}
                </button>
                <div className="slot-dropzone">
                  {occupant ? (
                    <div className="slot-placed-image-wrap">
                      <img src={occupant.src} alt={occupant.label} draggable="false" />
                      <div className="slot-placed-label">{occupant.label}</div>
                      <button
                        type="button"
                        className="slot-remove-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeImageFromSlot(slot.value, occupant);
                        }}
                        title="Bild entfernen"
                      >
                        ✕
                      </button>
                    </div>
                  ) : (
                    <div className="slot-empty-placeholder">
                      <span className="slot-empty-plus">+</span>
                      <span className="slot-empty-text">Hier ablegen</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
