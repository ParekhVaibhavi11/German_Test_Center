import { ChoiceQuestion } from './components/ChoiceQuestion';
import { ImageChoiceQuestion } from './components/ImageChoiceQuestion';
import { SourceChoiceQuestion } from './components/SourceChoiceQuestion';
import { NoticeChoiceQuestion } from './components/NoticeChoiceQuestion';
import { TextInputQuestion } from './components/TextInputQuestion';
import { MultiTextInputQuestion } from './components/MultiTextInputQuestion';
import { SentenceGapsQuestion } from './components/SentenceGapsQuestion';
import { MatchingQuestion } from './components/MatchingQuestion';
import { ImageOrderingDropQuestion } from './components/ImageOrderingDropQuestion';
import { ImageDialogueRowQuestion } from './components/ImageDialogueRowQuestion';
import { ImageGridInputsQuestion } from './components/ImageGridInputsQuestion';
import { NoteCompletionQuestion } from './components/NoteCompletionQuestion';
import { ConversationOrderingQuestion } from './components/ConversationOrderingQuestion';
import { DialogueWordBankQuestion } from './components/DialogueWordBankQuestion';
import { CrosswordQuestion } from './components/CrosswordQuestion';
import { WordSearchQuestion } from './components/WordSearchQuestion';
import { InstructionBlock } from './components/InstructionBlock';
import { SectionLabel } from './components/SectionLabel';

export const QUESTION_REGISTRY = {
  // Standard questions
  choice: { component: ChoiceQuestion, isExample: false },
  imageChoice: { component: ImageChoiceQuestion, isExample: false },
  sourceChoice: { component: SourceChoiceQuestion, isExample: false },
  noticeChoice: { component: NoticeChoiceQuestion, isExample: false },
  textInput: { component: TextInputQuestion, isExample: false },
  multiTextInput: { component: MultiTextInputQuestion, isExample: false },
  sentenceGaps: { component: SentenceGapsQuestion, isExample: false },
  matching: { component: MatchingQuestion, isExample: false },
  imageOrderingDrop: { component: ImageOrderingDropQuestion, isExample: false },
  imageDialogueRow: { component: ImageDialogueRowQuestion, isExample: false },
  imageGridInputs: { component: ImageGridInputsQuestion, isExample: false },
  noteCompletion: { component: NoteCompletionQuestion, isExample: false },
  conversationOrdering: { component: ConversationOrderingQuestion, isExample: false },
  dialogueWordBank: { component: DialogueWordBankQuestion, isExample: false },
  crossword: { component: CrosswordQuestion, isExample: false },
  wordSearch: { component: WordSearchQuestion, isExample: false },
  instructionBlock: { component: InstructionBlock, isExample: false },
  sectionLabel: { component: SectionLabel, isExample: false },

  // Example variants
  exampleChoice: { component: ChoiceQuestion, isExample: true },
  exampleImageChoice: { component: ImageChoiceQuestion, isExample: true },
  exampleSourceChoice: { component: SourceChoiceQuestion, isExample: true },
  exampleNoticeChoice: { component: NoticeChoiceQuestion, isExample: true },
  exampleTextInput: { component: TextInputQuestion, isExample: true }
};
