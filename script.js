const URL_CSV_GOOGLE_SHEETS = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTyfe14L-oc9bOD8x1-_XWh-NxRpuX3cc253QcygyciAbCQ55JGzJMqreJn29Ssmo-QfQVB0VN8nD5-/pub?output=csv";
const INTERVALLE_MISE_A_JOUR = 60_000;

const searchInput = document.getElementById("searchInput");
const dataHint = document.getElementById("dataHint");
const jeux = [
    { nom: "valorant", body: document.getElementById("valorantBody") },
    { nom: "rocketleague", body: document.getElementById("rocketLeagueBody") },
    { nom: "fortnite", body: document.getElementById("fortniteBody") }
];

let toutesLesDonnees = [];
let possedeColonneJeu = false;
let chargementEnCours = false;

function decouperLigneCSV(ligne) {
    const resultat = [];
    let courant = "";
    let entreGuillemets = false;

    for (let i = 0; i < ligne.length; i++) {
        const char = ligne[i];
        if (char === '"' && entreGuillemets && ligne[i + 1] === '"') {
            courant += '"';
            i++;
        } else if (char === '"') {
            entreGuillemets = !entreGuillemets;
        } else if (char === "," && !entreGuillemets) {
            resultat.push(courant.trim());
            courant = "";
        } else {
            courant += char;
        }
    }

    resultat.push(courant.trim());
    return resultat;
}

function normaliserEntete(valeur) {
    return valeur
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "");
}

function normaliserJeu(valeur) {
    return normaliserEntete(valeur);
}

function parseNombre(valeur) {
    if (!valeur) return 0;
    const nettoye = valeur
        .replace("%", "")
        .replace(/\u00a0|\s+/g, "")
        .replace(",", ".");
    const num = Number(nettoye);
    return Number.isNaN(num) ? 0 : num;
}

function creerCellule(tr, texte) {
    const td = document.createElement("td");
    td.textContent = texte;
    tr.appendChild(td);
}

function afficherMessage(body, colonnes, message) {
    body.replaceChildren();
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = colonnes;
    td.textContent = message;
    tr.appendChild(td);
    body.appendChild(tr);
}

function afficherTableau(body, colonnes, donnees, messageVide, afficherLigne) {
    body.replaceChildren();

    if (donnees.length === 0) {
        afficherMessage(body, colonnes, messageVide);
        return;
    }

    donnees.forEach((ligne, index) => {
        const tr = document.createElement("tr");
        afficherLigne(tr, ligne, index);
        body.appendChild(tr);
    });
}

function comparerPseudo(a, b) {
    return a.pseudo.localeCompare(b.pseudo, "fr");
}

function actualiserAffichage() {
    const recherche = searchInput.value.trim().toLocaleLowerCase("fr");
    const filtrees = toutesLesDonnees.filter(ligne =>
        ligne.pseudo.toLocaleLowerCase("fr").includes(recherche)
    );
    afficherClassements(filtrees);
}

