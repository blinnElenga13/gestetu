// etudiants.js – règles de gestion (fonctions pures, sans DOM : testables avec Node)
export const FILIERES = { GL: 'Génie logiciel', RT: 'Réseaux et télécoms', IG: 'Informatique de gestion' };
/** Renvoie la liste des erreurs d’un étudiant (tableau vide si tout est correct). */
export function valider(e) {
const erreurs = [];
if (!/^[A-Z]{2}\d-\d{3}$/.test(e.matricule)) erreurs.push('Matricule attendu : GL3-001');
if (!e.nom.trim() || !e.prenom.trim()) erreurs.push('Nom et prénom obligatoires');
if (!(e.filiere in FILIERES)) erreurs.push('Filière inconnue');
if (e.telephone && !/^(\+242)?0[4-6]\d{7}$/.test(e.telephone.replace(/\s/g, '')))
erreurs.push('Téléphone attendu : 06 123 4567');
return erreurs;
}
const simplifier = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Filtre par texte (nom, prénom, matricule, sans tenir compte des accents) et par filière. */
export function rechercher(etudiants, texte, filiere = '') {
const t = simplifier(texte.trim());
return etudiants.filter((e) => (!filiere || e.filiere === filiere) &&
simplifier(`${e.matricule} ${e.nom} ${e.prenom}`).includes(t));
}
export const trier = (etudiants) => [...etudiants].sort((a, b) =>
a.nom.localeCompare(b.nom, 'fr') || a.prenom.localeCompare(b.prenom, 'fr'));
export const MATIERES = {
PWA: { libelle: 'Développement PWA', coef: 4 }, BDD: { libelle: 'Bases de données', coef: 3 },
ALG: { libelle: 'Algorithmique', coef: 3 }, ANG: { libelle: 'Anglais technique', coef: 2 },
};
/** Moyenne pondérée par les coefficients, arrondie au centième ; null s’il n’y a aucune note. */
export function moyenne(notes) {
const coefs = notes.reduce((s, n) => s + MATIERES[n.matiere].coef, 0);
if (coefs === 0) return null;
const total = notes.reduce((s, n) => s + n.note * MATIERES[n.matiere].coef, 0);
return Math.round((total / coefs) * 100) / 100;
}
/** Effectif et moyenne de chaque filière : { GL: { effectif: 4, moyenne: 13.08 }, ... } */
export function statistiques(etudiants, notes) {
const resultat = {};
for (const code of Object.keys(FILIERES)) {
const membres = etudiants.filter((e) => e.filiere === code);
const moyennes = membres
.map((e) => moyenne(notes.filter((n) => n.matricule === e.matricule)))
.filter((m) => m !== null);
resultat[code] = {
effectif: membres.length,
moyenne: moyennes.length ? Math.round(moyennes.reduce((a, b) => a + b, 0) / moyennes.length * 100) / 100 :
null,
};
}
return resultat;
}
