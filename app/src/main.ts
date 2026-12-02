/**
 * Cablage de l'interface du cisaillement a l'interface.
 *
 * Ce module ne calcule RIEN : il tient la saisie, appelle le noyau, et confie
 * la mise en forme a `vue` et `export`, purs. La generation n'est qu'un champ
 * de la saisie : la basculer ne touche a aucune valeur saisie.
 */

import {
  avertissement2eGeneration,
  avertissementAnnexeLu,
  libelleAnnexe,
  lireAnnexe,
  nombreAffiche,
  optionsAnnexe,
  blocsEnTexte,
  brancherFeuilles,
  definirLangue,
  echapper,
  langueDuDocument,
  noteDeCalculHtml, telechargerNotePdf,
  notationHtml,
  ouvrirOuTelecharger,
  resultatsEnCsv,
  svgAutonome,
  telecharger,
  type BarreFeuilles,
  type Json,
} from 'aedificium-ui';
import { RUGOSITES, verifierInterface, type Generation, type Rugosite } from '../../src/index';
import { lireSaisie, profilSaisi, relire, saisieParDefaut, serialiser, type Saisie } from './form';
import { blocEntrees, blocsResultat, coupe, messageDErreur, tableauVerification, verdictHtml } from './vue';
import { STYLES_TRACE } from './export';
import { TYPE_XLSX, classeurDuCalcul, fichierExcel } from './excel';
import { noteDuCalcul } from './note';
import { profilDeLAnnexe } from './annexe';
import { textes } from './textes';
import './style.css';
import { brancherAides, brancherColonnes, langueCourante } from 'aedificium-ui';
import { aide } from './aides';

// La langue d'abord : tout rendu la lit (`index.html` ou `en/index.html`).
definirLangue(langueDuDocument(document));

const CLE_STOCKAGE = 'cisaillement-interface/saisie';
const CLE_CARTOUCHE = 'cisaillement-interface:cartouche';

function exige<T extends Element>(selecteur: string): T {
  const e = document.querySelector<T>(selecteur);
  if (e === null) throw new Error(`Élément absent de la page : ${selecteur}`);
  return e;
}

const formulaire = exige<HTMLFormElement>('#formulaire');

// Infobulles d'aide des champs (aedificium-ui) : survol du libelle, focus au clavier, toucher.
// Delegation sur la racine : les listes regenerees gardent leur aide.
brancherAides(formulaire, aide);
const zones = {
  erreur: exige<HTMLElement>('[data-role="erreur"]'),
  coupe: exige<HTMLElement>('[data-role="coupe"]'),
  verdict: exige<HTMLElement>('[data-role="verdict"]'),
  details: exige<HTMLElement>('[data-role="details"]'),
};
const champProjet = exige<HTMLInputElement>('[data-role="projet"]');
const champElement = exige<HTMLInputElement>('[data-role="element"]');

exige<HTMLSelectElement>('[data-role="annexe"]').innerHTML = optionsAnnexe('recommande');
exige<HTMLSelectElement>('[data-role="rugosite"]').innerHTML = RUGOSITES.map(
  (r) => `<option value="${r}">${echapper(textes().rugosites[r])}</option>`
).join('');

function charger(): Saisie | null {
  try {
    const t = window.localStorage.getItem(CLE_STOCKAGE);
    return t === null ? null : relire(t);
  } catch {
    return null;
  }
}

function memoriser(): void {
  try {
    window.localStorage.setItem(CLE_STOCKAGE, serialiser(saisie));
  } catch {
    // Stockage indisponible : la page fonctionne sans.
  }
}

function lireCartouche(): { projet: string; element: string } {
  try {
    const t = window.localStorage.getItem(CLE_CARTOUCHE);
    if (t === null) return { projet: '', element: '' };
    const c = JSON.parse(t) as { projet?: unknown; element?: unknown };
    return {
      projet: typeof c.projet === 'string' ? c.projet : '',
      element: typeof c.element === 'string' ? c.element : '',
    };
  } catch {
    return { projet: '', element: '' };
  }
}

let saisie: Saisie = charger() ?? saisieParDefaut();

/**
 * Feuilles de calcul d'un projet de la suite. Dans un projet, chaque saisie
 * va dans la feuille courante, pas dans la memoire « hors projet » de l'app.
 */
let barre: BarreFeuilles | null = null;

interface Dernier {
  donnees: ReturnType<typeof lireSaisie> & { ok: true };
  resultat: ReturnType<typeof verifierInterface>;
  profil: ReturnType<typeof profilSaisi>;
  coupe: string;
}
let dernier: Dernier | null = null;

