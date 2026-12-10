# LocalKit

Tous les outils de fichiers, directement dans votre navigateur. Déposez un fichier sur la page d'accueil : LocalKit détecte son type et affiche tout ce que vous pouvez en faire. **627 outils** dans 12 catégories : Images, PDF, Données, Développeur, Texte, Design, Fichiers, Utilitaires, Business, Réseaux sociaux, Sécurité et Médias.

Interface disponible en **français et en anglais** (bouton EN/FR en haut à droite). Le site s'ouvre **en français** pour tout le monde ; l'anglais s'active avec le bouton. Votre choix est mémorisé dans ce navigateur et s'applique aux visites suivantes.

## Confidentialité (version honnête)

- **Outils locaux (624 sur 627) :** tout se passe dans votre navigateur, avec WebAssembly et canvas. Vos fichiers ne quittent jamais votre appareil. L'application fonctionne hors ligne une fois chargée.
- **Outils en ligne (3 sur 627) :** quelques fonctions ne peuvent pas tourner dans un navigateur. Ces outils portent la mention **« utilise un service en ligne »**, nomment le service, expliquent ce qui est envoyé, et refusent de démarrer tant que vous n'avez pas coché la case d'accord, à chaque fois :
  - **Client HTTP** envoie votre requête via le proxy CORS public gratuit `api.cors.lol` (les navigateurs bloquent la plupart des requêtes entre sites). Le proxy voit l'URL et les données. Il est limité en débit.
  - **Aperçu de formule LaTeX** envoie le texte de la formule à `latex.codecogs.com`, qui renvoie une image.
- **Statistiques d'usage :** des événements anonymes (nom de l'outil, catégorie, durée, type d'erreur, recherches sans résultat, *types* de fichiers déposés) sont stockés **uniquement dans le localStorage de votre navigateur** et visibles par vous seul. Jamais transmis, sans nom de fichier, sans contenu, sans identifiant. Vous pouvez désactiver la collecte depuis la notice affichée à la première visite.

## Ce que chaque type de fichier permet

| Vous déposez | LocalKit propose |
| --- | --- |
| Images (jpg/png/webp/gif/bmp/avif/svg) | convertir, compresser, redimensionner, recadrer, pivoter, filtres (40+), filigrane, mème, bordures, supprimer un fond blanc/vert, extraction de signature, traitement par lot en ZIP, images en PDF, EXIF, palette, OCR (français/anglais) |
| HEIC | convertir en JPG/PNG (via heic2any ; non testé avec un fichier d'un vrai appareil) |
| PDF | éditeur complet (texte, surlignage, correcteur blanc, dessin, rectangles, images, signature manuscrite ; rotation/suppression/réordonnancement des pages), fusion, division, extraction/suppression/réordonnancement/rotation/recadrage/redimensionnement, numéros de page, filigranes, masquage, signature, annotation, vers Word/Excel/PowerPoint/Markdown, Excel/PowerPoint/Word vers PDF, couche OCR recherchable, réparation, niveaux de gris, **protéger/déverrouiller/changer le mot de passe/restreindre (AES-256 réel via qpdf-wasm)**, pièces jointes, livret, extraction de texte/images/polices, vers PNG/JPG/HTML/texte, comparaison, mode présentation, compression (avec perte), aplatissement |
| Vidéo (mp4/webm/mov/mkv) | convertir (MP4/WebM/GIF), couper, compresser, extraire l'audio, capturer des images (ffmpeg.wasm, mono-thread : les gros fichiers sont lents) |
| Audio | convertir MP3/WAV/OGG, couper, forme d'onde |
| Office (docx/xlsx/pptx/odt) | extraction de texte ; xlsx/ods vers CSV/JSON et retour (SheetJS) ; outils DOCX (rechercher/remplacer, métadonnées, diviser, fusionner) ; Excel vers PDF, PowerPoint vers PDF |
| ZIP | parcourir, extraire, créer, renommer par lot |
| Texte/code/données | plus de 100 outils texte, convertisseurs JSON/CSV/XML/YAML/Markdown, formateurs, diff, empreintes |
| Polices (ttf/otf/woff) | inspecteur : noms, métriques, tables, aperçu des glyphes (opentype.js) |
| Tout le reste | détection du type réel par signature binaire, vue hexadécimale, empreintes |

Aucun type de fichier n'est accepté puis échoue en silence : la détection indique ce qui a été trouvé et chaque outil annonce ses limites.

## Ce qui n'est pas encore fait (liste honnête)

- Les formats 7z, RAR et tar ne peuvent pas être **créés** dans le navigateur.
- La conversion vidéo utilise ffmpeg mono-thread : les fichiers volumineux sont lents.
- L'OCR dépend de la qualité du scan ; le français et l'anglais sont pris en charge.
- Les textes natifs de certains contrôles du navigateur (le bouton « Choose File » du sélecteur de fichier, par exemple) suivent la langue du navigateur, pas celle de LocalKit.
- La référence Git et la référence des en-têtes HTTP (panneaux « aide-mémoire » destinés aux développeurs) restent en anglais.

## Lancer le projet

Servez le dossier avec n'importe quel serveur statique, par exemple :

```
python3 -m http.server 8000
```

Puis ouvrez `http://localhost:8000/`. Aucune compilation, aucune dépendance à installer.

## Déploiement

Le site est statique (HTML, CSS, JavaScript et bibliothèques dans `lib/`). Il peut être publié sur GitHub Pages, Netlify, Cloudflare Pages ou tout hébergement de fichiers statiques.

## Licence

MIT. Voir `LICENSE`.
