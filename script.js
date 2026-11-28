const URL_CSV_GOOGLE_SHEETS = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTyfe14L-oc9bOD8x1-_XWh-NxRpuX3cc253QcygyciAbCQ55JGzJMqreJn29Ssmo-QfQVB0VN8nD5-/pub?output=csv";
const INTERVALLE_MISE_A_JOUR = 60_000;

const searchInput = document.getElementById("searchInput");
const jeux = [
    { body: document.getElementById("valorantBody"), gid: "1869717997", donnees: [], erreur: null },
    { body: document.getElementById("rocketLeagueBody"), gid: "896340559", donnees: [], erreur: null },
    { body: document.getElementById("fortniteBody"), gid: "1739693508", donnees: [], erreur: null }
];

let toutesLesDonnees = [];
let erreurGlobale = null;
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

    const rangs = calculerRangs(donnees);
    donnees.forEach((ligne, index) => {
        const tr = document.createElement("tr");
        afficherLigne(tr, ligne, index, rangs[index]);
        body.appendChild(tr);
    });
}

function comparerPseudo(a, b) {
    return a.pseudo.localeCompare(b.pseudo, "fr");
}

function calculerRangs(donnees) {
    const rangs = [];
    donnees.forEach((ligne, index) => {
        const precedente = donnees[index - 1];
        const rang = precedente &&
            precedente.points === ligne.points &&
            precedente.wins === ligne.wins
            ? rangs[index - 1]
            : index + 1;
        rangs.push(rang);
    });
    return rangs;
}

function actualiserAffichage() {
    const recherche = searchInput.value.trim().toLocaleLowerCase("fr");
    const filtrees = toutesLesDonnees.filter(ligne =>
        ligne.pseudo.toLocaleLowerCase("fr").includes(recherche)
    );
    if (erreurGlobale) {
        const message = `Erreur de chargement : ${erreurGlobale.message}`;
        afficherMessage(document.getElementById("overallBody"), 5, message);
        afficherMessage(document.getElementById("winsBody"), 4, message);
        afficherMessage(document.getElementById("pointsBody"), 4, message);
    } else {
        afficherClassementsGlobaux(filtrees);
    }

    jeux.forEach(jeu => {
        if (jeu.erreur) {
            afficherMessage(jeu.body, 5, `Erreur de chargement : ${jeu.erreur.message}`);
            return;
        }

        const joueurs = jeu.donnees.filter(ligne =>
            ligne.pseudo.toLocaleLowerCase("fr").includes(recherche)
        );
        afficherClassementJeu(jeu.body, joueurs);
    });
}

function afficherClassementsGlobaux(donnees) {
    const overall = [...donnees].sort((a, b) =>
        (a.rang || Number.MAX_SAFE_INTEGER) - (b.rang || Number.MAX_SAFE_INTEGER) ||
        b.score100 - a.score100 ||
        b.points - a.points ||
        b.wins - a.wins ||
        a.indexTri - b.indexTri ||
        comparerPseudo(a, b)
    );
    const parWins = [...donnees].sort((a, b) =>
        b.wins - a.wins ||
        b.points - a.points ||
        comparerPseudo(a, b)
    );
    const parPoints = [...donnees].sort((a, b) =>
        b.points - a.points ||
        b.wins - a.wins ||
        comparerPseudo(a, b)
    );

    afficherTableau(
        document.getElementById("overallBody"),
        5,
        overall,
        "Aucun joueur dans la feuille pour le moment.",
        (tr, ligne, index, rang) => {
            creerCellule(tr, `#${rang}`);
            creerCellule(tr, ligne.pseudo);
            creerCellule(tr, ligne.points);
            creerCellule(tr, ligne.wins);
            creerCellule(tr, ligne.score100);
        }
    );
    afficherTableau(
        document.getElementById("winsBody"),
        4,
        parWins,
        "Aucun joueur dans la feuille pour le moment.",
        (tr, ligne, index, rang) => {
            creerCellule(tr, `#${rang}`);
            creerCellule(tr, ligne.pseudo);
            creerCellule(tr, ligne.wins);
            creerCellule(tr, ligne.score100);
        }
    );
    afficherTableau(
        document.getElementById("pointsBody"),
        4,
        parPoints,
        "Aucun joueur dans la feuille pour le moment.",
        (tr, ligne, index, rang) => {
            creerCellule(tr, `#${rang}`);
            creerCellule(tr, ligne.pseudo);
            creerCellule(tr, ligne.points);
            creerCellule(tr, ligne.score100);
        }
    );

}

