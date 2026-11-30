"""Gera a página portátil da demonstração, sem dependências."""
from pathlib import Path
from math import cos, sin, radians

root = Path(__file__).resolve().parents[1]
demo = root / 'demo'
# Leque sanfonado de papel: faces alternadas e vincos da mesma dobra.
faces = []
pivot = (83, 90)
for index in range(20):
    ends = []
    for edge in (index, index + 1):
        angle = radians(197 + edge * 6.6)
        radius = 83 if edge % 2 == 0 else 70
        ends.append((pivot[0] + radius * cos(angle), pivot[1] + radius * sin(angle)))
    points = ' '.join(f'{x:.2f},{y:.2f}' for x, y in [pivot, *ends])
    color = ('#ffc29a', '#cf754b')[index % 2]
    faces.append(f'<polygon points="{points}" fill="{color}"/>')
fold = '<svg viewBox="0 0 165 99">' + ''.join(faces) + '</svg>'
html = (demo / 'layout.html').read_text()
for tag, name in [('/* STYLE */', 'painel.css'), ('/* DATA */', 'movimentos.js'), ('/* OPERATIONS */', 'operacoes.js'), ('/* APP */', 'painel.js')]:
    html = html.replace(tag, (demo / name).read_text())
(root / 'index.html').write_text(html.replace('<!-- FOLD -->', fold))
