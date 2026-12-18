// stockage.js – version 2 : IndexedDB (même interface qu’à l’étape 2, plus les notes)
import { ouvrirBase, req, fin, lire, lireTout, ecrire, effacer, compter, parIndex, importer } from './db.js';
let db;
export async function initialiser() {
db = await ouvrirBase('gestetu', 4, (db, ancienne, tx) => {
if (ancienne < 1) { // version 1 : les étudiants
const s = db.createObjectStore('etudiants', { keyPath: 'matricule' });
s.createIndex('par_filiere', 'filiere');
s.createIndex('par_nom', 'nom');
}
if (ancienne < 2) { // version 2 : les notes
const n = db.createObjectStore('notes', { keyPath: ['matricule', 'matiere'] });
n.createIndex('par_etudiant', 'matricule');
}
if (ancienne < 3) { // version 3 : la file d’attente
const file = db.createObjectStore('file_attente', { keyPath: 'num', autoIncrement: true });
if (ancienne >= 1) tx.objectStore('etudiants').getAll().onsuccess = (ev) => {
for (const e of ev.target.result) // données déjà présentes : à envoyer
file.add({ action: 'enregistrer', matricule: e.matricule, etudiant: e });
};
}
if (ancienne < 4) db.createObjectStore('photos'); // clé externe : le matricule
});
if ((await compter(db, 'etudiants')) === 0) { // reprise des données de l’étape 2
const anciens = JSON.parse(localStorage.getItem('gestetu-etudiants') ?? 'null');
await importer(db, 'etudiants', anciens ?? await (await fetch('donnees.json')).json());
localStorage.removeItem('gestetu-etudiants');
}
}
export const tous = () => lireTout(db, 'etudiants');
/** Écriture locale ET opération à envoyer, dans la même transaction. */
export async function enregistrer(e) {
const tx = db.transaction(['etudiants', 'file_attente'], 'readwrite');
tx.objectStore('etudiants').put(e);
tx.objectStore('file_attente').add({ action: 'enregistrer', matricule: e.matricule, etudiant: e });
await fin(tx);
}
export const operationsEnAttente = () => lireTout(db, 'file_attente');
export const retirerOperation = (num) => effacer(db, 'file_attente', num);
export async function remplacerEtudiants(liste) {
const tx = db.transaction('etudiants', 'readwrite');
tx.objectStore('etudiants').clear();
for (const e of liste) tx.objectStore('etudiants').put(e);
await fin(tx);
}
export const notesDe = (matricule) => parIndex(db, 'notes', 'par_etudiant', matricule);
export const toutesLesNotes = () => lireTout(db, 'notes');
export const enregistrerNote = (note) => ecrire(db, 'notes', note);
/** Supprime l’étudiant ET ses notes dans une seule transaction (tout ou rien). */
export async function supprimer(matricule) {
const tx = db.transaction(['etudiants', 'notes', 'file_attente', 'photos'], 'readwrite');
tx.objectStore('etudiants').delete(matricule);
tx.objectStore('file_attente').add({ action: 'supprimer', matricule });
tx.objectStore('photos').delete(matricule);
const notes = tx.objectStore('notes');
for (const cle of await req(notes.index('par_etudiant').getAllKeys(matricule))) notes.delete(cle);
await fin(tx);
}
export async function exporter() {
return { version: 1, etudiants: await tous(), notes: await toutesLesNotes() };
}
export async function importerTout(sauvegarde) {
await importer(db, 'etudiants', sauvegarde.etudiants);
await importer(db, 'notes', sauvegarde.notes);
}
export const photoDe = (matricule) => lire(db, 'photos', matricule);
export const enregistrerPhoto = (matricule, blob) => ecrire(db, 'photos', blob, matricule);
