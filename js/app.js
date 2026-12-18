// app.js – contrôleur de l’interface
import { FILIERES, MATIERES, valider, rechercher, trier, moyenne, statistiques } from './etudiants.js';
import { demarrerRouteur } from './routeur.js';
import * as stockage from './stockage.js';
import { synchroniser } from './sync.js';
import { reduirePhoto, partager, notifier, vibrer } from './natif.js';
const $ = (selecteur) => document.querySelector(selecteur);
let etudiants = [];
const nombre = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const heure = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });
function remplirFilieres(select) {
for (const [code, libelle] of Object.entries(FILIERES)) select.add(new Option(libelle, code));
}
function creerCarte(e) { // aucun innerHTML : protection contre le XSS
const li = document.createElement('li');
li.className = 'carte';
li.dataset.matricule = e.matricule;
const nom = document.createElement('strong');
nom.textContent = `${e.nom} ${e.prenom}`;
const infos = document.createElement('small');
infos.textContent = `${e.matricule}· ${FILIERES[e.filiere]}`;
const bouton = document.createElement('button');
bouton.className = 'supprimer';
bouton.textContent = 'Supprimer';
bouton.setAttribute('aria-label', `Supprimer ${e.nom} ${e.prenom}`);
li.append(nom, infos, bouton);
return li;
}
function afficher() {
const visibles = trier(rechercher(etudiants, $('#recherche').value, $('#filtre-filiere').value));
$('#liste').replaceChildren(...visibles.map(creerCarte));
$('#compteur').textContent = `${visibles.length} étudiant(s)`;
}
async function recharger() {
etudiants = await stockage.tous();
afficher();
if (location.hash === '#/stats') afficherStats(); // statistiques toujours à jour
}
$('#formulaire').addEventListener('submit', async (ev) => {
ev.preventDefault(); // pas de rechargement de la page
const e = Object.fromEntries(new FormData(ev.target));
e.matricule = e.matricule.trim().toUpperCase();
e.nom = e.nom.trim().toUpperCase();
const erreurs = valider(e);
if (etudiants.some((x) => x.matricule === e.matricule)) erreurs.push('Ce matricule existe déjà');
$('#erreur').textContent = erreurs.join('· ');
if (erreurs.length) return;
await stockage.enregistrer(e);
lancerSynchro();
ev.target.reset();
await recharger();
$('#message').textContent = `${e.nom} ${e.prenom} a été ajouté(e).`;
location.hash = '#/liste';
});
$('#liste').addEventListener('click', async (ev) => { // délégation d’événements
const bouton = ev.target.closest('button.supprimer');
if (!bouton) return;
const matricule = bouton.closest('li').dataset.matricule;
if (confirm(`Supprimer l’étudiant ${matricule} ?`)) {
await stockage.supprimer(matricule);
lancerSynchro();
await recharger();
}
});
$('#recherche').addEventListener('input', afficher);
$('#filtre-filiere').addEventListener('change', afficher);
remplirFilieres($('#filtre-filiere'));
remplirFilieres($('#formulaire select[name=filiere]'));
await stockage.initialiser(); // await au niveau du module
await recharger();
// --- Étape 3 : installation
let invitation = null;
window.addEventListener('beforeinstallprompt', (ev) => {
ev.preventDefault(); // on garde l’invitation pour plus tard
invitation = ev;
$('#installer').hidden = false;
});
$('#installer').addEventListener('click', async () => {
invitation.prompt();
await invitation.userChoice; // 'accepted' ou 'dismissed'
invitation = null;
$('#installer').hidden = true;
});
window.addEventListener('appinstalled', () => { $('#installer').hidden = true; });
const modeInstalle = matchMedia('(display-mode: standalone)').matches;
document.body.classList.toggle('installee', modeInstalle);
// --- Étape 4 : service worker et mises à jour
if ('serviceWorker' in navigator) {
navigator.serviceWorker.register('sw.js').then((reg) => {
const proposer = (sw) => {
$('#maj').hidden = false;
$('#maj button').onclick = () => sw.postMessage('activer');
};
if (reg.waiting && navigator.serviceWorker.controller) proposer(reg.waiting);
reg.addEventListener('updatefound', () => {
const nouveau = reg.installing;
nouveau.addEventListener('statechange', () => {
if (nouveau.state === 'installed' && navigator.serviceWorker.controller) proposer(nouveau);
});
});
});
let dejaRecharge = !navigator.serviceWorker.controller; // 1re visite : pas de rechargement
navigator.serviceWorker.addEventListener('controllerchange', () => {
if (!dejaRecharge) { dejaRecharge = true; location.reload(); }
});
}
// --- Étape 6 : fiche de l’étudiant, notes et sauvegarde
let ficheCourante = null;
async function ouvrirFiche(matricule) {
const e = etudiants.find((x) => x.matricule === matricule);
ficheCourante = e;
$('#fiche-titre').textContent = `${e.nom} ${e.prenom}`;
$('#fiche-infos').textContent = `${e.matricule}· ${FILIERES[e.filiere]}· ${e.telephone || 'sans téléphone'}`;
const notes = await stockage.notesDe(matricule);
$('#fiche-notes').replaceChildren(...notes.map((n) => {
const tr = document.createElement('tr');
for (const v of [MATIERES[n.matiere].libelle, MATIERES[n.matiere].coef, n.note])
tr.insertCell().textContent = v;
return tr;
}));
const m = moyenne(notes);
$('#fiche-moyenne').textContent = m === null ? '–' : `${nombre.format(m)} / 20`;
await afficherPhoto(matricule);
if (!$('#fiche').open) $('#fiche').showModal();
}
$('#liste').addEventListener('click', (ev) => {
const carte = ev.target.closest('li.carte');
if (carte && !ev.target.closest('button')) ouvrirFiche(carte.dataset.matricule);
});
for (const [code, m] of Object.entries(MATIERES)) $('#form-note select').add(new Option(m.libelle, code));
$('#form-note').addEventListener('submit', async (ev) => {
ev.preventDefault();
const { matiere, note } = Object.fromEntries(new FormData(ev.target));
await stockage.enregistrerNote({ matricule: ficheCourante.matricule, matiere, note: Number(note) });
ev.target.reset();
await ouvrirFiche(ficheCourante.matricule);
});
$('#fermer-fiche').addEventListener('click', () => $('#fiche').close());
$('#exporter').addEventListener('click', async () => {
const json = JSON.stringify(await stockage.exporter(), null, 1);
const lien = document.createElement('a');
lien.href = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
lien.download = 'gestetu-sauvegarde.json';
lien.click();
});
$('#importer').addEventListener('change', async (ev) => {
if (!ev.target.files[0]) return;
await stockage.importerTout(JSON.parse(await ev.target.files[0].text()));
await recharger();
});
// --- Étape 7 : synchronisation et état du réseau
let synchroEnCours = null;
function lancerSynchro() { // une seule synchronisation à la fois
synchroEnCours ??= synchroniser().then(async (r) => {
if (r.statut === 'ok') await recharger();
if (r.envoyees > 0) notifier(`${r.envoyees} modification(s) envoyée(s) au serveur`);
$('#message').textContent = r.statut === 'ok'
? `Synchronisé à ${heure.format(new Date())} (${r.envoyees} envoi(s))` : r.statut;
synchroEnCours = null;
return r;
});
return synchroEnCours;
}
function majReseau() {
$('#reseau').textContent = navigator.onLine ? 'En ligne' : 'Hors ligne';
$('#reseau').classList.toggle('ko', !navigator.onLine);
}
window.addEventListener('online', () => { majReseau(); lancerSynchro(); });
window.addEventListener('offline', majReseau);
majReseau();
lancerSynchro();
// --- Étape 8 : photo, partage, notifications
let urlPhoto = null;
async function afficherPhoto(matricule) {
const blob = await stockage.photoDe(matricule);
if (urlPhoto) URL.revokeObjectURL(urlPhoto); // libère la mémoire
urlPhoto = blob ? URL.createObjectURL(blob) : null;
$('#fiche-photo').hidden = !blob;
if (blob) { $('#fiche-photo').src = urlPhoto; $('#fiche-photo').alt = `Photo de ${ficheCourante.prenom}`; }
}
$('#photo').addEventListener('change', async (ev) => {
if (!ev.target.files[0]) return;
await stockage.enregistrerPhoto(ficheCourante.matricule, await reduirePhoto(ev.target.files[0]));
vibrer();
await afficherPhoto(ficheCourante.matricule);
});
$('#partager').addEventListener('click', async () => {
const e = ficheCourante;
const texte = `${e.nom} ${e.prenom} (${e.matricule}) – ${FILIERES[e.filiere]} – moyenne ${$('#fiche-moyenne').textContent}`;
try { $('#message').textContent = `Fiche ${await partager(texte)}`; } catch { /* partage annulé */ }
});
$('#activer-notif').hidden = !('Notification' in window) || Notification.permission !== 'default';
$('#activer-notif').addEventListener('click', async () => {
$('#activer-notif').hidden = (await Notification.requestPermission()) !== 'default';
});
// --- Étape 9 : statistiques et routeur
async function afficherStats() {
const s = statistiques(etudiants, await stockage.toutesLesNotes());
$('#stats').replaceChildren(...Object.entries(s).map(([code, v]) => {
const li = document.createElement('li');
li.className = 'carte';
li.textContent = `${FILIERES[code]} : ${v.effectif} étudiant(s)· moyenne `
+ (v.moyenne === null ? 'non disponible' : `${nombre.format(v.moyenne)} / 20`);
return li;
}));
}
demarrerRouteur((vue) => { if (vue === 'stats') afficherStats(); });
