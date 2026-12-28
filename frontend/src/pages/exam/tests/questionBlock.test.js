import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';

const server = await createServer({
  root: fileURLToPath(new URL('../../../../', import.meta.url)),
  configFile: false,
  ssr: { noExternal: ['react'] },
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { noDiscovery: true },
  plugins: [
    {
      name: 'question-block-fixtures',
      enforce: 'pre',
      resolveId(id) {
        if (id === 'react') return '\0qb-react';
        if (id.endsWith('.jsx') && !id.endsWith('QuestionBlock.jsx')) return '\0qb-stub';
      },
      load(id) {
        if (id === '\0qb-react') {
          return `
            export function createElement(type, props, ...children) {
              return { type, props: props || {}, children };
            }
            export default { createElement };
          `;
        }
        if (id === '\0qb-stub') {
          const stub = 'export function Stub() { return null; }';
          return [
            stub,
            'export const ChoiceQuestion = Stub;',
            'export const ImageChoiceQuestion = Stub;',
            'export const SourceChoiceQuestion = Stub;',
            'export const NoticeChoiceQuestion = Stub;',
            'export const TextInputQuestion = Stub;',
            'export const MultiTextInputQuestion = Stub;',
            'export const SentenceGapsQuestion = Stub;',
            'export const MatchingQuestion = Stub;',
            'export const ImageOrderingDropQuestion = Stub;',
            'export const ImageDialogueRowQuestion = Stub;',
            'export const ImageGridInputsQuestion = Stub;',
            'export const NoteCompletionQuestion = Stub;',
            'export const ConversationOrderingQuestion = Stub;',
            'export const DialogueWordBankQuestion = Stub;',
            'export const CrosswordQuestion = Stub;',
            'export const WordSearchQuestion = Stub;',
            'export const InstructionBlock = Stub;',
            'export const SectionLabel = Stub;',
          ].join('\n');
        }
      },
    },
  ],
});

const { QUESTION_REGISTRY } = await server.ssrLoadModule(
  '/src/pages/exam/components/questions/questionRegistry.js'
);
const { QuestionBlock } = await server.ssrLoadModule(
  '/src/pages/exam/components/questions/QuestionBlock.jsx'
);

after(() => server.close());

test('QUESTION_REGISTRY maps every registered type to a component function', () => {
  const keys = Object.keys(QUESTION_REGISTRY);
  assert.ok(keys.length >= 20);
  for (const key of keys) {
    assert.equal(typeof QUESTION_REGISTRY[key]?.component, 'function', `Missing component for ${key}`);
  }
});

test('QuestionBlock renders an alert fallback for unsupported question types', () => {
  const el = QuestionBlock({
    block: { type: 'unknownFutureType' },
    answers: {},
    setAnswer: () => {},
  });

  assert.equal(el.type, 'p');
  assert.equal(el.props.role, 'alert');
  assert.ok(el.children.join('').includes('unknownFutureType'));
});
