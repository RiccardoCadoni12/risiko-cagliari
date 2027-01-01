export type ZoneId =
  | 'centro_storico'
  | 'colli_nord_ovest'
  | 'laguna_santa_gilla'
  | 'pirri'
  | 'citta_moderna'
  | 'costa_sud_poetto';

export interface ZoneDef {
  id: ZoneId;
  name: string;
  shortName: string;
  bonus: number;
  tint: string;
  stroke: string;
  description: string;
}

export interface TerritoryDef {
  id: string;
  name: string;
  shortName: string;
  zone: ZoneId;
  neighbors: string[];
  polygon: [number, number][];
  cx: number;
  cy: number;
  landmark: string;
}

export interface SeaLink {
  from: string;
  to: string;
  label: string;
  path: string;
}

export const ZONES: ZoneDef[] = [
  {
    id: 'laguna_santa_gilla',
    name: 'Laguna & Santa Gilla',
    shortName: 'Laguna',
    bonus: 2,
    tint: '#5AA5A8',
    stroke: '#2E6F73',
    description: 'Stagno di Santa Gilla, Giorgino e Mulinu Becciu (3 quartieri)',
  },
  {
    id: 'centro_storico',
    name: 'Centro Storico',
    shortName: 'Centro',
    bonus: 4,
    tint: '#D99B52',
    stroke: '#8F5A1C',
    description: 'Castello, Stampace, Marina, Villanova e Bonaria (5 quartieri)',
  },
  {
    id: 'colli_nord_ovest',
    name: 'Colli & Nord-Ovest',
    shortName: 'Colli NW',
    bonus: 5,
    tint: '#B57B6B',
    stroke: '#7A4638',
    description: "Sant'Avendrace, Tuvixeddu, San Michele, Is Mirrionis, Is Maglias e La Vega (6 quartieri)",
  },
  {
    id: 'pirri',
    name: 'Municipalità di Pirri',
    shortName: 'Pirri',
    bonus: 5,
    tint: '#7EA36B',
    stroke: '#466935',
    description: 'Pirri Centro, Barracca Manna, Monreale, Villa Doloretta, Monte Claro e Is Bingias (6 quartieri)',
  },
  {
    id: 'citta_moderna',
    name: 'Città Moderna & Est',
    shortName: 'Città Est',
    bonus: 5,
    tint: '#7D8FB8',
    stroke: '#42547D',
    description: 'San Benedetto, Fonsarda, CEP, Genneruxi, Monte Urpinu e Molentargius (6 quartieri)',
  },
  {
    id: 'costa_sud_poetto',
    name: 'Costa Sud & Poetto',
    shortName: 'Costa Sud',
    bonus: 5,
    tint: '#D1A94E',
    stroke: '#8C6B1D',
    description: "La Palma, San Bartolomeo, Quartiere del Sole, Sant'Elia, Calamosca e Poetto (6 quartieri)",
  },
];

export const ZONE_BY_ID: Record<ZoneId, ZoneDef> = Object.fromEntries(
  ZONES.map((z) => [z.id, z]),
) as Record<ZoneId, ZoneDef>;

