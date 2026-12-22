# Study Buddy

A free tuition app with lessons, practice questions, mock tests and an AI tutor built from scratch.

**Open the app:** https://saifami5678.github.io/study-buddy/ (after GitHub Pages is turned on, see below)

## Turn on the website (once)

1. In this repository, open **Settings**, then **Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Choose the **main** branch and the **/ (root)** folder, then **Save**.
4. Wait a minute or two, then open the address above.

This repository is then the server. When you change a file here, the app updates itself.

## Install it

| Device | How |
| --- | --- |
| iPhone, iPad | Open the address in Safari, tap Share, then Add to Home Screen |
| Android | Open it in Chrome, tap the ⋮ menu, then Add to Home screen or Install app |
| Windows, Linux | Open it in Chrome or Edge and choose the install icon in the address bar |

## What is inside

- **70 lessons** in mathematics, sciences, English and humanities, tagged for PSLE, lower secondary, O-Level / SEC, A-Level, IBDP, Gaokao and the Japan Common Test, with key words in Chinese and Japanese
- **289 written questions** with explanations, and makers that write new number questions for 35 topics
- Mistakes come back after 1, 3, 7, 16 and 35 days
- Timed mock tests, flashcards, a study plan, school marks and progress by topic
- **Home-made AI tutor with 16 modes**: ask anything, work it out, compare, hints only, question me, teach it back, check my answer, essay feedback, quizzes, flashcards, mind maps and more
- Reads your own notes from PDFs, text files and photos of printed text
- Works offline after the first visit

## The AI

Study Buddy's AI was built from scratch for this app. It uses no other company's model, needs no account or key, and there is nothing extra to download.

1. **A neural network** (1.9 million numbers, 1.9 MB) reads the question and works out the topic and the kind of request. It started from random numbers and was trained on 300,000 practice questions made from the lessons and phrase lists in this repository. The training code uses only numpy, with the gradients written out by hand: [`ai/train.py`](ai/train.py).
2. **It finds the answer** in the lessons, the glossary, a bank of common questions or the learner's notes. It does not generate sentences, so it does not invent facts.
3. **It works problems out exactly** with its own algebra system and formula solver: equations, calculus, statistics, chemistry equations, physics formulas and more.
4. **It learns on the device** when the learner corrects a topic or teaches it an answer.

**How good is it?** These are the scores on questions that were written by hand and never used in training.

| Exam | Right topic |
| --- | --- |
| Second exam, when it was fresh | 82%. The word lists were widened after this. |
| Third exam, fresh, with unusual everyday wording | 69%. In 19 of the 21 misses it said it was unsure, and in 14 of them it offered the right topic as a button. |

**What it cannot do:** chat freely, write essays, translate sentences or answer questions about things outside its 70 topics. A model that can do those needs vastly more text and computing power than one project has.

### Train it again

After you add lessons or phrases:

```
pip install numpy scipy
node ai/make-data.mjs 300000    # makes the practice questions
python3 ai/train.py 9           # about 8 minutes on two processor cores
node tests/ai-exam-2.mjs v ai-exam-3.txt
```

The phrases students use are in `ai/asking.txt`, `ai/more-words.txt` and `ai/everyday.txt`. If you add a new topic, add a line for it to `ai/asking.txt` and `content/simple.txt`.

## Privacy

There is no account, tracking or server. Progress, notes and chats stay on the device. Use **Settings → Download backup** to move them. The only feature that can involve another company is speaking a question, because some browsers turn speech into text on their own servers.

## Change the lessons

Lessons are plain text files in [`content/`](content/). See [`content/README.md`](content/README.md) for the format.

## Run and test it on a computer

```
python3 -m http.server 8080     # then open http://localhost:8080
node tests/check.mjs            # checks every lesson and answer key
```

## Other people's work used here

| Part | Licence |
| --- | --- |
| KaTeX (`lib/katex`) | MIT |
| Tesseract.js and language data, only for reading photos (`lib/ocr`) | Apache 2.0 |
| PDF.js (`lib/pdf`) | Apache 2.0 |
| Atkinson Hyperlegible Next, Klee One (`fonts`) | SIL Open Font License |

Study Buddy is not connected with SEAB, MOE, Cambridge, the IB or any other exam board. Its questions are original, not past papers, and its grades are only a guide.
