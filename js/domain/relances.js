/* Relances : quelles fiches rappeler au client, et avec quel message. */

import { ar, padNum, daysTo, day0 } from '../core/format.js';
import { state, reste } from './fiches.js';

const court = iso => day0(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });

/* Jamais relancés d'abord, puis la relance la plus ancienne. */
const parAnciennete = (a, b) => (a.relanceLe || '').localeCompare(b.relanceLe || '') || a.date.localeCompare(b.date);

export function getRelances(){
  return {
    // prêt, date de livraison atteinte, pas encore livré
    retraits: state.fiches.filter(f => f.statut === 'pret' && daysTo(f.date) <= 0).sort(parAnciennete),
    // bijou déjà livré mais pas entièrement payé
    impayes: state.fiches.filter(f => f.statut === 'livre' && reste(f) > 0).sort(parAnciennete),
    // date dépassée mais pas marqué « Prêt » : à vérifier par l'artisan
    enRetard: state.fiches.filter(f => f.statut === 'encours' && daysTo(f.date) < 0).length
  };
}

export function relanceMessage(f){
  const r = reste(f);
  if (f.statut === 'livre'){
    return `Bonjour ${f.nom}, petit rappel concernant votre fiche n° ${padNum(f.num)} : il reste ${ar(r)} à régler. Merci et à bientôt.`;
  }
  const quoi = f.type === 'commande' ? 'commande' : 'transformation';
  const depuis = f.pretLe ? ` depuis le ${court(f.pretLe)}` : '';
  return `Bonjour ${f.nom}, votre ${quoi} (fiche n° ${padNum(f.num)}) est prête${depuis}. Merci de passer la récupérer à l'atelier.` +
    (r ? ` Reste à payer : ${ar(r)}.` : '');
}
