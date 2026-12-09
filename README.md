# MyMoon · Chapter XX

Invitation en HTML, CSS et JavaScript natifs. Le dépôt GitHub reste privé ; **la version Netlify actuelle est publique** via l’adresse courte. Le bandeau d’indexation est désactivé avec une directive noindex, qui ne constitue pas un contrôle d’accès.

- Netlify publie `site/` à partir de la branche `main`. Ce dossier ne contient aucune clé, aucun fichier de travail ni chanson commerciale. La version publique contient uniquement le cadeau autorisé.
- Pour éditer l’invitation, le quiz ou la lettre, modifier `site/gift/letter.json`. Les médias du cadeau et la carte se trouvent dans `site/gift/`. Conserver les noms et extensions. La chanson originale du site est dans `site/nocturne.mp3`.
- Pour tester : installer Playwright et Chromium, puis `python test_moon.py`. Pour ouvrir manuellement : `python -m http.server 8000 --directory site`, puis ouvrir http://localhost:8000/.
- Le texte saisi à la question libre n’est jamais envoyé par le site ; le partage sollicite volontairement la feuille de partage ou le presse-papiers de la personne.
- Le code de la version chiffrée n’a pas été publié. `recover.py` et `build.py` restent disponibles pour les archives chiffrées antérieures. Pour remettre la version publique hors ligne, désactiver son accès et traiter les anciens déploiements Netlify séparément ; les copies déjà effectuées ne sont pas retirées automatiquement.

## Album final
Les médias de l’album et les miniatures sont dans `site/gift/`. L’ordre, les légendes et les textes alternatifs se règlent dans `archive` (dans `site/moon.js`). Un MP4 ne se charge qu’au clic sur « Lire la vidéo ». Les ajouts n’utilisent ni fichiers d’origine non optimisés ni piste commerciale.
Le mode de test `MOON_BROWSER=webkit python test_moon.py` utilise le profil mobile Playwright sur WebKit ; cela ne remplace pas un Safari sur un téléphone physique.
