/**
 * Poireau : ta base de données de repas, dans un Google Sheet à toi.
 *
 * Installation (une seule fois, étapes guidées dans l'application : Réglages > Créer ma base) :
 *  1. Colle tout ce fichier dans un nouveau projet Apps Script (https://script.new), puis enregistre.
 *  2. Déployer > Nouveau déploiement > Application Web.
 *     Exécuter en tant que : Moi.  Qui a accès : Tout le monde.  Puis autorise l'accès.
 *  3. Copie l'URL qui finit par /exec et colle-la dans l'application.
 *  Le Google Sheet est créé dans ton Drive à la première connexion.
 *
 * Si tu modifies ce code : Déployer > Gérer les déploiements > crayon > Nouvelle version.
 * (Un « Nouveau déploiement » changerait l'URL.)
 */

/* Logique commune à l'application et au script Google.
   Le même bloc est copié dans index.html et dans Code.gs : si tu le modifies
   d'un côté, reporte la modification de l'autre. */
const Logique = (function () {
  const COULEURS = ['feuille', 'carotte', 'citron', 'petitpois', 'radis', 'aubergine', 'tomate', 'myrtille', 'betterave', 'noisette'];

  const UNITES = 'kg|kilos?|grammes?|gr|g|litres?|dl|cl|ml|l|cuill[eè]res? [aà] (?:soupe|caf[eé])|c\\.? ?[aà] ?[sc]\\.?|bo[iî]tes?|sachets?|paquets?|pots?|briques?|bouteilles?|tranches?|gousses?|bottes?|pinc[eé]es?|poign[eé]es?|filets?|pav[eé]s?|packs?|b[uû]ches?|barquettes?|tablettes?|conserves?|bocal|bocaux';
  const MESURES = { g: ['g', 1], gr: ['g', 1], gramme: ['g', 1], kg: ['g', 1000], kilo: ['g', 1000], ml: ['ml', 1], cl: ['ml', 10], dl: ['ml', 100], l: ['ml', 1000], litre: ['ml', 1000] };
  const PLURIELS = { bocal: 'bocaux' };

  /* Texte propre : une ligne, sans espace en trop, jamais interprété comme formule. */
  function txt(s, max) {
    return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().replace(/^[=+]+\s*/, '').slice(0, max || 200);
  }
  function majuscule(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

  /* Clé de comparaison : « Poireaux », « poireau » et « POIREAU » donnent la même. */
  function cle(s) {
    return txt(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/[^a-z0-9]+/g, ' ').trim()
      .split(' ').map(function (m) { return m.length > 3 ? m.replace(/[sx]$/, '') : m; }).join(' ');
  }

  /* « 3 poireaux », « 200 g de lardons », « Crème (20 cl) » ou « Curry » */
  function lireIngredient(s) {
    s = txt(s);
    let m = s.match(/^(.+?)\s*\(([^()]*)\)$/);
    if (m) return { n: majuscule(txt(m[1])), q: txt(m[2], 40) };
    m = s.match(new RegExp("^(\\d+(?:[.,/]\\d+)?)\\s*(?:(" + UNITES + ")(?=\\s))?\\s*(?:de\\s+|d['’]\\s*)?(\\D.*)$", 'i'));
    if (m) return { n: majuscule(txt(m[3])), q: m[1] + (m[2] ? ' ' + m[2] : '') };
    return { n: majuscule(s), q: '' };
  }
  function ecrireIngredient(i) { return i.q ? i.n + ' (' + i.q + ')' : i.n; }

  /* Découpe sur virgules, points-virgules et retours à la ligne, sans casser « 1,5 kg » ni les parenthèses. */
  function lireIngredients(s) {
    const morceaux = []; let courant = '', prof = 0; s = String(s == null ? '' : s);
    for (let i = 0; i < s.length; i++) {
      const c = s[i];
      if (c === '(') prof++;
      if (c === ')') prof = Math.max(0, prof - 1);
      const decimale = c === ',' && /\d/.test(s[i - 1] || '') && /\d/.test(s[i + 1] || '');
      if (prof === 0 && !decimale && (c === ',' || c === ';' || c === '\n')) { morceaux.push(courant); courant = ''; }
      else courant += c;
    }
    morceaux.push(courant);
    return morceaux.map(lireIngredient).filter(function (i) { return cle(i.n); });
  }
  function lireListe(s) {
    const vus = {};
    return String(s == null ? '' : s).split(/[,;\n]/).map(function (x) { return majuscule(txt(x, 40)); })
      .filter(function (x) { const k = cle(x); if (!k || vus[k]) return false; vus[k] = 1; return true; });
  }

  /* ---- Légumes ----
     Reconnus tout seuls dans le nom d'un ingrédient (« Tomates concassées » compte comme Tomate).
     Les corrections faites dans l'application s'ajoutent à cette liste et passent avant elle. */
  const LEGUMES = ('Artichaut,Asperge,Aubergine,Avocat,Betterave,Blette,Brocoli,Butternut,Carotte,Céleri,Céleri-rave,Champignon,Cèpe,Girolle,Pleurote,Shiitaké,' +
    'Chicorée,Chou,Chou-fleur,Chou rouge,Chou chinois,Chou kale,Chou-rave,Chou de Bruxelles,Kale,Pak choï,Citrouille,Cœur de palmier,Concombre,Courge,Courgette,Cresson,Échalote,Edamame,Endive,' +
    'Épinard,Fenouil,Fève,Germe de soja,Pousse de soja,Haricot vert,Haricot beurre,Haricot plat,Laitue,Batavia,Scarole,Roquette,Mâche,Salade,Maïs,Navet,Oignon,Oseille,Panais,Patate douce,Pâtisson,' +
    'Petit pois,Pois gourmand,Poireau,Poivron,Pomme de terre,Potimarron,Potiron,Radis,Rutabaga,Salsifis,Tomate,Topinambour').split(',').map(function (n) { return { n: n, k: cle(n), oui: true }; });
  const PAS_LEGUME = /^(huile|vinaigre|farine|fecule|chip|bouillon|semoule|sel|moutarde|sirop) /;

  /* Le légume que contient cet ingrédient ({ n, k }), ou null. Le nom le plus précis gagne : « Chou-fleur » avant « Chou ». */
  function legumeDe(e, ingredient) {
    const k = ' ' + cle(ingredient) + ' ';
    let mieux = null;
    if (!PAS_LEGUME.test(k.slice(1))) LEGUMES.forEach(function (l) { if (k.indexOf(' ' + l.k + ' ') >= 0 && (!mieux || l.k.length > mieux.k.length)) mieux = l; });
    ((e && e.legumes) || []).forEach(function (l) { const x = { n: l.n, k: cle(l.n), oui: l.oui }; if (k.indexOf(' ' + x.k + ' ') >= 0 && (!mieux || x.k.length >= mieux.k.length)) mieux = x; });
    return mieux && mieux.oui ? { n: mieux.n, k: mieux.k } : null;
  }

  function nombre(s) {
    if (s.indexOf('/') > 0) { const p = s.split('/'); return Number(p[1]) ? Number(p[0]) / Number(p[1]) : NaN; }
    return Number(s.replace(',', '.'));
  }
  function ecrireNombre(x) { return String(Math.round(x * 100) / 100).replace('.', ','); }

  /* Additionne « 200 g » + « 0,5 kg » = « 700 g » ; garde côte à côte ce qui ne s'additionne pas. */
  function additionner(qs) {
    const pleines = qs.filter(Boolean);
    if (!pleines.length) return '';
    if (pleines.length === 1 && qs.length === 1) return pleines[0];
    const totaux = {}, ordre = [], bruts = [];
    pleines.forEach(function (q) {
      const m = q.match(/^(\d+(?:[.,/]\d+)?)\s*(.*)$/), x = m ? nombre(m[1]) : NaN;
      if (isNaN(x)) { if (bruts.indexOf(q) < 0) bruts.push(q); return; }
      const u = cle(m[2]).replace(/s$/, ''), mes = MESURES[u], k = mes ? mes[0] : u;
      if (!totaux[k]) { totaux[k] = { x: 0, u: m[2], mes: !!mes, fois: 0 }; ordre.push(k); }
      totaux[k].x += x * (mes ? mes[1] : 1); totaux[k].fois++; totaux[k].q = q;
    });
    const morceaux = ordre.map(function (k) {
      const t = totaux[k];
      if (t.fois === 1) return t.q;
      if (k === 'g') return t.x >= 1000 ? ecrireNombre(t.x / 1000) + ' kg' : ecrireNombre(t.x) + ' g';
      if (k === 'ml') return t.x >= 1000 ? ecrireNombre(t.x / 1000) + ' l' : (t.x % 10 === 0 ? t.x / 10 + ' cl' : t.x + ' ml');
      let u = t.u;
      if (t.x >= 2 && /^[a-zà-ÿ]{3,}$/i.test(u) && !/[sx]$/.test(u)) u = PLURIELS[u] || u + 's';
      return ecrireNombre(t.x) + (u ? ' ' + u : '');
    }).concat(bruts);
    return morceaux.join(' + ') + (pleines.length < qs.length ? ' ou plus' : '');
  }

  function vide() { return { cats: [], repas: [], semaine: [], courses: [], legumes: [] }; }
  function rang(liste, id) { return liste.findIndex(function (x) { return x.id === id; }); }

  function assurerCat(e, nom) {
    const k = cle(nom); if (!k) return '';
    const c = e.cats.find(function (c) { return cle(c.n) === k; });
    if (c) return c.n;
    const prises = e.cats.map(function (c) { return c.c; });
    const libre = COULEURS.find(function (x) { return prises.indexOf(x) < 0; }) || COULEURS[e.cats.length % COULEURS.length];
    const neuve = { n: majuscule(txt(nom, 40)), c: libre };
    e.cats.push(neuve);
    return neuve.n;
  }
  function rangerCats(e, noms) {
    const sortie = [];
    (noms || []).forEach(function (n) { const x = assurerCat(e, n); if (x && sortie.indexOf(x) < 0) sortie.push(x); });
    return sortie;
  }

  /* Recalcule les courses qui viennent des repas de la semaine, en gardant ce qui est déjà coché. */
  function recalculer(e) {
    const livre = {}, voulus = new Map();
    e.repas.forEach(function (r) { livre[r.id] = r; });
    e.semaine.forEach(function (s) {
      const r = livre[s.rid]; if (!r) return;
      s.n = r.n;
      r.ing.forEach(function (i) {
        const k = cle(i.n); if (!k) return;
        if (!voulus.has(k)) voulus.set(k, { n: i.n, qs: [], src: [], ids: [] });
        const v = voulus.get(k);
        v.qs.push(i.q || '');
        if (v.ids.indexOf(s.id) < 0) { v.ids.push(s.id); v.src.push(r.n); }
      });
    });
    const sortie = [];
    e.courses.forEach(function (c) {
      if (!c.auto) { sortie.push(c); return; }
      const k = c.id.slice(2), v = voulus.get(k);
      if (!v) return;
      voulus.delete(k);
      const x = Object.assign({}, c, { n: v.n, q: additionner(v.qs), src: v.src });
      if (c.ok && v.src.length > c.src.length) {
        // Un repas de plus réclame cet article alors qu'il est déjà pris : on le redemande.
        x.ok = false; x.par = ''; x.le = '';
        x.note = 'Déjà pris' + (c.q ? ' : ' + c.q : ' pour ' + c.src.join(', ')) + ', à compléter';
      }
      sortie.push(x);
    });
    voulus.forEach(function (v, k) {
      sortie.push({ id: 'r:' + k, n: v.n, q: additionner(v.qs), src: v.src, auto: true, ok: false, par: '', le: '', note: '', aj: '' });
    });
    e.courses = sortie;
    return e;
  }

  function propreSemaine(x) {
    return { id: txt(x.id, 60), rid: txt(x.rid, 60), n: txt(x.n), env: txt(x.env, 40), ok: !!x.ok, par: txt(x.par, 40), le: txt(x.le, 20) };
  }

  /* Applique une action à l'état (qui est modifié). Rejouer deux fois la même action ne change rien. */
  function appliquer(e, op) {
    let i;
    if (!e.legumes) e.legumes = [];
    switch (op && op.t) {
      case 'repas+': {
        const r = { id: txt(op.r.id, 60), n: majuscule(txt(op.r.n)), cats: rangerCats(e, op.r.cats), par: txt(op.r.par, 40), le: txt(op.r.le, 20),
          ing: (op.r.ing || []).map(function (x) { return { n: majuscule(txt(x.n)).replace(/[,;()]/g, ' '), q: txt(x.q, 40).replace(/[()]/g, '') }; }).filter(function (x) { return cle(x.n); }) };
        if (!r.id || !r.n) break;
        i = rang(e.repas, r.id);
        if (i < 0) e.repas.push(r); else e.repas[i] = r;
        break;
      }
      case 'repas-':
        e.repas = e.repas.filter(function (r) { return r.id !== op.id; });
        e.semaine = e.semaine.filter(function (s) { return s.rid !== op.id; });
        break;
      case 'cat+': {
        const nom = majuscule(txt(op.n, 40).replace(/[,;]/g, ' ')); if (!cle(nom)) break;
        const c = e.cats.find(function (c) { return cle(c.n) === cle(op.avant || nom); });
        const autre = e.cats.find(function (x) { return x !== c && cle(x.n) === cle(nom); });
        if (c && !autre) {
          const ancien = c.n; c.n = nom; if (COULEURS.indexOf(op.c) >= 0) c.c = op.c;
          e.repas.forEach(function (r) { r.cats = r.cats.map(function (x) { return x === ancien ? nom : x; }); });
          e.semaine.forEach(function (s) { if (s.env === ancien) s.env = nom; });
        } else if (!autre) {
          assurerCat(e, nom);
          if (COULEURS.indexOf(op.c) >= 0) e.cats[e.cats.length - 1].c = op.c;
        }
        break;
      }
      case 'cat-': {
        const k = cle(op.n);
        e.cats = e.cats.filter(function (c) { return cle(c.n) !== k; });
        e.repas.forEach(function (r) { r.cats = r.cats.filter(function (x) { return cle(x) !== k; }); });
        e.semaine.forEach(function (s) { if (cle(s.env) === k) s.env = ''; });
        break;
      }
      case 'legume': {
        const n = majuscule(txt(op.n).replace(/[,;()]/g, ' ')), k = cle(n); if (!k) break;
        e.legumes = e.legumes.filter(function (l) { return cle(l.n) !== k; });
        // On ne garde une correction que si la reconnaissance automatique se trompe.
        if (!!legumeDe(e, n) !== !!op.oui) e.legumes.push({ n: n, oui: !!op.oui });
        break;
      }
      case 'semaine=':
        e.semaine = (op.liste || []).map(propreSemaine);
        // Nouvelle semaine, nouvelle liste : seuls les ajouts à la main pas encore achetés restent.
        e.courses = e.courses.filter(function (c) { return !c.auto && !c.ok; });
        break;
      case 'semaine+':
        if (rang(e.semaine, op.s.id) < 0) e.semaine.push(propreSemaine(op.s));
        break;
      case 'semaine-':
        e.semaine = e.semaine.filter(function (s) { return s.id !== op.id; });
        break;
      case 'semaine~':
        i = rang(e.semaine, op.id);
        if (i >= 0) Object.assign(e.semaine[i], { rid: txt(op.rid, 60), n: txt(op.n), ok: false, par: '', le: '' });
        break;
      case 'mange':
        i = rang(e.semaine, op.id);
        if (i >= 0 && e.semaine[i].ok !== !!op.ok) Object.assign(e.semaine[i], { ok: !!op.ok, par: op.ok ? txt(op.par, 40) : '', le: op.ok ? txt(op.le, 20) : '' });
        break;
      case 'course+':
        if (rang(e.courses, op.c.id) < 0 && cle(op.c.n)) {
          e.courses.push({ id: txt(op.c.id, 60), n: majuscule(txt(op.c.n)), q: txt(op.c.q, 40), src: [], auto: false, ok: !!op.c.ok, par: txt(op.c.par, 40), le: txt(op.c.le, 20), note: '', aj: txt(op.c.aj, 40) });
        }
        break;
      case 'course-':
        e.courses = e.courses.filter(function (c) { return c.auto || c.id !== op.id; });
        break;
      case 'pris':
        i = rang(e.courses, op.id);
        if (i >= 0 && e.courses[i].ok !== !!op.ok) Object.assign(e.courses[i], { ok: !!op.ok, par: op.ok ? txt(op.par, 40) : '', le: op.ok ? txt(op.le, 20) : '', note: '' });
        break;
      case 'importer':
        (op.cats || []).forEach(function (c) { appliquer(e, { t: 'cat+', n: c.n, c: c.c }); });
        (op.repas || []).forEach(function (r) {
          if (!e.repas.some(function (x) { return x.id === r.id || cle(x.n) === cle(r.n); })) appliquer(e, { t: 'repas+', r: r });
        });
        break;
    }
    return recalculer(e);
  }

  return { COULEURS, txt, cle, majuscule, lireIngredient, lireIngredients, ecrireIngredient, lireListe, additionner, vide, rangerCats, legumeDe, recalculer, appliquer };
})();

/* Laisse vide : le script crée son propre Google Sheet et s'en souvient.
   Pour utiliser un Sheet qui existe déjà, mets ici son identifiant : la partie de son lien entre /d/ et /edit. */
const ID_SHEET = '';
const NOM_SHEET = 'Poireau - Repas et courses';

const ONGLETS = {
  repas: { nom: 'Repas', colonnes: ['Repas', 'Catégories', 'Ingrédients', 'Ajouté par', 'Ajouté le', 'id'] },
  cats: { nom: 'Catégories', colonnes: ['Catégorie', 'Couleur'] },
  semaine: { nom: 'Semaine', colonnes: ['Repas', 'Envie', 'Mangé', 'Coché par', 'Coché le', 'id', 'id du repas'] },
  courses: { nom: 'Courses', colonnes: ['Article', 'Quantité', 'Pour', 'Acheté', 'Coché par', 'Coché le', 'Note', 'Ajouté par', 'id'] },
  legumes: { nom: 'Légumes', colonnes: ['Ingrédient', 'Légume'] }
};

let nouveau_ = false;   // vrai si le Sheet vient d'être créé pendant cet appel

/** Facultatif : à exécuter depuis l'éditeur si Google n'a pas demandé l'autorisation au déploiement. */
function installer() {
  const classeur = classeur_();
  PropertiesService.getScriptProperties().setProperty('ID_SHEET', classeur.getId());
  preparer_(classeur);
  SpreadsheetApp.flush();
  console.log('Ta base : ' + classeur.getUrl());
}

/** Crée le Google Sheet dans le Drive de la personne qui a déployé ce script. */
function creer_() {
  const reglages = PropertiesService.getScriptProperties(), deja = reglages.getProperty('ID_SHEET');
  if (deja) return SpreadsheetApp.openById(deja);   // un autre appel vient de le créer
  const classeur = SpreadsheetApp.create(NOM_SHEET);
  reglages.setProperty('ID_SHEET', classeur.getId());
  preparer_(classeur);
  nouveau_ = true;
  return classeur;
}

function preparer_(classeur) {
  const feuilles = classeur.getSheets();
  if (!classeur.getSheetByName(ONGLETS.repas.nom) && feuilles.length === 1 && feuilles[0].getLastRow() === 0) {
    feuilles[0].setName(ONGLETS.repas.nom);
  }
  Object.keys(ONGLETS).forEach(function (k) {
    const f = feuille_(classeur, k);
    f.getRange(1, 1, f.getMaxRows(), ONGLETS[k].colonnes.length).setNumberFormat('@');
  });
}

/** Lecture. Avec ?v=… identique à la version actuelle, la réponse est minuscule. */
function doGet(e) {
  return repondre_(function () {
    const classeur = classeur_();
    let lu = lire_(classeur);
    // Quelqu'un a modifié le Sheet à la main : on complète les id et on recalcule les courses.
    if (aEcrire_(lu).length) lu = avecVerrou_(function () { const x = lire_(classeur); ecrire_(classeur, x); return x; });
    return paquet_(classeur, lu.etat, e && e.parameter ? e.parameter.v : '');
  });
}

/** Écriture : une liste d'actions envoyée par l'application. */
function doPost(e) {
  return repondre_(function () {
    const demande = JSON.parse(e.postData.contents);
    const classeur = classeur_();
    return avecVerrou_(function () {
      const lu = lire_(classeur);
      (demande.ops || []).slice(0, 500).forEach(function (op) { Logique.appliquer(lu.etat, op); });
      ecrire_(classeur, lu);
      return paquet_(classeur, lu.etat, '');
    });
  });
}

function repondre_(travail) {
  let r;
  try { r = travail(); } catch (err) { r = { ok: false, erreur: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(r)).setMimeType(ContentService.MimeType.JSON);
}

function avecVerrou_(travail) {
  const verrou = LockService.getScriptLock();
  verrou.waitLock(20000);
  try { const r = travail(); SpreadsheetApp.flush(); return r; } finally { verrou.releaseLock(); }
}

function classeur_() {
  if (ID_SHEET) return SpreadsheetApp.openById(ID_SHEET);
  let c = null;
  try { c = SpreadsheetApp.getActiveSpreadsheet(); } catch (err) { c = null; }
  if (c) return c;
  const id = PropertiesService.getScriptProperties().getProperty('ID_SHEET');
  if (!id) return avecVerrou_(creer_);
  try { return SpreadsheetApp.openById(id); } catch (err) { throw new Error('Le Google Sheet de cette base est introuvable. A-t-il été supprimé de Drive ?'); }
}

function paquet_(classeur, etat, v) {
  const empreinte = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, JSON.stringify(etat), Utilities.Charset.UTF_8)
    .map(function (o) { return ('0' + (o & 255).toString(16)).slice(-2); }).join('');
  if (v && v === empreinte) return { ok: true, v: empreinte };
  return { ok: true, v: empreinte, etat: etat, sheet: classeur.getUrl(), cree: nouveau_ };
}

function feuille_(classeur, k) {
  const def = ONGLETS[k];
  let f = classeur.getSheetByName(def.nom);
  if (!f) f = classeur.insertSheet(def.nom);
  if (f.getLastRow() === 0) {
    // Format texte partout : sinon Sheets transforme « 1/2 » en date.
    f.getRange(1, 1, f.getMaxRows(), def.colonnes.length).setNumberFormat('@');
    f.getRange(1, 1, 1, def.colonnes.length).setValues([def.colonnes]).setFontWeight('bold').setBackground('#0F4A3C').setFontColor('#FFFFFF');
    f.setFrozenRows(1);
  }
  return f;
}

function lignes_(classeur, k) {
  const f = feuille_(classeur, k), n = f.getLastRow() - 1;
  return n < 1 ? [] : f.getRange(2, 1, n, ONGLETS[k].colonnes.length).getDisplayValues();
}

function lire_(classeur) {
  const brut = {}, e = Logique.vide(), t = Logique.txt, pris = {};
  Object.keys(ONGLETS).forEach(function (k) { brut[k] = lignes_(classeur, k); });
  const oui = function (s) { return /^(oui|x|vrai|true|ok|1)$/i.test(t(s)); };
  const id = function (s, prefixe) {
    let x = t(s, 60);
    if (!x || pris[x]) x = prefixe + Utilities.getUuid().slice(0, 8);
    pris[x] = 1;
    return x;
  };

  brut.cats.forEach(function (l) {
    const n = t(l[0], 40);
    if (n && !e.cats.some(function (c) { return Logique.cle(c.n) === Logique.cle(n); })) e.cats.push({ n: n, c: Logique.COULEURS.indexOf(t(l[1])) >= 0 ? t(l[1]) : Logique.COULEURS[e.cats.length % Logique.COULEURS.length] });
  });
  brut.repas.forEach(function (l) {
    if (t(l[0])) e.repas.push({ id: id(l[5], 'm-'), n: t(l[0]), cats: Logique.rangerCats(e, Logique.lireListe(l[1])), par: t(l[3], 40), le: t(l[4], 20), ing: Logique.lireIngredients(l[2]) });
  });
  brut.semaine.forEach(function (l) {
    if (!t(l[0])) return;
    let rid = t(l[6], 60);
    if (!rid) { const r = e.repas.find(function (r) { return Logique.cle(r.n) === Logique.cle(l[0]); }); rid = r ? r.id : ''; }
    e.semaine.push({ id: id(l[5], 's-'), rid: rid, n: t(l[0]), env: t(l[1], 40), ok: oui(l[2]), par: t(l[3], 40), le: t(l[4], 20) });
  });
  brut.courses.forEach(function (l) {
    if (!t(l[0])) return;
    const x = id(l[8], 'c-'), auto = x.indexOf('r:') === 0;
    e.courses.push({ id: x, n: t(l[0]), q: t(l[1], 40), src: auto ? String(l[2]).split(' / ').map(function (s) { return t(s); }).filter(Boolean) : [], auto: auto, ok: oui(l[3]), par: t(l[4], 40), le: t(l[5], 20), note: t(l[6]), aj: t(l[7], 40) });
  });
  // Corrections de la reconnaissance automatique. Une ligne sans « non » veut dire : c'est un légume.
  brut.legumes.forEach(function (l) {
    const n = t(l[0]);
    if (n && !e.legumes.some(function (x) { return Logique.cle(x.n) === Logique.cle(n); })) e.legumes.push({ n: n, oui: !/^(non|no|faux|false|0)$/i.test(t(l[1])) });
  });
  Logique.recalculer(e);
  return { etat: e, brut: brut };
}

function tables_(e) {
  const o = function (b) { return b ? 'oui' : ''; };
  return {
    cats: e.cats.map(function (c) { return [c.n, c.c]; }),
    repas: e.repas.map(function (r) { return [r.n, r.cats.join(', '), r.ing.map(Logique.ecrireIngredient).join(', '), r.par, r.le, r.id]; }),
    semaine: e.semaine.map(function (s) { return [s.n, s.env, o(s.ok), s.par, s.le, s.id, s.rid]; }),
    courses: e.courses.map(function (c) { return [c.n, c.q, c.src.join(' / '), o(c.ok), c.par, c.le, c.note, c.aj, c.id]; }),
    legumes: e.legumes.map(function (l) { return [l.n, l.oui ? 'oui' : 'non']; })
  };
}

/** Onglets dont le contenu a changé par rapport à ce qui a été lu. */
function aEcrire_(lu) {
  const t = tables_(lu.etat);
  return Object.keys(ONGLETS).filter(function (k) { return JSON.stringify(t[k]) !== JSON.stringify(lu.brut[k]); });
}

function ecrire_(classeur, lu) {
  const t = tables_(lu.etat);
  aEcrire_(lu).forEach(function (k) {
    const f = feuille_(classeur, k), largeur = ONGLETS[k].colonnes.length, lignes = t[k].slice();
    const hauteur = Math.max(lignes.length, lu.brut[k].length);
    if (!hauteur) return;
    while (lignes.length < hauteur) lignes.push(new Array(largeur).fill(''));
    const manque = hauteur + 1 - f.getMaxRows();
    if (manque > 0) f.insertRowsAfter(f.getMaxRows(), manque + 50);
    f.getRange(2, 1, hauteur, largeur).setNumberFormat('@').setValues(lignes);
  });
}
