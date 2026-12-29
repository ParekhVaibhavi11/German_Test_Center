# Phase 1 worksheet corrections · 29 December 2026

All 17 previously rejected packages passed the local package checks. The subsequent December 29 publication included all 17 at the user's request. The notes below record the initial review and remaining content uncertainties.

The original PDFs were checked under each worksheet’s `source-files` folder. The corrected config, Grammar questions and keys, and Writing tasks match in `German-tests/` and `backend/data/tests/`. Both directories are ignored by Git. Transfer the corrected paper files separately when deploying.

## Review by worksheet

The numbers below are the original Grammar IDs now in Writing. G and W are the new Grammar and Writing marks. Total includes Reading where present. The final column gives the old and new Writing durations in minutes. Grammar time is unchanged.

| Worksheet | Moved IDs | Count | G | W | Total | Writing minutes |
|---|---|---:|---:|---:|---:|---:|
| A1 4 | 61–66 | 6 | 58 | 6 | 64 | 0 → 6 |
| A1 6 | 20, 40, 42, 49–59 | 14 | 45 | 9 | 54 | 0 → 14 |
| A1 9 | 1–5 | 5 | 35 | 15 | 60 | 15 → 20 |
| A2 1 | 63–64 | 2 | 62 | 2 | 64 | 0 → 5 |
| A2 2 | 37–39 | 3 | 55 | 13 | 68 | 15 → 20 |
| A2 3 | 25–43 | 19 | 39 | 19 | 58 | 0 → 19 |
| A2 4 | 1–5, 12–16 | 10 | 47 | 20 | 77 | 15 → 25 |
| A2 6 | 6–7 | 2 | 34 | 12 | 56 | 10 → 15 |
| A2 7 | 20 | 1 | 41 | 1 | 46 | 0 → 5 |
| A2 9 | 26–30 | 5 | 25 | 5 | 40 | 0 → 5 |
| A2 12 | 23–27 | 5 | 80 | 5 | 85 | 0 → 5 |
| A2 13 | 26 | 1 | 43 | 6 | 59 | 10 → 15 |
| A2 14 | 32–35 | 4 | 79 | 4 | 88 | 0 → 5 |
| A2 15 | 30–34 | 5 | 29 | 15 | 56 | 15 → 20 |
| A2 16 | 12–13 | 2 | 75 | 17 | 92 | 20 → 25 |
| A2 17 | 18–23, 28–29, 34–42, 51–53, 64 | 21 | 43 | 31 | 88 | 15 → 36 |
| A2 18 | 79–90 | 12 | 78 | 12 | 90 | 0 → 12 |

## Key decisions and remaining content review

- **113 empty entries, 117 moved responses, zero new fixed keys.** No empty entry had a single defensible answer for the complete response. Four additional entries belong to the same unordered correction task in A2 18. Manual tasks retain their source numbers. Writing gains one minute per moved response, with a five-minute minimum per worksheet.
- **A1 4** prints 8 marks for six translations and 12 for sixteen Perfekt items. The remaining keys share each printed section total equally, with the final translation absorbing floating-point rounding. The six personal answers carry the printed six marks.
- **A1 6** has 59 original IDs but 54 configured marks and no printed breakdown. The proposed split gives one mark to the complete six-line dialogue and one per other ID. Q41 retains the existing order in the grader’s sequence format. The PDF does not establish a unique order for every action. Confirm the existing order or move that exercise to Writing too.
- **A2 3** explicitly permits adjectives outside the suggested list. Review the 19 numbered blanks in the context of the letter.
- **A2 16** has 15 existing Writing marks with no task split. The proposed allocation is 5 for translation and 10 for the childhood text, plus 2 for the new sentences. The PDF asks for translation into German but already supplies German prose. The existing text was retained pending clarification of the intended translation direction.
- **A2 17** asks for a personal explanation with Q64. The original adjective cue was restored. The expected superlative is “am praktischsten”, but the full answer requires judgement.
- **A2 18** requires 12 corrections in any order. Four existing pairs were retained in the private rubric. Eight further corrections could not be established reliably from the PDF. This exercise is published for manual grading. Do not assume the printed passage supports twelve distinct errors.

## Checks performed

Only the 17 affected packages were checked. Local checks covered JSON alignment, module order and duration, media, package validation, attempt preparation, Grammar maxima, manual IDs and marks, candidate projection, and teacher review with synthetic numbered responses and existing letters. The changed review component parsed successfully. No database seed, browser session, live submission, full suite or catalog-wide check was run.
