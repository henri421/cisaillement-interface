/**
 * Textes des infobulles d'aide des champs (aedificium-ui, `brancherAides`). PUR.
 *
 * Cle : le `data-champ` d'un champ de la page. Texte [francais, anglais],
 * lu au rendu dans la langue courante. Une clause n'est citee que si elle est sure.
 */

import { langueCourante } from 'aedificium-ui';

const AIDES: Record<string, [string, string]> = {
  // --- Sollicitation et section composite ---
  VEd: ['Effort tranchant de calcul à l’interface, en kN : l’effort qui tend à faire glisser le béton de reprise sur le béton existant.', 'Design shear force at the interface, in kN: the force that tends to make the new concrete slide over the existing concrete.'],
  beta: ['Part de l’effort longitudinal repris par le béton de reprise, entre 0 et 1, dans la formule de 6.2.5 de l’EN 1992-1-1.', 'Share of the longitudinal force carried by the new concrete, between 0 and 1, in the formula of EN 1992-1-1, 6.2.5.'],
  z: ['Bras de levier de la section composite, en mm, c’est-à-dire la distance entre les résultantes de compression et de traction.', 'Lever arm of the composite section, in mm, that is the distance between the compression and tension resultants.'],
  bi: ['Largeur de l’interface, en mm, sur laquelle s’applique le cisaillement. 1000 mm pour une bande d’un mètre.', 'Width of the interface, in mm, over which the shear acts. 1000 mm for a one-metre strip.'],
  sigmaN: ['Contrainte normale perpendiculaire à l’interface, en MPa, positive en compression. Une compression augmente la résistance au glissement. 0 s’il n’y en a pas.', 'Normal stress across the interface, in MPa, positive in compression. Compression increases the shear resistance. 0 if there is none.'],
  // --- Interface et materiaux ---
  rugosite: ['État de surface de l’interface, qui fixe les coefficients c et μ de la 6.2.5, de « très lisse » à « à clés ». Une surface rugueuse ou à clés donne une résistance plus élevée.', 'Surface condition of the interface, which sets the coefficients c and μ of 6.2.5: from very smooth to keyed. A rough or keyed surface gives a higher resistance.'],
  fck: ['Résistance caractéristique du béton, en MPa, celle du plus faible des deux bétons de l’interface. Par exemple 25 MPa pour un C25/30.', 'Characteristic compressive strength of concrete, in MPa, that of the weaker of the two concretes at the interface. For example 25 MPa for a C25/30.'],
  fyk: ['Limite d’élasticité caractéristique des armatures de couture, en MPa. 500 MPa pour les aciers courants.', 'Characteristic yield strength of the shear reinforcement, in MPa. 500 MPa for common steels.'],
  annexe: ['Choix des coefficients nationaux de l’EN 1992-1-1 (2004). « Valeurs recommandées » : celles de la norme. « Luxembourg » : valeurs de l’annexe luxembourgeoise, à vérifier.', 'National Annex (EN 1992-1-1, 2004). “Recommended values”: those of the standard. “Luxembourg”: values of the Luxembourg annex, still to be checked.'],
  alphaCc: ['Coefficient αcc de l’EN 1992-1-1, 3.1.6 : tient compte de la durée de la charge sur la résistance du béton. Valeur recommandée : 1. À changer seulement avec une annexe nationale.', 'Coefficient αcc of EN 1992-1-1, 3.1.6: accounts for the duration of loading on concrete strength. Recommended value: 1. Change it only with a national annex.'],
  alphaCt: ['Coefficient αct de l’EN 1992-1-1, 3.1.6, appliqué à la résistance en traction du béton. Valeur recommandée : 1.', 'Coefficient αct of EN 1992-1-1, 3.1.6, applied to the tensile strength of concrete. Recommended value: 1.'],
  // --- Armatures de couture ---
  Asi: ['Aire des armatures traversant l’interface, par mètre de longueur, en mm²/m.', 'Area of the reinforcement crossing the interface, per metre of length, in mm²/m.'],
  alpha: ['Angle des armatures de couture avec l’interface, en degrés. 90° pour des étriers perpendiculaires à l’interface.', 'Angle of the shear reinforcement with the interface, in degrees. 90° for stirrups perpendicular to the interface.'],
  armaturesAncrees: ['Cocher si les armatures de couture sont ancrées pour développer leur résistance de calcul fyd (8.76).', 'Tick if the shear reinforcement is anchored to develop its design strength fyd (8.76).'],
  dynamique: ['Cocher pour des charges dynamiques ou de fatigue : le coefficient c est alors divisé par 2 (c / 2).', 'Tick for dynamic or fatigue loads: the coefficient c is then divided by 2 (c / 2).'],
};

/** Texte de l'aide d'une cle, dans la langue courante ; `undefined` si la cle n'a pas d'aide. */
export function aide(cle: string): string | undefined {
  const a = AIDES[cle];
  return a ? a[langueCourante() === 'en' ? 1 : 0] : undefined;
}

/** Toutes les cles qui ont une aide. */
export const CLES_AIDE: readonly string[] = Object.keys(AIDES);
