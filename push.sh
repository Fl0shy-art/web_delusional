#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if [[ $# -ne 1 || -z "$1" ]]; then
    echo "Usage : ./push.sh \"message du commit\"" >&2
    exit 1
fi

if ! git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    echo "Erreur : ce dossier n'est pas un dépôt Git." >&2
    exit 1
fi

if ! git remote get-url origin >/dev/null 2>&1; then
    echo "Erreur : aucun remote 'origin' n'est configuré."
    echo "Configure-le avec : git remote add origin <URL_DU_DEPOT_GITHUB>" >&2
    exit 1
fi

branch=$(git branch --show-current)
if [[ -z "$branch" ]]; then
    echo "Erreur : impossible de pousser depuis un HEAD détaché." >&2
    exit 1
fi

echo "Fichiers actuellement modifiés :"
git status --short
echo
echo "Ce script va ajouter tous les changements du dépôt, créer un commit,"
echo "puis pousser la branche '$branch' vers origin."
read -r -p "Continuer ? [y/N] " confirmation
if [[ ! "$confirmation" =~ ^[Yy]$ ]]; then
    echo "Opération annulée."
    exit 0
fi

git add --all
if git diff --cached --quiet; then
    echo "Aucun changement à committer."
    exit 0
fi

git commit -m "$1"
git push --set-upstream origin "$branch"
