import React from 'react';
import { HelpCircle } from 'lucide-react';

export function getComputedGuidance(section, block) {
  if (section?.guidance) return section.guidance;

  const sampleBlock = block || section?.blocks?.[0];
  const type = sampleBlock?.type;

  if (type === 'conversationOrdering') {
    return {
      badge: 'Reihenfolge bestimmen / Order sequence',
      text: 'Bringen Sie die Aussagen in die richtige Reihenfolge des Gesprächs (1–15). Wählen Sie für jede Aussage die passende Nummer.',
      rule: 'Jede Zahl nur einmal vergeben',
      example: "Begrüßung: „Hallo, wie geht's?“ -> 1",
      exampleNote: 'Nur die Nummerierung zuordnen.',
    };
  }

  if (type === 'dialogueWordBank') {
    return {
      badge: 'Wortspeicher / Word Bank',
      text: 'Klicken Sie auf ein Verb aus der Liste oder ziehen Sie es per Drag-and-Drop in die passende Lücke des Dialogs.',
      rule: 'Verben in der passenden Form einsetzen',
      example: 'Lücke anklicken oder Verb z.B. „wohnen“ hineinziehen',
      exampleNote: 'Eingesetzte Wörter können durch Klick auf ✕ wieder entfernt werden.',
    };
  }

  if (type === 'choice') {
    const isTrueFalse =
      sampleBlock?.options && ('richtig' in sampleBlock.options || 'falsch' in sampleBlock.options);
    if (isTrueFalse) {
      return {
        badge: 'Richtig oder Falsch / True or False',
        text: 'Lesen Sie die Aussage und entscheiden Sie anhand des Textes, ob sie zutrifft (Richtig) oder nicht (Falsch).',
        rule: 'Wählen Sie genau eine Option aus',
        example: '(•) Richtig   ( ) Falsch',
        exampleNote: 'Klicken Sie direkt auf die entsprechende Schaltfläche.',
      };
    }
    return {
      badge: 'Einfachauswahl / Multiple Choice',
      text: 'Wählen Sie die eine richtige Antwort aus den vorgegebenen Möglichkeiten (a, b oder c).',
      rule: 'Wählen Sie genau eine Option (Single Choice)',
      example: '( ) a    (•) b    ( ) c',
      exampleNote: 'Klicken Sie auf Ihre gewünschte Antwortoption.',
    };
  }

  if (type === 'textInput') {
    const isWholeSentence =
      section?.title?.includes('Teil B') ||
      section?.instruction?.toLowerCase()?.includes('ganzen sätzen');
    if (isWholeSentence) {
      return {
        badge: 'Freie Antwort / Sentence Answer',
        text: 'Beantworten Sie die Frage mit Informationen aus dem Text. Sie können in einem ganzen Satz oder mit einem klaren Stichwort antworten.',
        rule: 'Achten Sie auf korrekte deutsche Rechtschreibung und Umlaute (ä, ö, ü, ß)',
        example: 'Frage: „Wo wohnt Peter?“ -> Antwort: Er wohnt in Berlin. (oder: In Berlin)',
        exampleNote: 'Satzzeichen am Ende sind optional und beeinträchtigen die Bewertung nicht.',
      };
    }
    return {
      badge: 'Lückentext / Fill in the blank',
      text: 'Tragen Sie nur das fehlende Wort (oder den kurzen Ausdruck) aus dem Text in das Eingabefeld ein.',
      rule: 'Geben Sie nur die gesuchte Lücke ein – nicht den gesamten Satz wiederholen',
      example: '„Maria kommt aus _____ .“ -> Eingabe: Österreich',
      exampleNote: 'Achten Sie auf Groß- und Kleinschreibung bei Nomen.',
    };
  }

  if (type === 'matching') {
    return {
      badge: 'Zuordnung / Matching',
      text: 'Ordnen Sie die passenden Elemente einander zu. Klicken Sie nacheinander auf beide Partner oder ziehen Sie sie zusammen.',
      rule: '1-zu-1 Zuordnung',
      example: 'Element A -> Passende Zuordnung 1',
    };
  }

  return null;
}

export function GuidanceBanner({ section, block }) {
  const g = section?.guidance || block?.guidance || getComputedGuidance(section, block);
  if (!g || !g.text) return null;

  const banner = (
    <div className="guidance-banner" role="region" aria-label="Anleitung zur Beantwortung">
      <div className="guidance-header">
        <span className="guidance-badge">
          <HelpCircle size={15} className="guidance-badge-icon" />
          <span>{g.badge || 'Anleitung / How to answer'}</span>
        </span>
        {g.rule && <span className="guidance-rule">{g.rule}</span>}
      </div>
      <div className="guidance-body">
        <p className="guidance-text">{g.text}</p>
        {g.example && (
          <div className="guidance-example-box">
            <span className="example-tag">Beispiel (Practice only):</span>
            <code className="example-content">{g.example}</code>
            {g.exampleNote && <span className="example-note">{g.exampleNote}</span>}
          </div>
        )}
      </div>
    </div>
  );

  if (section?.guidance || block?.guidance || !section) return banner;
  return (
    <details className="cbt-guidance">
      <summary>
        {g.badge || 'Anleitung / How to answer'}
        {g.example && ' · Beispiel'}
      </summary>
      {banner}
    </details>
  );
}
