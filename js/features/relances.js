/* Écran « À relancer » : un bouton ouvre WhatsApp avec le message prêt à envoyer. */

import { $, esc } from '../core/dom.js';
import { on } from '../core/events.js';
import { ar, padNum, isoDate, day0 } from '../core/format.js';
import { findFiche, updateFiche, reste } from '../domain/fiches.js';
import { getRelances, relanceMessage } from '../domain/relances.js';
import { waNumber } from '../domain/phone.js';
import { openSheet, isOpen } from '../ui/sheets.js';
import { openDetail } from './detail.js';
import { isLoggedIn } from '../auth/session.js';

function carte(f){
  const r = reste(f);
  const quand = f.relanceLe
    ? 'Dernière relance le ' + day0(f.relanceLe).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })
    : 'Jamais relancé';
  return `<div class="card">
    <div class="row"><strong class="nom">${esc(f.nom)}</strong><span class="pay ${r ? 'due' : 'paid'}">${r ? 'Reste ' + ar(r) : 'Payé'}</span></div>
    <p class="lib">N° ${padNum(f.num)} · ${esc(f.libelle)}</p>
    <p class="hint">${quand}</p>
    ${f.tel ? `<button class="btn wa" data-relance="${f.id}">Relancer sur WhatsApp</button>` : '<p class="hint">Pas de numéro : ajoute-le dans la fiche.</p>'}
    <button class="btn" data-voir="${f.id}">Voir la fiche</button>
  </div>`;
}

function section(titre, list){
  return `<h3 class="sec">${titre} (${list.length})</h3>` +
    (list.length ? list.map(carte).join('') : '<p class="hint">Personne à relancer.</p>');
}

export function renderRelances(){
  const { retraits, impayes, enRetard } = getRelances();
  const n = retraits.length + impayes.length;
  $('#btnRelances').textContent = n ? `Relances (${n})` : 'Relances';
  if (!isOpen('#sheetRelances')) return;
  $('#relancesBody').innerHTML =
    (enRetard ? `<p class="hint">${enRetard} fiche(s) en retard ne sont pas marquées « Prêt ». Marque-les si le bijou est terminé.</p>` : '') +
    section('Bijoux à récupérer', retraits) +
    section('Livrés, reste à payer', impayes);
}

function onClick(e){
  const voir = e.target.closest('[data-voir]');
  if (voir) return openDetail(voir.dataset.voir);
  const b = e.target.closest('[data-relance]');
  if (!b) return;
  const f = findFiche(b.dataset.relance);
  if (!f) return;
  window.open(`https://wa.me/${waNumber(f.tel)}?text=${encodeURIComponent(relanceMessage(f))}`, '_blank');
  updateFiche(f.id, { relanceLe: isoDate() });
}

export function initRelances(){
  $('#btnRelances').addEventListener('click', () => {
    openSheet('#sheetRelances');
    renderRelances();
  });
  $('#relancesBody').addEventListener('click', onClick);
  on('fiches:changed', renderRelances);
  on('session:opened', renderRelances);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && isLoggedIn()) renderRelances(); });
}
