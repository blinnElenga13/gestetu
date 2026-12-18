// routeur.js – navigation par fragment : #/liste, #/ajout, #/stats
const VUES = ['liste', 'ajout', 'stats'];
export function demarrerRouteur(quandLaVueChange) {
const appliquer = () => {
const demandee = location.hash.replace('#/', '');
const vue = VUES.includes(demandee) ? demandee : 'liste';
for (const v of VUES) document.querySelector(`#vue-${v}`).hidden = v !== vue;
for (const lien of document.querySelectorAll('.onglets a'))
lien.setAttribute('aria-current', lien.hash === `#/${vue}` ? 'page' : 'false');
document.querySelector(`#vue-${vue} h2`).focus(); // le lecteur d’écran annonce la vue
quandLaVueChange(vue);
};
window.addEventListener('hashchange', appliquer); // liens ET bouton Retour
appliquer();
}