function afficherClassementJeu(body, donnees) {
    const joueurs = [...donnees].sort((a, b) =>
        b.points - a.points ||
        b.wins - a.wins ||
        comparerPseudo(a, b)
    );

    afficherTableau(
        body,
        5,
        joueurs,
        "Aucun joueur dans la feuille pour le moment.",
        (tr, ligne, index, rang) => {
            creerCellule(tr, `#${rang}`);
            creerCellule(tr, ligne.pseudo);
            creerCellule(tr, ligne.points);
            creerCellule(tr, ligne.wins);
            creerCellule(tr, ligne.score100);
        }
    );
}

async function chargerDonnees(url) {
    const reponse = await fetch(url, { cache: "no-store" });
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
    const indexColonne = (...noms) => entetes.findIndex(entete => noms.includes(entete));
    const colonnes = {
        rang: indexColonne("rang"),
        pseudo: indexColonne("pseudo"),
        points: indexColonne("points", "totalpts"),
        wins: indexColonne("wins"),
        score100: indexColonne("score100"),
        indexTri: indexColonne("indexdetri")
    };

    if (colonnes.pseudo < 0 || colonnes.points < 0 || colonnes.wins < 0) {
        throw new Error("Colonnes « Pseudo », « Points » ou « Wins » introuvables");
    }

    return toutesLignes.slice(indexEntete + 1).map(ligne => {
        const cellules = decouperLigneCSV(ligne);
        const valeur = index => index >= 0 ? cellules[index] || "" : "";
        return {
            rang: parseNombre(valeur(colonnes.rang)),
            pseudo: valeur(colonnes.pseudo).trim(),
            points: parseNombre(valeur(colonnes.points)),
            wins: parseNombre(valeur(colonnes.wins)),
            score100: parseNombre(valeur(colonnes.score100)),
            indexTri: parseNombre(valeur(colonnes.indexTri))
        };
    }).filter(ligne => ligne.pseudo !== "");
}

async function chargerLeaderboard() {
    if (chargementEnCours) return;
    chargementEnCours = true;

    try {
        const resultats = await Promise.allSettled([
            chargerDonnees(URL_CSV_GOOGLE_SHEETS),
            ...jeux.map(jeu => chargerDonnees(`${URL_CSV_GOOGLE_SHEETS}&gid=${jeu.gid}`))
        ]);
        const resultatGlobal = resultats[0];

        if (resultatGlobal.status === "fulfilled") {
            toutesLesDonnees = resultatGlobal.value;
            erreurGlobale = null;
        } else {
            erreurGlobale = resultatGlobal.reason;
            console.error("Erreur de chargement du classement global :", erreurGlobale);
        }

        jeux.forEach((jeu, index) => {
            const resultat = resultats[index + 1];
            if (resultat.status === "fulfilled") {
                jeu.donnees = resultat.value;
                jeu.erreur = null;
            } else {
                jeu.erreur = resultat.reason;
                console.error("Erreur de chargement d'un classement par jeu :", jeu.erreur);
            }
        });

        actualiserAffichage();
    } finally {
        chargementEnCours = false;
    }
}

searchInput.addEventListener("input", () => {
    actualiserAffichage();
});

chargerLeaderboard();
window.setInterval(chargerLeaderboard, INTERVALLE_MISE_A_JOUR);
