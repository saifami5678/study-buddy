# Study Buddy

A free tuition app with lessons, practice questions, mock tests and an AI tutor that runs on your own device.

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
- **AI tutor with 16 modes**: explain, hints only, question me, check my answer, mark my essay, make a quiz, flashcards, mind maps, conversation practice and more
- Reads your own notes from PDFs, text files and photos of printed text
- Works offline after the first visit

## The AI

GitHub stores and serves files, but it does not run AI models. So the AI runs in the browser on the learner's own device, using [WebLLM](https://github.com/mlc-ai/web-llm). It needs no account or key. The learner chooses one of eight models and downloads it once, from Hugging Face.

It needs a browser with WebGPU: an up-to-date Chrome or Edge, or Safari on iOS 26 or later. On other devices the lessons, practice and lesson answers still work.

An AI this size makes mistakes. The app reduces them by giving it the matching lesson, and by working out sums and simple equations exactly instead of asking the AI.

## Privacy

There is no account, tracking or server. Progress, notes and chats stay on the device. Use **Settings → Download backup** to move them. Two features can involve other companies: downloading an AI model (Hugging Face and GitHub), and speaking a question, where some browsers turn speech into text on their own servers.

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
| WebLLM (`lib/web-llm`) | Apache 2.0 |
| KaTeX (`lib/katex`) | MIT |
| Tesseract.js and language data (`lib/ocr`) | Apache 2.0 |
| PDF.js (`lib/pdf`) | Apache 2.0 |
| Atkinson Hyperlegible Next, Klee One (`fonts`) | SIL Open Font License |

The AI models are not in this repository. Each has its own licence, including the [Gemma terms](https://ai.google.dev/gemma/terms) for Pocket.

Study Buddy is not connected with SEAB, MOE, Cambridge, the IB or any other exam board. Its questions are original, not past papers, and its grades are only a guide.
