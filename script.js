const URL_CSV_GOOGLE_SHEETS = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTyfe14L-oc9bOD8x1-_XWh-NxRpuX3cc253QcygyciAbCQ55JGzJMqreJn29Ssmo-QfQVB0VN8nD5-/pub?output=csv";
const INTERVALLE_MISE_A_JOUR = 60_000;

const searchInput = document.getElementById("searchInput");
const pageActive = document.body.dataset.page;
const configurationJeux = {
    valorant: { body: document.getElementById("valorantBody"), gid: "1869717997", nom: "Valorant", page: "valorant.html" },
    rocketleague: { body: document.getElementById("rocketLeagueBody"), gid: "896340559", nom: "Rocket League", page: "rocketleague.html" },
    fortnite: { body: document.getElementById("fortniteBody"), gid: "1739693508", nom: "Fortnite", page: "fortnite.html" }
};
const jeuActif = configurationJeux[pageActive];

let toutesLesDonnees = [];
let erreurGlobale = null;
let donneesJeu = [];
let erreurJeu = null;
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

function creerLienProfil(tr, pseudo) {
    const td = document.createElement("td");
    const lien = document.createElement("a");
    lien.className = "player-link";
    lien.href = `profile.html?pseudo=${encodeURIComponent(pseudo)}`;
    lien.textContent = pseudo;
    td.appendChild(lien);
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

function afficherTableau(body, colonnes, donnees, messageVide, afficherLigne, memeRang) {
    body.replaceChildren();

    if (donnees.length === 0) {
        afficherMessage(body, colonnes, messageVide);
        return;
    }

    const rangs = calculerRangs(donnees, memeRang);
    const classesParRang = {
        1: "rank-gold",
        2: "rank-silver",
        3: "rank-bronze"
    };
    donnees.forEach((ligne, index) => {
        const tr = document.createElement("tr");
        const classeRang = classesParRang[rangs[index]];
        if (classeRang) {
            tr.classList.add(classeRang);
        }
        afficherLigne(tr, ligne, index, rangs[index]);
        body.appendChild(tr);
    });
}

function comparerPseudo(a, b) {
    return a.pseudo.localeCompare(b.pseudo, "fr");
}

function calculerRangs(donnees, memeRang) {
    const rangs = [];
    donnees.forEach((ligne, index) => {
        const precedente = donnees[index - 1];
        const rang = precedente && memeRang(precedente, ligne)
            ? rangs[index - 1]
            : (rangs[index - 1] || 0) + 1;
        rangs.push(rang);
    });
    return rangs;
}

function actualiserAffichage() {
    const recherche = searchInput.value.trim().toLocaleLowerCase("fr");
    const filtrees = (pageActive === "overall" ? toutesLesDonnees : donneesJeu).filter(ligne =>
        ligne.pseudo.toLocaleLowerCase("fr").includes(recherche)
    );

    if (pageActive === "overall") {
        if (erreurGlobale) {
            const message = `Erreur de chargement : ${erreurGlobale.message}`;
            afficherMessage(document.getElementById("overallBody"), 5, message);
            afficherMessage(document.getElementById("winsBody"), 4, message);
            afficherMessage(document.getElementById("pointsBody"), 4, message);
            return;
        }

        afficherClassementsGlobaux(filtrees);
    } else {
        if (!jeuActif) {
            console.error(`Configuration de classement introuvable pour la page « ${pageActive} ».`);
            return;
        }
        if (erreurJeu) {
            afficherMessage(jeuActif.body, 5, `Erreur de chargement : ${erreurJeu.message}`);
            return;
        }
        afficherClassementJeu(jeuActif.body, filtrees);
    }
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
            creerLienProfil(tr, ligne.pseudo);
            creerCellule(tr, ligne.points);
            creerCellule(tr, ligne.wins);
            creerCellule(tr, ligne.score100);
        },
        (a, b) => a.rang > 0 && b.rang > 0
            ? a.rang === b.rang
            : a.points === b.points && a.wins === b.wins && a.score100 === b.score100
    );
    afficherTableau(
        document.getElementById("winsBody"),
        4,
        parWins,
        "Aucun joueur dans la feuille pour le moment.",
        (tr, ligne, index, rang) => {
            creerCellule(tr, `#${rang}`);
            creerLienProfil(tr, ligne.pseudo);
            creerCellule(tr, ligne.wins);
            creerCellule(tr, ligne.score100);
        },
        (a, b) => a.wins === b.wins
    );
    afficherTableau(
        document.getElementById("pointsBody"),
        4,
        parPoints,
        "Aucun joueur dans la feuille pour le moment.",
        (tr, ligne, index, rang) => {
            creerCellule(tr, `#${rang}`);
            creerLienProfil(tr, ligne.pseudo);
            creerCellule(tr, ligne.points);
            creerCellule(tr, ligne.score100);
        },
        (a, b) => a.points === b.points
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
            creerLienProfil(tr, ligne.pseudo);
            creerCellule(tr, ligne.points);
            creerCellule(tr, ligne.wins);
            creerCellule(tr, ligne.score100);
        },
        (a, b) => a.points === b.points && a.wins === b.wins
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
        if (pageActive === "overall") {
            try {
                toutesLesDonnees = await chargerDonnees(URL_CSV_GOOGLE_SHEETS);
                erreurGlobale = null;
            } catch (erreur) {
                erreurGlobale = erreur;
                console.error("Erreur de chargement du classement global :", erreurGlobale);
            }
        } else {
            if (!jeuActif) {
                console.error(`Configuration de classement introuvable pour la page « ${pageActive} ».`);
                return;
            }
            try {
                donneesJeu = await chargerDonnees(`${URL_CSV_GOOGLE_SHEETS}&gid=${jeuActif.gid}`);
                erreurJeu = null;
            } catch (erreur) {
                erreurJeu = erreur;
                console.error("Erreur de chargement du classement par jeu :", erreurJeu);
            }
        }

        actualiserAffichage();
    } finally {
        chargementEnCours = false;
    }
}

