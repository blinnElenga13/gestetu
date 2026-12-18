// config.js – adresse de l’API (aucune API une fois publié sur GitHub Pages, voir étape 11)
const local = ['localhost', '127.0.0.1'].includes(location.hostname);
export const API = local ? 'http://localhost:3001/etudiants' : '';
