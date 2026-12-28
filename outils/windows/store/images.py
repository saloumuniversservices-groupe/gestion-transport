# Les images du paquet Microsoft Store, faites depuis l'icône du logiciel. Usage : python3 images.py <dossier Images à écrire> [<dossier de la fiche>]   (il faut : pip install cairosvg)
#   2e dossier, facultatif : les trois images de la fiche du Store (tuile 300 x 300, carrée 1080 x 1080, affiche 720 x 1080)
import os, sys, cairosvg
D = sys.argv[1]; os.makedirs(D, exist_ok=True)
CAMION = '<path fill="#F59E0B" d="M30,40h30v26h-30z"/><path fill="#F59E0B" d="M62,48h10l8,9v9h-18z"/><circle cx="40" cy="70" r="6" fill="#fff"/><circle cx="70" cy="70" r="6" fill="#fff"/>'
def svg(l, h, part, fond=None, rond=0):
    """Le camion (50 x 36, centré en 55,58) prend « part » de la hauteur ou de la largeur utile"""
    e = min(l * part / 50, h * part / 36) if l != h else l * part / 50
    f = f'<rect width="{l}" height="{h}" rx="{rond}" fill="{fond}"/>' if fond else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{l}" height="{h}" viewBox="0 0 {l} {h}">{f}<g transform="translate({l/2},{h/2}) scale({e}) translate(-55,-58)">{CAMION}</g></svg>'
def ecrire(nom, l, h, *a, **k): cairosvg.svg2png(bytestring=svg(l, h, *a, **k).encode(), write_to=os.path.join(D, nom + '.png'), output_width=l, output_height=h)
TUILES = {'Square71x71Logo': (71, 71, .62), 'Square150x150Logo': (150, 150, .5), 'Wide310x150Logo': (310, 150, .5), 'Square310x310Logo': (310, 310, .5), 'Square44x44Logo': (44, 44, .74)}
for nom, (l, h, p) in TUILES.items():
    for s in (100, 125, 150, 200, 400): ecrire(f'{nom}.scale-{s}', int(l * s / 100 + .5), int(h * s / 100 + .5), p)
for s in (100, 125, 150, 200, 400): n = int(50 * s / 100 + .5); ecrire(f'StoreLogo.scale-{s}', n, n, .66, '#13213F', n * .16)
for t in (16, 20, 24, 30, 32, 36, 40, 48, 60, 64, 72, 80, 96, 256):
    ecrire(f'Square44x44Logo.targetsize-{t}', t, t, .74)
    for f in ('unplated', 'lightunplated'): ecrire(f'Square44x44Logo.targetsize-{t}_altform-{f}', t, t, .74, '#13213F', t * .18)
if len(sys.argv) > 2:
    F = sys.argv[2]; os.makedirs(F, exist_ok=True); D = F
    ecrire('tuile-300x300', 300, 300, .62, '#13213F')
    def affiche(nom, l, h, y, t, n=''):
        e = l * .5 / 50
        x = f'<svg xmlns="http://www.w3.org/2000/svg" width="{l}" height="{h}"><rect width="{l}" height="{h}" fill="#13213F"/><rect y="{h - h * .02}" width="{l * .74}" height="{h * .02}" fill="#1E3A8A"/><rect x="{l * .74}" y="{h - h * .02}" width="{l * .26}" height="{h * .02}" fill="#F59E0B"/><g transform="translate({l / 2},{y}) scale({e}) translate(-55,-58)">{CAMION}</g><text x="{l / 2}" y="{y + l * .34}" text-anchor="middle" font-family="Inter,DejaVu Sans,sans-serif" font-weight="800" font-size="{t}" fill="#fff">Gestion</text><text x="{l / 2}" y="{y + l * .34 + t * 1.15}" text-anchor="middle" font-family="Inter,DejaVu Sans,sans-serif" font-weight="800" font-size="{t}" fill="#fff">Transport Pro</text></svg>'
        cairosvg.svg2png(bytestring=x.encode(), write_to=os.path.join(F, nom + '.png'), output_width=l, output_height=h)
    affiche('carree-1080x1080', 1080, 1080, 410, 104); affiche('affiche-720x1080', 720, 1080, 430, 76)
