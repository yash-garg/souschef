export function homePage(): string {
	return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>SousChef — Recipe Parser</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, sans-serif;
      background: #fafaf8;
      color: #1a1a1a;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 2rem 1rem;
    }
    h1 { font-size: 2rem; margin-bottom: 0.25rem; }
    p.sub { color: #666; margin-bottom: 2rem; font-size: 0.95rem; }
    form { width: 100%; max-width: 680px; display: flex; flex-direction: column; gap: 1rem; }
    textarea {
      width: 100%;
      height: 320px;
      padding: 0.75rem 1rem;
      border: 1.5px solid #d0d0c8;
      border-radius: 8px;
      font-size: 0.95rem;
      resize: vertical;
      background: #fff;
      line-height: 1.5;
    }
    textarea:focus { outline: none; border-color: #4a7c59; }
    button {
      align-self: flex-end;
      padding: 0.65rem 1.75rem;
      background: #4a7c59;
      color: #fff;
      border: none;
      border-radius: 8px;
      font-size: 1rem;
      cursor: pointer;
      font-weight: 600;
    }
    button:hover { background: #3d6849; }
    button:disabled { background: #aaa; cursor: not-allowed; }
  </style>
</head>
<body>
  <h1>🍳 SousChef</h1>
  <p class="sub">Paste any recipe → get a scrapeable schema.org/Recipe URL (valid 1 h)</p>
  <form method="POST" action="/parse" onsubmit="this.querySelector('button').disabled=true;this.querySelector('button').textContent='Parsing…'">
    <textarea name="recipe" placeholder="Paste your recipe here — ingredients, steps, the whole thing…" required></textarea>
    <button type="submit">Parse Recipe →</button>
  </form>
</body>
</html>`
}

export function recipePage(id: string, jsonLd: object): string {
	const pretty = JSON.stringify(jsonLd, null, 2)
	// Only escape </script> to avoid premature tag close — don't over-escape
	// as aggressive unicode escaping confuses some HTML scrapers (e.g. Mealie)
	const scriptSafe = pretty.replace(/<\/script>/gi, '<\/script>')
	const name = (jsonLd as Record<string, string>).name ?? 'Recipe'
	return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${htmlEscape(name)} — SousChef</title>
  <script type="application/ld+json">${scriptSafe}</script>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: system-ui, sans-serif;
      background: #fafaf8;
      color: #1a1a1a;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      padding: 2rem 1rem;
    }
    h1 { font-size: 1.75rem; margin-bottom: 0.5rem; }
    .meta { color: #666; font-size: 0.85rem; margin-bottom: 1.5rem; }
    .card {
      width: 100%;
      max-width: 780px;
      background: #fff;
      border: 1.5px solid #d0d0c8;
      border-radius: 10px;
      overflow: hidden;
    }
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 0.75rem 1rem;
      background: #f0f0eb;
      border-bottom: 1px solid #d0d0c8;
    }
    .card-header span { font-size: 0.8rem; color: #555; font-family: monospace; }
    button.copy {
      padding: 0.35rem 0.9rem;
      background: #4a7c59;
      color: #fff;
      border: none;
      border-radius: 6px;
      font-size: 0.8rem;
      cursor: pointer;
      font-weight: 600;
    }
    button.copy:hover { background: #3d6849; }
    pre {
      padding: 1rem;
      overflow-x: auto;
      font-size: 0.82rem;
      line-height: 1.55;
      white-space: pre;
    }
    .back { margin-top: 1.25rem; font-size: 0.85rem; }
    .back a { color: #4a7c59; text-decoration: none; }
    .back a:hover { text-decoration: underline; }
  </style>
</head>
<body>
  <h1>🍳 ${htmlEscape(name)}</h1>
  <p class="meta">ID: ${id} · expires in 1 h · <a href="/" style="color:#4a7c59">parse another</a></p>
  <div class="card">
    <div class="card-header">
      <span>schema.org/Recipe · JSON-LD</span>
      <button class="copy" onclick="copyJson()">Copy JSON</button>
    </div>
    <pre id="json">${htmlEscape(pretty)}</pre>
  </div>
  <p class="back" style="margin-top:1rem">💡 Import into Mealie: use <strong>this page URL</strong> for scraping, or <a href="/r/${id}/json"><code>/r/${id}/json</code></a> (raw JSON-LD) if scraping is blocked.</p>
  <script>
    function copyJson() {
      navigator.clipboard.writeText(document.getElementById('json').textContent);
      event.target.textContent = 'Copied!';
      setTimeout(() => event.target.textContent = 'Copy JSON', 1500);
    }
  </script>
</body>
</html>`
}

export function errorPage(status: number, message: string): string {
	return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Error ${status} — SousChef</title>
  <style>
    body { font-family: system-ui, sans-serif; display: flex; flex-direction: column;
           align-items: center; justify-content: center; min-height: 100vh;
           background: #fafaf8; color: #1a1a1a; gap: 1rem; }
    h1 { font-size: 1.5rem; }
    p { color: #666; }
    a { color: #4a7c59; }
  </style>
</head>
<body>
  <h1>Error ${status}</h1>
  <p>${htmlEscape(message)}</p>
  <a href="/">← Back to SousChef</a>
</body>
</html>`
}

function htmlEscape(str: string): string {
	return str
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/"/g, '&quot;')
}
