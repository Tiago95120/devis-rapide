#!/usr/bin/env python3
"""Fabrique docs/ (appli autonome installable) à partir de la page de l'artefact.
Usage : python3 build.py [autre page source]"""
import json, pathlib, shutil, sys

here = pathlib.Path(__file__).parent
src = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else here / 'app' / 'index.html'
www = here / 'docs'
s = src.read_text(encoding='utf-8')

def rep(old, new):
    global s
    if old not in s:
        sys.exit('Introuvable dans la page source : ' + old[:70])
    s = s.replace(old, new)

# En-tête : installation sur l'écran d'accueil, police et PDF embarqués (aucun appel réseau).
rep('<meta name="claude:viewport-fit-sides" content="cover">\n', '')
a, b = s.index('<meta name="claude:search"'), s.index('<link rel="preconnect"')
s = s[:a] + s[b:]
a = s.index('<link rel="preconnect"'); b = s.index('<style>', a)
s = s[:a] + '''<meta name="description" content="Devis d'artisan dictés à la voix, fiches clients et PDF.">
<link rel="manifest" href="manifest.webmanifest">
<meta name="theme-color" content="#e4002b">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Devis">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="icon" type="image/png" href="icons/icon-192.png">
<style>@font-face{font-family:Archivo;src:url(fonts/archivo.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap}</style>
''' + s[b:]
rep('<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>',
    '<script src="local.js"></script>\n<script src="vendor/jspdf.umd.min.js"></script>')

# Textes qui parlaient de Claude ou du partage de la page.
rep("Sur l'appli Claude du téléphone, touche plutôt la zone de texte puis le micro de ton clavier.",
    "Si le bouton Dicter ne répond pas, touche la zone de texte puis le micro de ton clavier.")
rep("'Sur l\\'appli Claude, la dictée de la page n\\'existe pas : touche la zone de texte puis le micro de ton clavier. Sur ordinateur, ouvre la page dans Chrome.'",
    "'Ce navigateur n\\'a pas de dictée intégrée : touche la zone de texte puis le micro de ton clavier.'")
rep(" Chaque utilisateur de la page a sa propre fiche entreprise, sa grille, ses clients et ses devis, que les autres ne voient pas.",
    " Tout est enregistré sur cet appareil.")
rep("say('cpok','PDF enregistré.')", "say('cpok','PDF prêt.')")
rep("Fiches à jour : ${clients.length}", "Enregistré sur cet appareil : ${clients.length}")

(www / 'index.html').write_text(s, encoding='utf-8')
for f in ('local.js', 'sw.js'):
    shutil.copy(here / 'src' / f, www / f)
(www / 'manifest.webmanifest').write_text(json.dumps({
    'name': 'Devis à la voix', 'short_name': 'Devis', 'lang': 'fr',
    'description': "Devis d'artisan dictés à la voix, fiches clients et PDF.",
    'start_url': './', 'scope': './', 'display': 'standalone', 'orientation': 'any',
    'background_color': '#ffffff', 'theme_color': '#e4002b',
    'icons': [
        {'src': 'icons/icon-192.png', 'sizes': '192x192', 'type': 'image/png'},
        {'src': 'icons/icon-512.png', 'sizes': '512x512', 'type': 'image/png'},
        {'src': 'icons/icon-maskable-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'maskable'},
    ]}, ensure_ascii=False, indent=1), encoding='utf-8')
print('docs/ prêt')
