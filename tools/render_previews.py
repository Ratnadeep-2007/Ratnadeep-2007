from html import escape
from pathlib import Path

from markdown_it import MarkdownIt

ROOT = Path(__file__).resolve().parent.parent
CONCEPTS = {
    '01-blueprint': ('Blueprint', '#2450ce', 'Cobalt circuit art with a source-to-evidence trace and project-first case notes.'),
    '02-field-notes': ('Field Notes', '#a44429', 'Cream and rust notebook art. Three engineering questions organize the work.'),
    '03-workbench': ('Verification Workbench', '#1d6249', 'Mint and pine terminal art with an animated Olyder test replay.'),
    '04-project-atlas': ('Project Atlas', '#70408c', 'Lilac and plum orbital art, with projects grouped by what they help someone do.'),
    '05-color-blocks': ('Color Blocks', '#e06852', 'Sky, coral, and butter project tiles with a bold visual rhythm.'),
    '06-cutaway': ('Cutaway', '#087572', 'Sand and petrol architectural art, with a layered view of the work.'),
}

THEME_SCRIPT = '''
<script>
  const root = document.documentElement;
  const buttons = [...document.querySelectorAll('[data-theme]')];
  const rules = [...document.querySelectorAll('picture source')].map(source => [source, source.media]);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const mode = button.dataset.theme;
      root.style.colorScheme = mode === 'auto' ? '' : mode;
      for (const [source, original] of rules) {
        const scheme = original.match(/prefers-color-scheme:\s*(dark|light)/)?.[1];
        if (mode === 'auto' || !scheme) source.media = original;
        else if (mode !== scheme) source.media = 'not all';
        else source.media = original.replace(/\s*and\s*\(prefers-color-scheme:[^)]+\)|\(prefers-color-scheme:[^)]+\)/, '').trim() || 'all';
      }
      for (const item of buttons) item.setAttribute('aria-pressed', String(item === button));
    });
  }
</script>
'''


def document(title, depth, body):
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{escape(title)}</title>
  <link rel="icon" href="data:,">
  <link rel="stylesheet" href="{depth}preview.css">
</head>
<body>
{body}
</body>
</html>
'''


def theme_toolbar():
    return '''<div class="toolbar" role="group" aria-label="Preview theme">
  <button type="button" data-theme="auto" aria-pressed="true">System</button>
  <button type="button" data-theme="light" aria-pressed="false">Light</button>
  <button type="button" data-theme="dark" aria-pressed="false">Dark</button>
</div>'''


def render_one(markdown, slug, label):
    root = ROOT / slug
    body = markdown.render((root / 'README.md').read_text(encoding='utf-8'))
    content = f'''<header class="bar"><div class="wrap">
      <a href="../index.html">← All concepts</a>
      {theme_toolbar()}
      <a href="README.md">Markdown source ↗</a>
    </div></header>
    <main class="readme" aria-label="{escape(label)} candidate">
{body}
    </main>
    {THEME_SCRIPT}'''
    (root / 'preview.html').write_text(document(f'{label} · README preview', '../', content), encoding='utf-8')


def render_index():
    cards = []
    for slug, (label, swatch, description) in CONCEPTS.items():
        cards.append(f'''
  <a class="concept" href="./{slug}/preview.html" style="--swatch:{swatch}">
    <picture><source media="(prefers-color-scheme: dark)" srcset="./{slug}/assets/banner-dark.png">
      <img src="./{slug}/assets/banner-light.png" width="920" alt=""></picture>
    <div class="concept-info"><span class="number">{slug[:2]}</span><h2>{escape(label)}</h2>
      <span class="arrow" aria-hidden="true">↗</span><p>{escape(description)}</p></div>
  </a>''')
    content = f'''<header class="bar"><div class="wrap"><strong>Ratnadeep Patil</strong>
  <span class="micro">GitHub profile · Local proofs</span>
  <a href="./RESEARCH.md">Research ↗</a></div></header>
<main class="wrap">
  <div class="intro"><h1>Six directions for <em>one profile.</em></h1>
    <p>Open a concept to see its full README, watch the opening motion, or switch between light and dark.</p></div>
  <div class="gallery">{''.join(cards)}
  </div>
</main>'''
    (ROOT / 'index.html').write_text(document('Six GitHub README concepts · Ratnadeep Patil', './', content), encoding='utf-8')


if __name__ == '__main__':
    markdown = MarkdownIt('commonmark', {'html': True}).enable(['table', 'strikethrough'])
    for slug, (label, _, _) in CONCEPTS.items():
        if (ROOT / slug / 'README.md').exists():
            render_one(markdown, slug, label)
    render_index()
