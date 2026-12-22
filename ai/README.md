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

## On a computer

```
pip install numpy scipy
node ai/improve.mjs             # adds the files in ai/inbox
node ai/make-data.mjs 330000    # makes the practice questions
python3 ai/train.py 9           # about 8 minutes on two processor cores
npm test
```

Then change the `CACHE` name at the top of `sw.js`. Installed apps fetch new code and a new AI only when that name changes. Lesson files update by themselves.

## Measure it honestly

Write a new list of questions, one `question | topic` on each line, **before** you look at what it gets wrong, and keep them out of the training files. Then run `node tests/ai-exam-2.mjs v your-list.txt`. Once you add its missed questions to the training, write a new list for the next score.