function afficherClassements(donnees) {
    const overall = [...donnees].sort((a, b) =>
        b.indexTri - a.indexTri ||
        b.score100 - a.score100 ||
        b.points - a.points ||
        comparerPseudo(a, b)
    );
    const parWins = [...donnees].sort((a, b) =>
        b.wins - a.wins ||
        b.score100 - a.score100 ||
        b.points - a.points ||
        comparerPseudo(a, b)
    );
    const parPoints = [...donnees].sort((a, b) =>
        b.points - a.points ||
        b.wins - a.wins ||
        b.score100 - a.score100 ||
        comparerPseudo(a, b)
    );

    afficherTableau(
        document.getElementById("overallBody"),
        5,
        overall,
        "Aucun joueur dans la feuille pour le moment.",
        (tr, ligne, index) => {
            creerCellule(tr, `#${index + 1}`);
            creerCellule(tr, ligne.pseudo);
            creerCellule(tr, ligne.points);
            creerCellule(tr, ligne.wins);
            creerCellule(tr, ligne.score100);
        }
    );
    afficherTableau(
        document.getElementById("winsBody"),
        3,
        parWins,
        "Aucun joueur dans la feuille pour le moment.",
        (tr, ligne, index) => {
            creerCellule(tr, `#${index + 1}`);
            creerCellule(tr, ligne.pseudo);
            creerCellule(tr, ligne.wins);
        }
    );
    afficherTableau(
        document.getElementById("pointsBody"),
        3,
        parPoints,
        "Aucun joueur dans la feuille pour le moment.",
        (tr, ligne, index) => {
            creerCellule(tr, `#${index + 1}`);
            creerCellule(tr, ligne.pseudo);
            creerCellule(tr, ligne.points);
        }
    );

    jeux.forEach(({ nom, body }) => {
        const joueurs = possedeColonneJeu
            ? donnees
                .filter(ligne => normaliserJeu(ligne.jeu) === nom)
                .sort((a, b) =>
                    b.points - a.points ||
                    b.wins - a.wins ||
                    comparerPseudo(a, b)
                )
            : [];
        const messageVide = possedeColonneJeu
            ? "Aucun joueur enregistré pour ce jeu."
            : "Ajoute une colonne « Jeu » dans la feuille pour alimenter ce tableau.";

        afficherTableau(body, 4, joueurs, messageVide, (tr, ligne, index) => {
            creerCellule(tr, `#${index + 1}`);
            creerCellule(tr, ligne.pseudo);
            creerCellule(tr, ligne.points);
            creerCellule(tr, ligne.wins);
        });
    });

    dataHint.hidden = possedeColonneJeu;
}

async function chargerLeaderboard() {
    if (chargementEnCours) return;
    chargementEnCours = true;

    try {
        const reponse = await fetch(URL_CSV_GOOGLE_SHEETS, { cache: "no-store" });
        if (!reponse.ok) {
            throw new Error(`HTTP ${reponse.status}`);
        }

        const texteCSV = await reponse.text();
        const toutesLignes = texteCSV.split(/\r?\n/).filter(ligne => ligne.trim() !== "");
        const indexEntete = toutesLignes.findIndex(ligne =>
            decouperLigneCSV(ligne.replace(/^\uFEFF/, ""))[0]?.toLowerCase() === "rang"
        );

        if (indexEntete < 0) {
            throw new Error("En-têtes du classement introuvables dans la feuille");
        }

        const entetes = decouperLigneCSV(toutesLignes[indexEntete].replace(/^\uFEFF/, ""))
            .map(normaliserEntete);
        const indexColonne = nom => entetes.indexOf(nom);
        const colonnes = {
            pseudo: indexColonne("pseudo"),
            points: indexColonne("points"),
            wins: indexColonne("wins"),
            score100: indexColonne("score100"),
            indexTri: indexColonne("indexdetri"),
            jeu: entetes.findIndex(entete => entete === "jeu" || entete === "game")
        };

        if (colonnes.pseudo < 0) {
            throw new Error("La colonne « Pseudo » est introuvable dans la feuille");
        }

        possedeColonneJeu = colonnes.jeu >= 0;
        toutesLesDonnees = toutesLignes.slice(indexEntete + 1).map(ligne => {
            const cellules = decouperLigneCSV(ligne);
            const valeur = index => index >= 0 ? cellules[index] || "" : "";
            return {
                pseudo: valeur(colonnes.pseudo).trim(),
                points: parseNombre(valeur(colonnes.points)),
                wins: parseNombre(valeur(colonnes.wins)),
                score100: parseNombre(valeur(colonnes.score100)),
                indexTri: parseNombre(valeur(colonnes.indexTri)),
                jeu: valeur(colonnes.jeu).trim()
            };
        }).filter(ligne => ligne.pseudo !== "");

        actualiserAffichage();
    } catch (erreur) {
        console.error("Erreur de chargement du leaderboard :", erreur);
        const message = `Erreur de chargement : ${erreur.message}`;
        afficherMessage(document.getElementById("overallBody"), 5, message);
        afficherMessage(document.getElementById("winsBody"), 3, message);
        afficherMessage(document.getElementById("pointsBody"), 3, message);
        jeux.forEach(({ body }) => afficherMessage(body, 4, message));
    } finally {
        chargementEnCours = false;
    }
}

searchInput.addEventListener("input", () => {
    actualiserAffichage();
});

chargerLeaderboard();
window.setInterval(chargerLeaderboard, INTERVALLE_MISE_A_JOUR);
