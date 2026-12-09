# Embed a price card

Uses the pricing snapshot in this repository. From the repo root run `node developer/embed/build.mjs` after a reviewed snapshot update. Commit the generated public/embed files with the change. The cards use HTML and CSS only.

Preview with `python3 -m http.server 3101 --bind 127.0.0.1 --directory public`, then open /embed/openai/gpt-4o-mini/. Embed the preview with:

```html
<iframe title="GPT-4o mini standard text pricing"
  src="http://127.0.0.1:3101/embed/openai/gpt-4o-mini/"
  width="360" height="264" style="border:0;max-width:100%" loading="lazy"></iframe>
```

After static hosting, substitute your verified HTTPS origin. The card keeps keyboard-accessible provider and calculator links. To verify layout locally, start the preview and run `python developer/embed/check.py` with Playwright for Python and Chromium installed.