async function chargerProfil() {
    const pseudo = new URLSearchParams(window.location.search).get("pseudo")?.trim();
    const pseudoElement = document.getElementById("profilePseudo");
    const statusElement = document.getElementById("profileStatus");
    const gamesList = document.getElementById("profileGames");
    const errorElement = document.getElementById("profileError");

    if (!pseudo) {
        statusElement.textContent = "Aucun pseudo n’a été indiqué. Ouvre cette page depuis un classement.";
        return;
    }

    document.title = `Profil de ${pseudo}`;
    pseudoElement.textContent = pseudo;
    statusElement.textContent = "Recherche des jeux auxquels ce joueur a participé…";

    const jeux = Object.values(configurationJeux);
    const resultats = await Promise.allSettled(
        jeux.map(jeu => chargerDonnees(`${URL_CSV_GOOGLE_SHEETS}&gid=${jeu.gid}`))
    );
    const pseudoNormalise = pseudo.toLocaleLowerCase("fr");
    const participations = [];
    const erreurs = [];

    resultats.forEach((resultat, index) => {
        if (resultat.status === "rejected") {
            erreurs.push(resultat.reason);
            return;
        }

        const joueurTrouve = resultat.value.some(joueur =>
            joueur.pseudo.toLocaleLowerCase("fr") === pseudoNormalise
        );
        if (joueurTrouve) {
            participations.push(jeux[index]);
        }
    });

    gamesList.replaceChildren();
    participations.forEach(jeu => {
        const item = document.createElement("li");
        const lien = document.createElement("a");
        lien.href = jeu.page;
        lien.textContent = jeu.nom;
        item.appendChild(lien);
        gamesList.appendChild(item);
    });

    if (erreurs.length > 0) {
        errorElement.hidden = false;
        errorElement.textContent = `Certaines feuilles n’ont pas pu être vérifiées : ${erreurs.map(erreur => erreur.message).join("; ")}`;
        console.error("Erreur de chargement des feuilles du profil :", erreurs);
        statusElement.textContent = participations.length > 0
            ? "Jeux trouvés dans les feuilles chargées :"
            : "Impossible de vérifier les participations pour le moment.";
    } else {
        statusElement.textContent = participations.length > 0
            ? "Jeux auxquels ce joueur a participé :"
            : "Aucune participation trouvée pour ce pseudo.";
    }
}

if (pageActive === "profile") {
    chargerProfil();
} else {
    searchInput.addEventListener("input", () => {
        actualiserAffichage();
    });

    chargerLeaderboard();
    window.setInterval(chargerLeaderboard, INTERVALLE_MISE_A_JOUR);
}