function ecrireSaisie(): void {
  for (const e of formulaire.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-champ]')) {
    const v = saisie[e.dataset.champ as keyof Saisie];
    if (e instanceof HTMLInputElement && e.type === 'checkbox') e.checked = v === true;
    else e.value = String(v);
  }
}

function montrerErreur(message: string | null): void {
  zones.erreur.hidden = message === null;
  zones.erreur.innerHTML = message === null ? '' : notationHtml(message);
}

/** Les champs propres a une generation s'affichent avec elle ; leur valeur reste en memoire. */
function ajusterGeneration(): void {
  for (const b of document.querySelectorAll<HTMLButtonElement>('[data-generation]')) {
    b.setAttribute('aria-pressed', String(b.dataset.generation === saisie.generation));
  }
  const bandeauLu = document.querySelector<HTMLElement>('[data-role="bandeau-annexe"]');
  if (bandeauLu !== null) {
    bandeauLu.textContent = avertissementAnnexeLu();
    bandeauLu.hidden = saisie.annexe !== 'lu' || saisie.generation !== '2004' || bandeauLu.textContent === '';
  }
  const bandeau = document.querySelector<HTMLElement>('[data-role="bandeau-2e-gen"]');
  if (bandeau !== null) {
    bandeau.hidden = saisie.generation !== '2023';
    bandeau.textContent = avertissement2eGeneration();
  }
  for (const g of formulaire.querySelectorAll<HTMLElement>('[data-groupe]')) g.hidden = g.dataset.groupe !== saisie.generation;
}

function recalculer(): void {
  if (barre?.dansUnProjet()) barre.signaler();
  else memoriser();
  ajusterGeneration();
  const lecture = lireSaisie(saisie);
  if (!lecture.ok) return montrerErreur(lecture.message);
  try {
    const profil = profilSaisi(profilDeLAnnexe(saisie.annexe), lecture);
    const resultat = verifierInterface(lecture.donnees, saisie.generation, profil);
    dernier = { donnees: lecture, resultat, profil, coupe: coupe(lecture.donnees) };
  } catch (e) {
    return montrerErreur(messageDErreur(e));
  }
  montrerErreur(null);
  zones.coupe.innerHTML = dernier.coupe;
  zones.verdict.innerHTML = verdictHtml(dernier.resultat);
  zones.details.innerHTML = dernier.resultat.verifications.map(tableauVerification).join('');
}

formulaire.addEventListener('input', (evenement) => {
  const cible = evenement.target;
  if (!(cible instanceof HTMLInputElement || cible instanceof HTMLSelectElement)) return;
  const champ = cible.dataset.champ as keyof Saisie | undefined;
  if (champ === undefined) return;
  if (cible instanceof HTMLInputElement && cible.type === 'checkbox') {
    if (champ === 'dynamique' || champ === 'armaturesAncrees') saisie[champ] = cible.checked;
  } else if (champ === 'annexe') {
    // Changer d'annexe repremplit alpha_cc et alpha_ct ; ils restent modifiables ensuite.
    saisie.annexe = lireAnnexe(cible.value);
    const e = profilDeLAnnexe(saisie.annexe).ec2004;
    saisie.alphaCc = nombreAffiche(e.alphaCc.valeur, 3);
    saisie.alphaCt = nombreAffiche(e.alphaCt.valeur, 3);
    ecrireSaisie();
  } else if (champ === 'rugosite') {
    saisie.rugosite = cible.value as Rugosite;
  } else if (champ !== 'generation' && champ !== 'dynamique' && champ !== 'armaturesAncrees') {
    saisie[champ] = cible.value;
  }
  recalculer();
});
formulaire.addEventListener('change', (e) => {
  if (e.target instanceof HTMLSelectElement || (e.target instanceof HTMLInputElement && e.target.type === 'checkbox')) {
    e.target.dispatchEvent(new Event('input', { bubbles: true }));
  }
});

