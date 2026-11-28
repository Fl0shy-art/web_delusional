const URL_CSV_GOOGLE_SHEETS = "https://docs.google.com/spreadsheets/d/e/2PACX-1vTyfe14L-oc9bOD8x1-_XWh-NxRpuX3cc253QcygyciAbCQ55JGzJMqreJn29Ssmo-QfQVB0VN8nD5-/pub?output=csv";

const tableBody = document.getElementById("tableBody");
const searchInput = document.getElementById("searchInput");

let toutesLesDonnees = [];

function decouperLigneCSV(ligne) {
    const resultat = [];
    let courant = "";
    let entreGuillemets = false;

    for (let i = 0; i < ligne.length; i++) {
        const char = ligne[i];
        if (char === '"') {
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

async function chargerLeaderboard() {
    try {
        const reponse = await fetch(URL_CSV_GOOGLE_SHEETS, { cache: "no-store" });
        if (!reponse.ok) {
            throw new Error(`HTTP ${reponse.status}`);
        }

        const texteCSV = await reponse.text();
        const toutesLignes = texteCSV.split(/\r?\n/).filter(ligne => ligne.trim() !== "");

        // Trouve automatiquement la ligne d'en-tête "Rang,Pseudo,..."
        const indexEntete = toutesLignes.findIndex(l =>
            decouperLigneCSV(l.replace(/^\uFEFF/, ""))[0]?.toLowerCase() === "rang"
        );

        if (indexEntete < 0) {
            throw new Error("En-têtes du classement introuvables dans la feuille");
        }

        const lignesDonnees = toutesLignes.slice(indexEntete + 1);

        toutesLesDonnees = lignesDonnees.map(ligne => {
            const cols = decouperLigneCSV(ligne);
            const rang = cols[0]?.trim() || "";
            const pseudo = cols[1]?.trim() || "";
            return {
                rangCSV: rang,
                pseudo,
                points: parseNombre(cols[2]),
                wins: parseNombre(cols[3]),
                partPoints: cols[4] || "0%",
                partWins: cols[5] || "0%",
                score100: parseNombre(cols[6]),
                indexTri: parseNombre(cols[7])
            };
        }).filter(item => item.pseudo !== "");

        afficherClassement(toutesLesDonnees);
    } catch (erreur) {
        tableBody.innerHTML = `<tr><td colspan="7">Erreur de chargement : ${erreur.message}</td></tr>`;
    }
}

function afficherClassement(donnees) {
    const triees = [...donnees].sort((a, b) => {
        if (b.indexTri !== a.indexTri) return b.indexTri - a.indexTri;
        if (b.score100 !== a.score100) return b.score100 - a.score100;
        return b.points - a.points;
    });

    tableBody.innerHTML = "";

    if (triees.length === 0) {
        const tr = document.createElement("tr");
        const td = document.createElement("td");
        td.colSpan = 7;
        td.textContent = donnees === toutesLesDonnees
            ? "Aucun joueur dans la feuille pour le moment."
            : "Aucun pseudo ne correspond à cette recherche.";
        tr.appendChild(td);
        tableBody.appendChild(tr);
        return;
    }

    triees.forEach((ligne, index) => {
        const tr = document.createElement("tr");
        creerCellule(tr, `#${ligne.rangCSV || index + 1}`);
        creerCellule(tr, ligne.pseudo);
        creerCellule(tr, ligne.points);
        creerCellule(tr, ligne.wins);
        creerCellule(tr, ligne.partPoints);
        creerCellule(tr, ligne.partWins);
        creerCellule(tr, ligne.score100);
        tableBody.appendChild(tr);
    });
}

searchInput.addEventListener("input", (e) => {
    const recherche = e.target.value.toLowerCase();
    const filtrees = toutesLesDonnees.filter(item =>
        item.pseudo.toLowerCase().includes(recherche)
    );
    afficherClassement(filtrees);
});

chargerLeaderboard();