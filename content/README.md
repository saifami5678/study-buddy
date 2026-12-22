# How to write a lesson

Each subject is one text file. Copy an existing topic, change it, and run `node tests/check.mjs` before you save it to GitHub.

```
# m-frac | Number | Fractions | 分数 | 分数 | p s
```

The first line is: a short unique name, the section, the title, the Chinese title, the Japanese title, and the exams.

Exam letters: `p` PSLE, `s` lower secondary, `o` O-Level / SEC, `a` A-Level, `i` IBDP, `g` Gaokao, `j` Japan Common Test.

| Section | What to write |
| --- | --- |
| `## notes` | Key points, one per line, starting with `- ` |
| `## example` | The question, then numbered steps |
| `## watch` | Common mistakes, starting with `- ` |
| `## cards` | Flashcards: `front :: back` |
| `## terms` | Key words: `English \| 中文 \| 日本語` |
| `## quiz` | Questions, as below |

A multiple-choice question has one right answer and three wrong ones:

```
? What is 2 + 2?
= 4
- 3
- 5
- 22
! Two and two make four.
```

A number question gives the answer, the unit and a sum that the checker uses to test the answer:

```
? A car goes 180 km in 2.5 hours. What is its speed in km/h?
~ 72 | km/h | 180/2.5
! 180 ÷ 2.5 = 72.
```

Put maths between `$` signs in LaTeX. Write a dollar sign as `\$`. Start a line with letters in curly brackets, such as `{s o}`, to show it only for those exams.

## The files the AI reads

| File | One line is |
| --- | --- |
| `glossary.txt` | topic \| term \| definition. Use ` / ` between names for the same thing. |
| `simple.txt` | topic \| an explanation in plain words, with a comparison |
| `answers.txt` | topic \| a common question \| its answer |

The AI can use a new line at once. Train it again if students would ask about it in new words.

## General facts

`general.txt` holds short answers that are not part of a lesson: `question | answer`, one on each line.
