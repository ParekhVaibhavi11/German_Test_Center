import React, { useState } from 'react';
import PassageHighlighter from '../highlight/PassageHighlighter.jsx';

function AnnotatedText({ text }) {
  const [highlights, setHighlights] = useState([]);
  return (
    <PassageHighlighter
      text={text}
      highlights={highlights}
      onHighlightsChange={setHighlights}
      autoShowOnSelect
    />
  );
}
import { GuidanceBanner } from '../banners/GuidanceBanner.jsx';

export function hasInputBlanks(section) {
  if (!section || !Array.isArray(section.blocks)) return false;
  return section.blocks.some((b) => {
    if (b.type === 'textInput' || b.type === 'multiTextInput') {
      const isWholeSentence =
        section.title?.includes('Teil B') ||
        section.instruction?.toLowerCase()?.includes('ganzen sätzen');
      return !isWholeSentence;
    }
    return false;
  });
}

export function SectionMeta({ section, showGuidance = true, reading = false }) {
  const isInputBlanksSection = hasInputBlanks(section);
  const instruction = section.instruction || (section.documents ? section.passage : null);
  const heading = section.passageTitle || section.title;
  const label = section.title !== heading ? section.title : section.source;
  const passageText = !section.documents && section.passage ? section.passage : null;
  const displayPassageText =
    passageText && passageText.trim() !== instruction?.trim() ? passageText : null;

  return (
    <>
      {label &&
        label !== heading &&
        !heading?.startsWith(`${label}:`) &&
        !/\.(png|pdf|jpe?g)$/i.test(label) && <p className="panel-kicker">{label}</p>}
      {heading && <h2>{heading}</h2>}
      {instruction && <div className="instruction-box german-instruction">{instruction}</div>}
      {showGuidance && isInputBlanksSection && <GuidanceBanner section={section} />}
      {section.image && (
        <figure className="question-media-figure">
          <img src={section.image} alt={section.passageTitle || section.title} draggable="false" />
          {section.additionalImage && (
            <img
              src={section.additionalImage}
              alt={section.passageTitle || section.title}
              draggable="false"
            />
          )}
        </figure>
      )}
      {displayPassageText && (
        <article className="reading-document">
          <div className="reading-document-text">
            <AnnotatedText key={displayPassageText} text={displayPassageText} />
          </div>
        </article>
      )}
      {section.documents?.map((document) => (
        <article className="reading-document" key={document.title}>
          {(!reading ||
            section.documents.length > 1 ||
            document.kind ||
            document.title !== heading) && (
            <div className="reading-document-head">
              <span>{document.title}</span>
              <small>{document.kind}</small>
            </div>
          )}
          <div className="reading-document-text">
            <AnnotatedText key={document.text} text={document.text || ''} />
          </div>
        </article>
      ))}
    </>
  );
}
