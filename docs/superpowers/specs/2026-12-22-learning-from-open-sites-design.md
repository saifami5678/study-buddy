# Learning from open sites

**Why:** the owner wants the AI to train itself from legal, useful sites, without having to look after it.

**Goals:** new facts and wording every week; credit and licence always shown; nothing wrong or unsuitable reaches students.
**Not goals:** crawling the open web; writing free text like a large language model.

**Approaches considered**
1. Publish everything automatically. Quick, but nobody reads it first.
2. The owner approves each batch. Safe, but it stops when the owner is busy.
3. **Chosen by the owner:** it collects by itself, Claude reads each batch, and only approved facts are trained and published.

**How it works**
1. `collect.yml` runs weekly. `ai/web.mjs collect` asks only the sites in `ai/web/sources.json`, up to 100 pages, one request at a time, and saves suggestions in `ai/web/pending.json`.
2. A scheduled check marks each suggestion `ok: true` or `false`. `ai/web.mjs approve` sorts them.
3. `train.yml` merges approved facts, trains, runs every test, compares exam scores and publishes only if they hold.
4. The tutor uses its own lessons first. A web fact shows its source, licence and link, and can be removed.