document.addEventListener('click', (evenement) => {
  const cible = evenement.target;
  if (!(cible instanceof HTMLElement)) return;

  const generation = cible.dataset.generation;
  if (generation === '2004' || generation === '2023') {
    saisie.generation = generation as Generation;
    return recalculer();
  }

  const action = cible.dataset.action;
  if (action === 'enregistrer') return telecharger('cisaillement-interface.json', serialiser(saisie), 'application/json;charset=utf-8');
  if (action === 'reinitialiser') {
    saisie = saisieParDefaut();
    ecrireSaisie();
    return recalculer();
  }
  if (action === undefined || !action.startsWith('exporter-')) return;
  if (dernier === null) return montrerErreur(textes().messages.rienAExporter);
  const d = dernier.donnees.donnees;
  const entrees = blocEntrees(d, saisie.generation);
  const base = `interface-${saisie.generation}`;
  if (action === 'exporter-coupe') {
    telecharger(`${base}-coupe.svg`, svgAutonome(dernier.coupe, STYLES_TRACE), 'image/svg+xml;charset=utf-8');
  } else if (action === 'exporter-excel') {
    const classeur = classeurDuCalcul(d, dernier.resultat, dernier.profil, {
      titre: exige<HTMLElement>('header h1').textContent ?? 'cisaillement-interface',
      projet: champProjet.value,
      element: champElement.value,
      date: new Date().toISOString().slice(0, 10),
      annexe: saisie.generation === '2004' ? libelleAnnexe(saisie.annexe) : undefined,
    });
    const f = fichierExcel(classeur, saisie.generation);
    telecharger(f.nom, f.octets, TYPE_XLSX);
  } else if (action === 'exporter-resultats') {
    telecharger(`${base}-resultats.csv`, resultatsEnCsv(blocsEnTexte([entrees, ...blocsResultat(dernier.resultat)])), 'text/csv;charset=utf-8');
  } else if (action === 'exporter-note' || action === 'exporter-note-pdf') {
    const note = noteDuCalcul(
      d,
      dernier.resultat,
      { projet: champProjet.value, element: champElement.value, date: new Date().toISOString().slice(0, 10) },
      saisie.annexe,
      dernier.profil
    );
    const noteCalc = note;
    // PDF construit au clic ; en cas d'echec, la note HTML prend le relais.
    if (action === 'exporter-note-pdf') void telechargerNotePdf(`${base}-note.pdf`, noteCalc, STYLES_TRACE).catch(() => ouvrirOuTelecharger(`${base}-note.html`, noteDeCalculHtml(noteCalc, STYLES_TRACE)));
    else ouvrirOuTelecharger(`${base}-note.html`, noteDeCalculHtml(noteCalc, STYLES_TRACE));
  }
});

exige<HTMLInputElement>('[data-role="ouvrir"]').addEventListener('change', async (e) => {
  const entree = e.target as HTMLInputElement;
  const f = entree.files?.[0];
  entree.value = '';
  if (f === undefined) return;
  try {
    saisie = relire(await f.text());
  } catch (err) {
    return montrerErreur(messageDErreur(err));
  }
  ecrireSaisie();
  recalculer();
});

const cartouche = lireCartouche();
champProjet.value = cartouche.projet;
champElement.value = cartouche.element;
exige<HTMLElement>('#sorties').addEventListener('input', () => {
  try {
    window.localStorage.setItem(CLE_CARTOUCHE, JSON.stringify({ projet: champProjet.value, element: champElement.value }));
  } catch {
    // Stockage indisponible : la page fonctionne sans.
  }
});

barre = brancherFeuilles({
  app: 'cisaillement-interface',
  nomApp: exige<HTMLElement>('header h1').textContent ?? 'cisaillement-interface',
  conteneur: exige<HTMLElement>('[data-role="feuilles"]'),
  lire: () => JSON.parse(serialiser(saisie)) as Json,
  charger: (d) => {
    saisie = d === null ? saisieParDefaut() : relire(JSON.stringify(d));
    ecrireSaisie();
    recalculer();
  },
});

ecrireSaisie();
recalculer();

/**
 * Colonnes redimensionnables (aedificium-ui) : la saisie et les resultats se partagent la largeur au
 * gre de l'utilisateur, largeurs gardees dans ce navigateur, double-clic pour revenir
 * aux largeurs par defaut. Seulement au-dessus de 60rem ; en dessous, la feuille de
 * style empile les colonnes et rien n'est applique.
 */
const grille = document.querySelector('main');
if (grille instanceof HTMLElement) {
  brancherColonnes(grille, {
    cle: 'cisaillement-interface',
    minimums: [320, 400],
    actifSi: '(min-width: 60.01rem)',
    libelle:
      langueCourante() === 'en'
        ? 'Drag to resize the columns; double-click: default widths'
        : 'Tirer pour redimensionner les colonnes ; double-clic : largeurs par défaut',
  });
}

// Hors navigateur (tests), pas de service worker.
if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
  void import('./pwa').then((m) => m.enregistrerServiceWorker());
}
