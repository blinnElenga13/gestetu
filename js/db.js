// db.js – petite surcouche « promesses » autour d’IndexedDB
export const req = (r) => new Promise((ok, ko) => {
r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
});
export const fin = (tx) => new Promise((ok, ko) => {
tx.oncomplete = () => ok(); tx.onerror = () => ko(tx.error);
tx.onabort = () => ko(tx.error ?? new Error('Transaction annulée'));
});
export const ouvrirBase = (nom, version, migration) => new Promise((ok, ko) => {
const r = indexedDB.open(nom, version);
r.onupgradeneeded = (ev) => migration(r.result, ev.oldVersion, r.transaction);
r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
});
const magasin = (db, nom, mode = 'readonly') => db.transaction(nom, mode).objectStore(nom);
export const lire = (db, nom, cle) => req(magasin(db, nom).get(cle));
export const lireTout = (db, nom) => req(magasin(db, nom).getAll());
export const ecrire = (db, nom, obj, cle) => req(magasin(db, nom, 'readwrite').put(obj, cle));
export const effacer = (db, nom, cle) => req(magasin(db, nom, 'readwrite').delete(cle));
export const compter = (db, nom) => req(magasin(db, nom).count());
export const parIndex = (db, nom, index, valeur) => req(magasin(db, nom).index(index).getAll(valeur));
export async function importer(db, nom, objets) {
const tx = db.transaction(nom, 'readwrite');
for (const o of objets) tx.objectStore(nom).put(o);
await fin(tx);
}
