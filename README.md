# Lancer la page

Le projet utilise un petit serveur local Python pour afficher `index.html`.
Python 3 doit être installé.

## Pages disponibles

- `index.html` : accueil et navigation
- `overall.html` : classements globaux
- `valorant.html`, `rocketleague.html` et `fortnite.html` : classements individuels
- Clique sur un pseudo d’un classement pour ouvrir son profil et voir ses jeux.

## Linux

Dans un terminal ouvert dans le dossier du projet, lance :

```bash
./serve.py
```

Tu peux aussi utiliser `python3 serve.py`.

## Windows

Dans une invite de commandes ou PowerShell ouverte dans le dossier du projet, lance :

```powershell
py serve.py
```

Si la commande `py` n'est pas disponible, essaie `python serve.py`.

Le navigateur ouvre automatiquement le site à l'adresse affichée dans le terminal.
Le serveur utilise le port `8000` s'il est libre ; sinon, il en choisit un autre.
Utilise toujours l'adresse affichée, qui ouvre une version fraîche de la page.

Pour arrêter le serveur, appuie sur `Ctrl+C` dans le terminal.