// Shared vertex mesh (1000x820) so adjacent quartieri share exact edges with zero slivers
const V = {
  // Outer perimeter
  nw0: [120, 195] as [number, number],
  nw1: [276, 162] as [number, number],
  p_nw: [308, 84] as [number, number],
  p_n1: [446, 56] as [number, number],
  p_n2: [622, 46] as [number, number],
  p_ne: [766, 102] as [number, number],
  e_ne: [796, 224] as [number, number],
  e_e1: [872, 360] as [number, number],
  e_e2: [950, 466] as [number, number],
  e_e3: [962, 566] as [number, number],
  e_se: [912, 650] as [number, number],
  c_e: [824, 708] as [number, number],
  c_se: [786, 770] as [number, number],
  c_sw: [664, 796] as [number, number],
  se_sw: [596, 776] as [number, number],
  c_w1: [586, 720] as [number, number],
  b_sw: [544, 642] as [number, number],
  m_se: [494, 622] as [number, number],
  m_sw: [368, 598] as [number, number],
  st_sw: [294, 558] as [number, number],
  sa_sw: [192, 494] as [number, number],
  sg_sw: [128, 355] as [number, number],

  // Internal shared junctions
  v_ib_bm: [446, 154] as [number, number],
  v_ib_mb: [388, 186] as [number, number],
  v_bm_mo: [608, 142] as [number, number],
  v_mo_pc: [602, 210] as [number, number],
  v_mo_cep: [648, 224] as [number, number],
  v_pc_vd: [492, 232] as [number, number],
  v_pc_mc: [404, 232] as [number, number],
  v_mb_mc: [352, 272] as [number, number],
  v_mb_im: [318, 286] as [number, number],
  v_mb_sm: [268, 268] as [number, number],
  v_sg_sm: [215, 342] as [number, number],

  v_mc_lv: [442, 315] as [number, number],
  v_mc_fo: [485, 314] as [number, number],
  v_mc_vd: [522, 312] as [number, number],
  v_vd_cep: [642, 308] as [number, number],
  v_cep_ge: [648, 338] as [number, number],
  v_cep_mol: [768, 362] as [number, number],

  v_sm_sa: [208, 396] as [number, number],
  v_sm_tu: [275, 392] as [number, number],
  v_sm_im: [330, 368] as [number, number],
  v_im_mg: [372, 388] as [number, number],
  v_im_lv: [438, 382] as [number, number],
  v_lv_ca: [462, 415] as [number, number],
  v_lv_sb: [532, 402] as [number, number],
  v_fo_ge: [628, 402] as [number, number],
  v_ge_mol: [738, 448] as [number, number],
  v_ge_mu: [638, 452] as [number, number],

  v_sa_tu: [288, 465] as [number, number],
  v_sa_st: [275, 515] as [number, number],
  v_tu_mg: [372, 462] as [number, number],
  v_mg_ca: [428, 458] as [number, number],
  v_sb_vi: [518, 462] as [number, number],
  v_sb_mu: [595, 468] as [number, number],
  v_mu_mol: [712, 485] as [number, number],
  v_mu_lp: [705, 552] as [number, number],
  v_mol_qs: [738, 540] as [number, number],
  v_mol_po: [838, 528] as [number, number],

  v_st_ca: [422, 522] as [number, number],
  v_st_ma: [372, 535] as [number, number],
  v_ca_vi: [505, 522] as [number, number],
  v_vi_mu: [592, 548] as [number, number],
  v_vi_bo: [502, 555] as [number, number],
  v_bo_lp: [606, 568] as [number, number],
  v_bo_sb: [598, 635] as [number, number],
  v_lp_qs: [712, 625] as [number, number],
  v_qs_ca: [718, 655] as [number, number],
  v_qs_po: [805, 642] as [number, number],
  v_sb_ca: [702, 705] as [number, number],
  v_se_ca: [708, 772] as [number, number],
};

