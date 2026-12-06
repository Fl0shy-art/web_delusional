# Lancer la page

Le projet utilise un petit serveur local Python pour afficher `index.html`.
Python 3 doit être installé.

## Pages disponibles

- `index.html` : accueil et navigation
- `overall.html` : classements globaux
- `valorant.html`, `rocketleague.html` et `fortnite.html` : classements individuels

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

Le navigateur ouvre automatiquement le site à `http://127.0.0.1:8000/`.
Si ce port est déjà utilisé, le serveur en choisit un autre et affiche l'adresse
à utiliser dans le terminal.

Pour arrêter le serveur, appuie sur `Ctrl+C` dans le terminal.
