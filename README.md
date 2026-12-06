# FBLA Study Guide

Free 2026–27 objective-test practice for FBLA Middle School, High School, and Collegiate. The site covers 68 standalone objective tests and 16 objective-test components of mixed-format events. Every bank has 150–300 original questions, including definitions, scenarios, and, where applicable, calculation exercises.

The catalog links each event to its current national guidelines and shows the published topic breakdown when one is available. The Published Tests index links to archived national FBLA samples, past tests shared by Washington FBLA and West Leyden FBLA, and samples shared by Michigan FBLA and FBL Canada. Resources also links to national FBLA CONNECT instructions. The interactive banks contain original practice items, and related events share relevant questions.

## Run locally

From this directory, run `python -m http.server 8000` and open [localhost:8000](http://localhost:8000/). You can use any static HTTP server. No build, dependency installation, API key, or account is required to use the application. Progress stays in browser storage on the device where you study.

## Deploy on GitHub Pages

Push this directory to a public GitHub repository. In **Settings → Pages**, choose **Deploy from a branch**, then **main** and **/(root)**. It uses relative asset paths and works on a GitHub Pages project URL. [GitHub Pages publishing documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Update study material

`data/catalog.json` lists events, formats, timing, and topics. Each event has a JSON file with its topic notes and question bank. A question has a stable ID, a topic index, a concept ID, an explanation, four choices, and a zero-based correct choice index. Keep the catalog counts in sync when editing a bank. Preserve existing IDs when making minor edits so saved progress remains valid.

FBLA Study Guide is an independent study project.
