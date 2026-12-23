#!/usr/bin/env python3
"""Prebacuje igru iz izvornog foldera u ovaj repozitorijum i sprema je za GitHub Pages.

    python3 tools/objavi.py /putanja/do/time-rift

Igra se menja u izvornom folderu, ne ovde. Svaki fajl dobija ?v=<otisak sadržaja>,
pa telefon ponovo preuzima samo ono što se promenilo. version.txt i skripta u
index.html osvežavaju stranicu ako je telefon otvorio staru verziju iz keša.
"""
import hashlib
import re
import shutil
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
GAME = ('css', 'js', 'assets')
URL = 'https://tarellethiel.github.io/time-rift/'

README_TOP = f"""> **Igra je na: {URL}**
>
> Ovaj sajt se objavljuje sam, sa grane `main`. Nova verzija se vidi minut-dva posle izmene,
> na istoj adresi. Fajlove igre ovde prepisuje `tools/objavi.py`, pa ih ne menjaj ručno.

"""

FRESH = """  <meta name="game-version" content="%s">
  <script>
    /* Dodaje tools/objavi.py: ako je telefon otvorio staru verziju iz keša, osveži jednom. */
    fetch('version.txt?t=' + Date.now(), { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(t => {
      const live = t.trim(), mine = document.querySelector('meta[name="game-version"]').content;
      if (!live || live === mine || sessionStorage.getItem('tr-refresh') === live) return;
      sessionStorage.setItem('tr-refresh', live);
      location.reload();
    }).catch(() => {});
  </script>
"""


def digest(data):
    return hashlib.sha256(data).hexdigest()[:10]


def stamp(text, pattern):
    """Dodaje ?v= svakoj lokalnoj putanji koja postoji u repozitorijumu."""
    def add(m):
        path = REPO / m.group(2)
        if not path.is_file():
            return m.group(0)
        return f'{m.group(1)}{m.group(2)}?v={digest(path.read_bytes())}{m.group(3)}'
    return re.sub(pattern, add, text)


def stamp_templates(text):
    """Putanje kao `assets/ghosts/${ime}.bin` dobijaju zajednički otisak svih takvih fajlova."""
    def add(m):
        files = sorted((REPO / m.group(1)).glob(f'{m.group(2)}*{m.group(4)}'))
        if not files:
            return m.group(0)
        return f'{m.group(1)}/{m.group(2)}{m.group(3)}{m.group(4)}?v={digest(b"".join(f.read_bytes() for f in files))}'
    return re.sub(r'(assets/[\w/-]+)/([\w-]*)(\$\{[\w.]+\})(\.\w+)(?=[`"])', add, text)


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    src = Path(sys.argv[1]).resolve()
    if src == REPO or not (src / 'index.html').is_file() or not (src / 'js/config.js').is_file():
        sys.exit(f'Ovo nije izvorni folder igre: {src}')

    for name in GAME:
        shutil.rmtree(REPO / name, ignore_errors=True)
        shutil.copytree(src / name, REPO / name, copy_function=shutil.copyfile)

    # Prvo config.js (slike i modeli), jer od njega zavisi njegov otisak u index.html.
    config = REPO / 'js/config.js'
    config.write_text(stamp(config.read_text('utf-8'), r"(['\"])(assets/[^'\"?]+)(['\"])"), 'utf-8')

    for script in sorted((REPO / 'js').glob('*.js')):
        script.write_text(stamp_templates(script.read_text('utf-8')), 'utf-8')

    html = stamp((src / 'index.html').read_text('utf-8'), r'((?:src|href)=")((?:css|js|assets)/[^"?]+)(")')
    version = digest(html.encode())
    if '<meta charset="utf-8">\n' not in html:
        sys.exit('index.html nema očekivani <meta charset="utf-8">, ne znam gde da ubacim verziju.')
    html = html.replace('<meta charset="utf-8">\n', '<meta charset="utf-8">\n' + FRESH % version, 1)
    (REPO / 'index.html').write_text(html, 'utf-8')
    (REPO / 'version.txt').write_text(version + '\n', 'utf-8')
    (REPO / '.nojekyll').touch()  # bez Jekyll obrade, fajlovi se objavljuju kakvi jesu

    title, rest = (src / 'README.md').read_text('utf-8').split('\n', 1)
    (REPO / 'README.md').write_text(f'{title}\n\n{README_TOP}{rest.lstrip()}', 'utf-8')
    print(f'Spremna verzija {version}')


if __name__ == '__main__':
    main()
