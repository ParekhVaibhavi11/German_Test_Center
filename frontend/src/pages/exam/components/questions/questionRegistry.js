import { ChoiceQuestion } from './ChoiceQuestion/ChoiceQuestion.jsx';
import { ImageChoiceQuestion } from './ImageChoiceQuestion/ImageChoiceQuestion.jsx';
import { SourceChoiceQuestion } from './SourceChoiceQuestion/SourceChoiceQuestion.jsx';
import { NoticeChoiceQuestion } from './NoticeChoiceQuestion/NoticeChoiceQuestion.jsx';
import { TextInputQuestion } from './TextInputQuestion/TextInputQuestion.jsx';
import { MultiTextInputQuestion } from './MultiTextInputQuestion/MultiTextInputQuestion.jsx';
import { SentenceGapsQuestion } from './SentenceGapsQuestion/SentenceGapsQuestion.jsx';
import { MatchingQuestion } from './MatchingQuestion/MatchingQuestion.jsx';
import { ImageOrderingDropQuestion } from './ImageOrderingDropQuestion/ImageOrderingDropQuestion.jsx';
import { ImageDialogueRowQuestion } from './ImageDialogueRowQuestion/ImageDialogueRowQuestion.jsx';
import { ImageGridInputsQuestion } from './ImageGridInputsQuestion/ImageGridInputsQuestion.jsx';
import { NoteCompletionQuestion } from './NoteCompletionQuestion/NoteCompletionQuestion.jsx';
import { ConversationOrderingQuestion } from './ConversationOrderingQuestion/ConversationOrderingQuestion.jsx';
import { DialogueWordBankQuestion } from './DialogueWordBankQuestion/DialogueWordBankQuestion.jsx';
import { CrosswordQuestion } from './CrosswordQuestion/CrosswordQuestion.jsx';
import { WordSearchQuestion } from './WordSearchQuestion/WordSearchQuestion.jsx';
import { InstructionBlock } from './InstructionBlock/InstructionBlock.jsx';
import { SectionLabel } from './SectionLabel/SectionLabel.jsx';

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
  exampleTextInput: { component: TextInputQuestion, isExample: true },
};