export const TERRITORIES: TerritoryDef[] = [
  // === ZONE 1: CENTRO STORICO (5) ===
  {
    id: 'castello',
    name: 'Castello',
    shortName: 'Castello',
    zone: 'centro_storico',
    neighbors: ['stampace', 'marina', 'villanova', 'san_benedetto', 'la_vega', 'is_maglias'],
    polygon: [V.v_mg_ca, V.v_lv_ca, V.v_sb_vi, V.v_ca_vi, V.v_st_ca],
    cx: 468,
    cy: 478,
    landmark: 'Bastione di Saint Remy & Torre dell’Elefante',
  },
  {
    id: 'stampace',
    name: 'Stampace',
    shortName: 'Stampace',
    zone: 'centro_storico',
    neighbors: ['sant_avendrace', 'tuvixeddu', 'is_maglias', 'castello', 'marina'],
    polygon: [V.v_sa_st, V.v_sa_tu, V.v_tu_mg, V.v_mg_ca, V.v_st_ca, V.v_st_ma, V.m_sw, V.st_sw],
    cx: 350,
    cy: 514,
    landmark: "Piazza Yenne & Chiesa di Sant'Efisio",
  },
  {
    id: 'marina',
    name: 'Marina',
    shortName: 'Marina',
    zone: 'centro_storico',
    neighbors: ['stampace', 'castello', 'villanova', 'bonaria', 'giorgino'],
    polygon: [V.m_sw, V.v_st_ma, V.v_st_ca, V.v_ca_vi, V.v_vi_bo, V.m_se],
    cx: 438,
    cy: 572,
    landmark: 'Via Roma, Portici & Porto Storico',
  },
  {
    id: 'villanova',
    name: 'Villanova',
    shortName: 'Villanova',
    zone: 'centro_storico',
    neighbors: ['castello', 'marina', 'bonaria', 'monte_urpinu', 'san_benedetto'],
    polygon: [V.v_sb_vi, V.v_sb_mu, V.v_vi_mu, V.v_vi_bo, V.v_ca_vi],
    cx: 548,
    cy: 512,
    landmark: 'San Domenico & Vicoli Fioriti',
  },
  {
    id: 'bonaria',
    name: 'Bonaria',
    shortName: 'Bonaria',
    zone: 'centro_storico',
    neighbors: ['marina', 'villanova', 'monte_urpinu', 'la_palma', 'san_bartolomeo'],
    polygon: [V.m_se, V.v_vi_bo, V.v_vi_mu, V.v_bo_lp, V.v_bo_sb, V.b_sw],
    cx: 552,
    cy: 598,
    landmark: 'Basilica di Nostra Signora di Bonaria & Su Siccu',
  },

  // === ZONE 2: COLLI & NORD-OVEST (6) ===
  {
    id: 'sant_avendrace',
    name: "Sant'Avendrace",
    shortName: "S. Avendrace",
    zone: 'colli_nord_ovest',
    neighbors: ['giorgino', 'santa_gilla', 'san_michele', 'tuvixeddu', 'stampace'],
    polygon: [V.sg_sw, V.v_sg_sm, V.v_sm_sa, V.v_sm_tu, V.v_sa_tu, V.v_sa_st, V.sa_sw],
    cx: 224,
    cy: 436,
    landmark: 'Viale Sant’Avendrace & Grotta della Vipera',
  },
  {
    id: 'tuvixeddu',
    name: 'Tuvixeddu - Tuvumannu',
    shortName: 'Tuvixeddu',
    zone: 'colli_nord_ovest',
    neighbors: ['sant_avendrace', 'san_michele', 'is_mirrionis', 'is_maglias', 'stampace'],
    polygon: [V.v_sm_tu, V.v_sm_im, V.v_im_mg, V.v_tu_mg, V.v_sa_tu],
    cx: 328,
    cy: 424,
    landmark: 'Necropoli Punica di Tuvixeddu',
  },
  {
    id: 'san_michele',
    name: 'San Michele',
    shortName: 'S. Michele',
    zone: 'colli_nord_ovest',
    neighbors: ['santa_gilla', 'mulinu_becciu', 'is_mirrionis', 'tuvixeddu', 'sant_avendrace'],
    polygon: [V.v_sg_sm, V.v_mb_sm, V.v_mb_im, V.v_sm_im, V.v_sm_tu, V.v_sm_sa],
    cx: 274,
    cy: 336,
    landmark: 'Castello e Colle di San Michele',
  },
  {
    id: 'is_mirrionis',
    name: 'Is Mirrionis',
    shortName: 'Is Mirrionis',
    zone: 'colli_nord_ovest',
    neighbors: ['san_michele', 'mulinu_becciu', 'monte_claro', 'la_vega', 'is_maglias', 'tuvixeddu'],
    polygon: [V.v_mb_im, V.v_mb_mc, V.v_mc_lv, V.v_im_lv, V.v_im_mg, V.v_sm_im],
    cx: 382,
    cy: 338,
    landmark: 'Ospedale SS. Trinità & Via Is Mirrionis',
  },
  {
    id: 'is_maglias',
    name: 'Is Maglias',
    shortName: 'Is Maglias',
    zone: 'colli_nord_ovest',
    neighbors: ['tuvixeddu', 'is_mirrionis', 'la_vega', 'castello', 'stampace'],
    polygon: [V.v_im_mg, V.v_im_lv, V.v_lv_ca, V.v_mg_ca, V.v_tu_mg],
    cx: 412,
    cy: 426,
    landmark: 'Piazza d’Armi & Facoltà di Ingegneria',
  },
  {
    id: 'la_vega',
    name: 'La Vega',
    shortName: 'La Vega',
    zone: 'colli_nord_ovest',
    neighbors: ['is_mirrionis', 'monte_claro', 'fonsarda', 'san_benedetto', 'castello', 'is_maglias'],
    polygon: [V.v_mc_lv, V.v_mc_fo, V.v_lv_sb, V.v_lv_ca, V.v_im_lv],
    cx: 484,
    cy: 368,
    landmark: 'Giardini Pubblici & Galleria Comunale',
  },

  // === ZONE 3: LAGUNA & SANTA GILLA (3) ===
  {
    id: 'giorgino',
    name: 'Giorgino',
    shortName: 'Giorgino',
    zone: 'laguna_santa_gilla',
    neighbors: ['santa_gilla', 'sant_avendrace', 'marina'],
    polygon: [
      [82, 562],
      [162, 536],
      [246, 560],
      [236, 628],
      [134, 648],
      [74, 612],
    ],
    cx: 158,
    cy: 594,
    landmark: 'Villaggio Pescatori & Ponte della Scafa',
  },
  {
    id: 'santa_gilla',
    name: 'Santa Gilla - Fangario',
    shortName: 'Santa Gilla',
    zone: 'laguna_santa_gilla',
    neighbors: ['giorgino', 'sant_avendrace', 'san_michele', 'mulinu_becciu'],
    polygon: [V.nw0, V.nw1, V.v_mb_sm, V.v_sg_sm, V.sg_sw],
    cx: 196,
    cy: 266,
    landmark: 'Stagno di Santa Gilla & Viale Elmas',
  },
  {
    id: 'mulinu_becciu',
    name: 'Mulinu Becciu',
    shortName: 'Mulinu Becciu',
    zone: 'laguna_santa_gilla',
    neighbors: ['santa_gilla', 'is_bingias', 'pirri_centro', 'monte_claro', 'is_mirrionis', 'san_michele'],
    polygon: [V.nw1, V.v_ib_mb, V.v_pc_mc, V.v_mb_mc, V.v_mb_im, V.v_mb_sm],
    cx: 334,
    cy: 228,
    landmark: 'Ospedale Brotzu & Piazza Salvo D’Acquisto',
  },

  // === ZONE 4: MUNICIPALITÀ DI PIRRI (6) ===
  {
    id: 'is_bingias',
    name: 'Is Bingias - Terramaini',
    shortName: 'Terramaini',
    zone: 'pirri',
    neighbors: ['mulinu_becciu', 'barracca_manna', 'pirri_centro'],
    polygon: [V.p_nw, V.p_n1, V.v_ib_bm, V.v_ib_mb, V.nw1],
    cx: 368,
    cy: 132,
    landmark: 'Parco di Terramaini',
  },
  {
    id: 'barracca_manna',
    name: 'Barracca Manna',
    shortName: 'Barracca Manna',
    zone: 'pirri',
    neighbors: ['is_bingias', 'pirri_centro', 'monreale'],
    polygon: [V.p_n1, V.p_n2, V.v_bm_mo, V.v_ib_bm],
    cx: 530,
    cy: 100,
    landmark: 'Colline Nord di Pirri',
  },
  {
    id: 'pirri_centro',
    name: 'Pirri Centro',
    shortName: 'Pirri Centro',
    zone: 'pirri',
    neighbors: ['is_bingias', 'barracca_manna', 'monreale', 'villa_doloretta', 'monte_claro', 'mulinu_becciu'],
    polygon: [V.v_ib_bm, V.v_bm_mo, V.v_mo_pc, V.v_pc_vd, V.v_pc_mc, V.v_ib_mb],
    cx: 506,
    cy: 192,
    landmark: 'Piazza Italia & Parco dell’Ex Vetreria',
  },
  {
    id: 'monreale',
    name: 'Monreale',
    shortName: 'Monreale',
    zone: 'pirri',
    neighbors: ['barracca_manna', 'pirri_centro', 'villa_doloretta', 'cep'],
    polygon: [V.p_n2, V.p_ne, V.e_ne, V.v_mo_cep, V.v_mo_pc, V.v_bm_mo],
    cx: 690,
    cy: 146,
    landmark: 'Viale Monreale & Confine Monserrato',
  },
  {
    id: 'monte_claro',
    name: 'Monte Claro',
    shortName: 'Monte Claro',
    zone: 'pirri',
    neighbors: ['mulinu_becciu', 'pirri_centro', 'villa_doloretta', 'fonsarda', 'la_vega', 'is_mirrionis'],
    polygon: [V.v_mb_mc, V.v_pc_mc, V.v_pc_vd, V.v_mc_vd, V.v_mc_fo, V.v_mc_lv],
    cx: 444,
    cy: 274,
    landmark: 'Parco di Monte Claro & Villa Clara',
  },
  {
    id: 'villa_doloretta',
    name: 'Villa Doloretta',
    shortName: 'V. Doloretta',
    zone: 'pirri',
    neighbors: ['monte_claro', 'pirri_centro', 'monreale', 'cep', 'fonsarda'],
    polygon: [V.v_pc_vd, V.v_mo_pc, V.v_mo_cep, V.v_vd_cep, V.v_mc_vd],
    cx: 572,
    cy: 266,
    landmark: 'Via Vesalio & Piazza Italia Sud',
  },

  // === ZONE 5: CITTÀ MODERNA & EST (6) ===
  {
    id: 'fonsarda',
    name: 'Fonsarda',
    shortName: 'Fonsarda',
    zone: 'citta_moderna',
    neighbors: ['monte_claro', 'villa_doloretta', 'cep', 'genneruxi', 'san_benedetto', 'la_vega'],
    polygon: [V.v_mc_fo, V.v_mc_vd, V.v_vd_cep, V.v_cep_ge, V.v_fo_ge, V.v_lv_sb],
    cx: 576,
    cy: 358,
    landmark: 'Parco della Musica & Teatro Lirico',
  },
  {
    id: 'cep',
    name: 'CEP',
    shortName: 'CEP',
    zone: 'citta_moderna',
    neighbors: ['monreale', 'villa_doloretta', 'fonsarda', 'genneruxi', 'molentargius'],
    polygon: [V.v_mo_cep, V.e_ne, V.e_e1, V.v_cep_mol, V.v_cep_ge, V.v_vd_cep],
    cx: 742,
    cy: 294,
    landmark: 'Via Castiglione & Piazza Giovanni XXIII Nord',
  },
  {
    id: 'san_benedetto',
    name: 'San Benedetto',
    shortName: 'S. Benedetto',
    zone: 'citta_moderna',
    neighbors: ['castello', 'la_vega', 'fonsarda', 'genneruxi', 'monte_urpinu', 'villanova'],
    polygon: [V.v_lv_ca, V.v_lv_sb, V.v_fo_ge, V.v_ge_mu, V.v_sb_mu, V.v_sb_vi],
    cx: 564,
    cy: 436,
    landmark: 'Mercato Civico di San Benedetto',
  },
  {
    id: 'genneruxi',
    name: 'Genneruxi',
    shortName: 'Genneruxi',
    zone: 'citta_moderna',
    neighbors: ['fonsarda', 'cep', 'molentargius', 'monte_urpinu', 'san_benedetto'],
    polygon: [V.v_cep_ge, V.v_cep_mol, V.v_ge_mol, V.v_ge_mu, V.v_fo_ge],
    cx: 688,
    cy: 398,
    landmark: 'Parco di Genneruxi & Via Londra',
  },
  {
    id: 'monte_urpinu',
    name: 'Monte Urpinu',
    shortName: 'Monte Urpinu',
    zone: 'citta_moderna',
    neighbors: ['villanova', 'san_benedetto', 'genneruxi', 'molentargius', 'la_palma', 'bonaria'],
    polygon: [V.v_sb_mu, V.v_ge_mu, V.v_ge_mol, V.v_mu_mol, V.v_mu_lp, V.v_bo_lp, V.v_vi_mu],
    cx: 652,
    cy: 506,
    landmark: 'Parco di Monte Urpinu & Viale Europa',
  },
  {
    id: 'molentargius',
    name: 'Molentargius',
    shortName: 'Molentargius',
    zone: 'citta_moderna',
    neighbors: ['cep', 'genneruxi', 'monte_urpinu', 'la_palma', 'quartiere_sole', 'poetto'],
    polygon: [V.v_cep_mol, V.e_e1, V.e_e2, V.v_mol_po, V.v_mol_qs, V.v_mu_lp, V.v_mu_mol, V.v_ge_mol],
    cx: 812,
    cy: 452,
    landmark: 'Parco Naturale delle Saline & Fenicotteri Rosa',
  },

  // === ZONE 6: COSTA SUD & POETTO (6) ===
  {
    id: 'la_palma',
    name: 'La Palma',
    shortName: 'La Palma',
    zone: 'costa_sud_poetto',
    neighbors: ['bonaria', 'monte_urpinu', 'molentargius', 'quartiere_sole', 'san_bartolomeo'],
    polygon: [V.v_bo_lp, V.v_mu_lp, V.v_mol_qs, V.v_lp_qs, V.v_bo_sb],
    cx: 662,
    cy: 594,
    landmark: 'Via La Palma & Viale Poetto',
  },
  {
    id: 'san_bartolomeo',
    name: 'San Bartolomeo',
    shortName: 'S. Bartolomeo',
    zone: 'costa_sud_poetto',
    neighbors: ['bonaria', 'la_palma', 'quartiere_sole', 'calamosca', 'sant_elia'],
    polygon: [V.b_sw, V.v_bo_sb, V.v_lp_qs, V.v_qs_ca, V.v_sb_ca, V.c_w1],
    cx: 636,
    cy: 676,
    landmark: 'Borgo San Bartolomeo & Stadio',
  },
  {
    id: 'quartiere_sole',
    name: 'Quartiere del Sole',
    shortName: 'Q. del Sole',
    zone: 'costa_sud_poetto',
    neighbors: ['molentargius', 'la_palma', 'san_bartolomeo', 'calamosca', 'poetto'],
    polygon: [V.v_mol_qs, V.v_mol_po, V.v_qs_po, V.v_qs_ca, V.v_lp_qs],
    cx: 766,
    cy: 594,
    landmark: 'Piazza L’Unione Sarda & Lungosaline',
  },
  {
    id: 'sant_elia',
    name: "Sant'Elia",
    shortName: "Sant'Elia",
    zone: 'costa_sud_poetto',
    neighbors: ['san_bartolomeo', 'calamosca', 'poetto'],
    polygon: [V.c_w1, V.v_sb_ca, V.v_se_ca, V.c_sw, V.se_sw],
    cx: 654,
    cy: 750,
    landmark: "Borgo Sant'Elia, Lazzaretto & Lungomare",
  },
  {
    id: 'calamosca',
    name: 'Calamosca - Sella del Diavolo',
    shortName: 'Sella Diavolo',
    zone: 'costa_sud_poetto',
    neighbors: ['san_bartolomeo', 'quartiere_sole', 'sant_elia', 'poetto'],
    polygon: [V.v_sb_ca, V.v_qs_ca, V.v_qs_po, V.c_e, V.c_se, V.v_se_ca],
    cx: 758,
    cy: 716,
    landmark: 'Promontorio Sella del Diavolo & Spiaggia Calamosca',
  },
  {
    id: 'poetto',
    name: 'Poetto - Marina Piccola',
    shortName: 'Poetto',
    zone: 'costa_sud_poetto',
    neighbors: ['molentargius', 'quartiere_sole', 'calamosca', 'sant_elia'],
    polygon: [V.v_mol_po, V.e_e2, V.e_e3, V.e_se, V.c_e, V.v_qs_po],
    cx: 886,
    cy: 584,
    landmark: 'Lungomare Poetto & Porticciolo Marina Piccola',
  },
];

