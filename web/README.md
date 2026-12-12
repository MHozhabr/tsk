# tsk web dictionary

A small static web version of the tsk Finnish and English dictionary. It runs in the browser, with no build step and no server code.

## What it does

- Search as you type, Finnish to English and English to Finnish
- Buttons for ä, ö and å
- Listen button using the browser speech voice, set to Finnish
- Saved words and recent searches in localStorage
- Flip card review for saved words
- Purple dark design, made to work well on a phone

## Data

`data.json.gz.b64` is generated from `glosses.jsonl` in the root of this repo. It is compact JSON, gzip compressed, then base64 encoded as plain text so it can be pushed and served as a static file. The browser decodes it on load. This web version keeps 122,700 base form entries up to 12 letters. Inflected forms, proper names, phrases and longer words are left out, mainly to keep the download size sane. The encoded file is about 3 MB.

Word data comes from Wiktionary through the tsk project by Andrew Quinn, original repo hiAndrewQuinn/tsk. Data licence: CC BY-SA 3.0. Keep the attribution in the page footer if you reuse the data.

To regenerate the data, filter `glosses.jsonl` to lowercase single words up to 12 letters, drop proper names and phrases, drop meanings that only describe an inflected form, keep up to three meanings per entry, then write compact JSON rows of word, part of speech and meanings, gzip the JSON, and base64 encode the result into `data.json.gz.b64`.

## Run locally

From the repo root:

```sh
cd web
python3 -m http.server 8000
```

Then open http://localhost:8000 in a browser. Opening `index.html` as a file will not work in most browsers, because the page fetches the data file.

## Publish with GitHub Pages

GitHub Pages can serve a folder from a branch. One simple route:

1. Merge this `web` folder to the branch you want to publish from.
2. In the repo, open Settings, then Pages.
3. Choose deploy from a branch, pick that branch and the `/web` folder if it is offered, or copy the contents of `web` to a `docs` folder or a `gh-pages` branch root if your Pages setup only offers root or `/docs`.
4. Save, wait for the Pages build, then open the published link.

No API keys are needed. Saved words stay in the visitor browser only.
