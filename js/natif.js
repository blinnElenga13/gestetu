// natif.js – fonctions natives : photo, partage, notification, vibration
/** Réduit une photo à 400 px de large au plus et la renvoie en JPEG (Blob). */
export async function reduirePhoto(fichier, largeurMax = 400) {
const image = await createImageBitmap(fichier);
const echelle = Math.min(1, largeurMax / image.width);
const canvas = document.createElement('canvas');
canvas.width = Math.round(image.width * echelle);
canvas.height = Math.round(image.height * echelle);
canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
return new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.8));
}
/** Partage natif si disponible, sinon copie dans le presse-papiers. */
export async function partager(texte) {
if (navigator.share) { await navigator.share({ title: 'GestÉtu', text: texte }); return 'partagée'; }
await navigator.clipboard.writeText(texte);
return 'copiée dans le presse-papiers';
}
export async function notifier(message) {
if (!('Notification' in window) || Notification.permission !== 'granted') return false;
const reg = await navigator.serviceWorker?.getRegistration();
if (reg) await reg.showNotification('GestÉtu', { body: message, icon: 'icons/icon-192.png' });
else new Notification('GestÉtu', { body: message });
return true;
}
export const vibrer = (ms = 80) => navigator.vibrate?.(ms); // ?. : ne fait rien si absent