export const TERRITORY_BY_ID: Record<string, TerritoryDef> = Object.fromEntries(
  TERRITORIES.map((t) => [t.id, t]),
);

export const ZONE_TERRITORIES: Record<ZoneId, string[]> = ZONES.reduce(
  (acc, z) => {
    acc[z.id] = TERRITORIES.filter((t) => t.zone === z.id).map((t) => t.id);
    return acc;
  },
  {} as Record<ZoneId, string[]>,
);

// Visual bridge & sea routes connecting non-touching polygons
export const SEA_LINKS: SeaLink[] = [
  {
    from: 'giorgino',
    to: 'marina',
    label: 'Ponte della Scafa',
    path: 'M 244 590 Q 306 604 370 578',
  },
  {
    from: 'giorgino',
    to: 'sant_avendrace',
    label: 'SS 195 Laguna',
    path: 'M 178 540 Q 198 505 206 485',
  },
  {
    from: 'giorgino',
    to: 'santa_gilla',
    label: 'Canale Santa Gilla',
    path: 'M 118 552 Q 86 448 136 350',
  },
  {
    from: 'sant_elia',
    to: 'poetto',
    label: 'Rotta Sella del Diavolo',
    path: 'M 684 790 Q 828 818 890 656',
  },
];

export function polygonToPoints(poly: [number, number][]): string {
  return poly.map(([x, y]) => `${x},${y}`).join(' ');
}
