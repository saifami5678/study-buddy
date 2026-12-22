# Improving the AI

Four things make it better. The first two need no programming.

| You want | Do this | Retrain? |
| --- | --- | --- |
| It to answer one more question | Add a line to [`content/answers.txt`](../content/answers.txt) (study) or [`content/general.txt`](../content/general.txt) (anything else) | No, but it finds study answers better after training |
| It to understand more ways of asking | Add phrases to [`everyday.txt`](everyday.txt) | Yes |
| It to teach a new topic | Add a lesson, see [`content/README.md`](../content/README.md), and a line in `content/simple.txt`, `content/glossary.txt`, `asking.txt` and `everyday.txt` | Yes |
| It to talk differently | Change [`js/brain/talk.js`](../js/brain/talk.js) | No |

## From the app to the training

1. In the app, open **Tutor → About the AI**. It lists the questions it could not answer, your corrections and the answers you taught it.
2. Delete anything private. **Everything in this repository is public.**
3. Press **Save training file**, then add the file to the [`inbox`](inbox) folder here.
4. The **Train the AI** job in the **Actions** tab starts by itself. It adds what the app learned, trains, runs every test and publishes the new AI only if the tests pass.
5. Look at [`unanswered.txt`](unanswered.txt) for questions that still need an answer or a lesson.

You can also start the job by hand: **Actions → Train the AI → Run workflow**. If it says it may not write to the repository, open **Settings → Actions → General → Workflow permissions** and choose **Read and write permissions**.

## How it trains itself

1. Every Monday the **Look for new facts** job asks the sites in [`web/sources.json`](web/sources.json) for up to 100 pages. It starts from the glossary and from [`unanswered.txt`](unanswered.txt), and saves suggestions in [`web/pending.json`](web/pending.json). Nothing in that file is used yet.
2. Every suggestion is checked: `"ok": true` or `"ok": false` with a `"why"`. Then `node ai/web.mjs approve` moves it to `web/approved.txt` or `web/blocked.txt`.
3. A new `approved.txt` starts the **Train the AI** job. It carries on from the AI it has, so it does not forget, and publishes only if every test passes and the exam score stays within 3 points of the best so far ([`score.json`](score.json)). It tries up to three times.

**Only openly licensed sites belong in `sources.json`**, and the collector works only with sites that run MediaWiki. Facts from Wikipedia are under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/): the app must show the page, a link and the licence, and `content/web.txt` keeps that licence. OpenStax is left out, because its books may not be used commercially or for training large language models without permission.

### How to check a batch

Refuse a suggestion if it is wrong, unclear, badly written, about a living person, unsuitable for children, or no use for studying. Refuse it if a lesson already explains it better. Otherwise fix the `topic` (a lesson id, or `general`), delete odd `names`, and shorten `text`. Items with `"doubt": true` need the most care with the topic. When unsure, refuse.

## On a computer

```
pip install numpy scipy
node ai/improve.mjs             # adds the files in ai/inbox
node ai/make-data.mjs 330000    # makes the practice questions
python3 ai/train.py 3 more      # carries on from the last AI, about 3 minutes
python3 ai/train.py 9           # or: starts from zero, about 9 minutes
npm test
```

Then change the `CACHE` name at the top of `sw.js`. Installed apps fetch new code and a new AI only when that name changes. Lesson files update by themselves.

## Measure it honestly

Write a new list of questions, one `question | topic` on each line, **before** you look at what it gets wrong, and keep them out of the training files. Then run `node tests/ai-exam-2.mjs v your-list.txt`. The exams in `tests/` now decide which training is published, so they no longer give an honest score by themselves. Once you add its missed questions to the training, write a new list for the next score.
