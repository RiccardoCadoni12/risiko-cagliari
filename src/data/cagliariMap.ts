export type ZoneId =
  | 'capoterra'
  | 'sestu'
  | 'quartucciu'
  | 'quartu'
  | 'cagliari_nord'
  | 'cagliari_centro'
  | 'cagliari_est';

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
    id: 'capoterra',
    name: 'Capoterra',
    shortName: 'Capoterra',
    bonus: 3,
    tint: '#58A4A6',
    stroke: '#2B6E70',
    description: "Poggio dei Pini, Maddalena Spiaggia, Capoterra Centro e Frutti d'Oro (4 territori)",
  },
  {
    id: 'sestu',
    name: 'Sestu',
    shortName: 'Sestu',
    bonus: 3,
    tint: '#C98A55',
    stroke: '#8A5424',
    description: 'Corte del Sole, Sestu Centro, Cortexandra e San Gemiliano (4 territori)',
  },
  {
    id: 'quartucciu',
    name: 'Quartucciu',
    shortName: 'Quartucciu',
    bonus: 3,
    tint: '#9B7FB8',
    stroke: '#5E447A',
    description: "Quartucciu Centro, Sant'Isidoro, Le Serre e Is Pontis Paris (4 territori)",
  },
  {
    id: 'cagliari_nord',
    name: 'Cagliari — Pirri & Laguna',
    shortName: 'Pirri & Nord',
    bonus: 4,
    tint: '#7BA468',
    stroke: '#456B34',
    description: 'Giorgino-Santa Gilla, Mulinu Becciu, Pirri Centro, Barracca Manna-Monreale e Monte Claro-Fonsarda (5 territori)',
  },
  {
    id: 'cagliari_est',
    name: 'Cagliari — Est & Poetto',
    shortName: 'Cagliari Est',
    bonus: 4,
    tint: '#D4AB4C',
    stroke: '#8E6D1B',
    description: "CEP-Genneruxi, Monte Urpinu-La Palma, Molentargius, Sant'Elia-S. Bartolomeo e Calamosca-Poetto (5 territori)",
  },
  {
    id: 'quartu',
    name: "Quartu Sant'Elena",
    shortName: 'Quartu',
    bonus: 5,
    tint: '#6694C2',
    stroke: '#305B87',
    description: "Pitz'e Serra, Quartu Centro, Bellavista, Poetto Quartu, Margine Rosso, Foxi e Flumini (7 territori)",
  },
  {
    id: 'cagliari_centro',
    name: 'Cagliari — Centro & Colli',
    shortName: 'Cagliari Centro',
    bonus: 6,
    tint: '#C97568',
    stroke: '#873E33',
    description: 'Castello, Stampace, Marina, Villanova, Bonaria, S. Avendrace, Tuvixeddu, S. Michele, Is Mirrionis, La Vega e S. Benedetto (11 territori)',
  },
];

export const ZONE_BY_ID: Record<ZoneId, ZoneDef> = Object.fromEntries(
  ZONES.map((z) => [z.id, z]),
) as Record<ZoneId, ZoneDef>;

// Shared vertex mesh (1200x840) for the Metropolitan Area of Cagliari:
// Capoterra (SW), Sestu (NW), Cagliari (Center/Pirri/Poetto), Quartucciu (NE), Quartu Sant'Elena (East Coast)
const V = {
  // === CAPOTERRA (SW across Stagno di Santa Gilla) ===
  cap_nw: [46, 540] as [number, number],
  cap_n1: [138, 492] as [number, number],
  cap_ne: [232, 530] as [number, number],
  cap_e1: [242, 622] as [number, number],
  cap_e2: [212, 718] as [number, number],
  cap_se: [168, 792] as [number, number],
  cap_s: [125, 782] as [number, number],
  cap_sw: [68, 768] as [number, number],
  cap_w1: [38, 658] as [number, number],
  cap_mid: [142, 636] as [number, number],

  // === SESTU (NW) ===
  se_nw: [130, 118] as [number, number],
  se_n1: [265, 54] as [number, number],
  se_n2: [418, 46] as [number, number],
  se_ne: [525, 94] as [number, number],
  se_sw: [118, 220] as [number, number],
  v_cs_sc: [268, 140] as [number, number],
  v_sc_sg: [408, 128] as [number, number],
  v_sg_cx: [242, 202] as [number, number],
  v_mb_cx: [362, 188] as [number, number],
  v_bm_sg: [482, 175] as [number, number],
  v_q_se: [552, 188] as [number, number],

  // === QUARTUCCIU (NE) ===
  q_n1: [696, 64] as [number, number],
  q_ne: [866, 112] as [number, number],
  v_qc_si: [716, 162] as [number, number],
  v_ls_qc: [625, 214] as [number, number],
  v_qc_ip: [692, 248] as [number, number],
  v_bm_ls: [568, 288] as [number, number],
  v_ls_cep: [664, 338] as [number, number],
  v_ip_mol: [726, 354] as [number, number],
  v_si_ps: [882, 218] as [number, number],
  v_ip_qu: [824, 296] as [number, number],
  v_ip_qpo: [796, 368] as [number, number],

  // === QUARTU SANT'ELENA (EAST & LITORALE) ===
  qe_n1: [1018, 142] as [number, number],
  qe_ne: [1144, 242] as [number, number],
  qe_e1: [1166, 408] as [number, number],
  qe_e2: [1152, 588] as [number, number],
  qe_se: [1082, 704] as [number, number],
  qe_s1: [980, 686] as [number, number],
  qe_s2: [896, 616] as [number, number],
  v_ps_be: [1002, 262] as [number, number],
  v_qu_be: [968, 366] as [number, number],
  v_qu_mr: [922, 454] as [number, number],
  v_be_fo: [1042, 434] as [number, number],
  v_mr_fo: [1006, 526] as [number, number],
  v_fo_fl: [1056, 568] as [number, number],
  v_mol_qpo: [816, 464] as [number, number],
  v_qpo_po: [814, 548] as [number, number],

  // === CAGLIARI PIRRI & NORD ===
  sg_sw: [124, 358] as [number, number],
  v_sg_mb: [264, 274] as [number, number],
  v_sg_sm: [214, 344] as [number, number],
  v_mb_im: [322, 292] as [number, number],
  v_mb_mc: [364, 276] as [number, number],
  v_mb_pc: [386, 238] as [number, number],
  v_pc_bm: [472, 240] as [number, number],
  v_mc_bm: [524, 296] as [number, number],
  v_mc_lv: [438, 322] as [number, number],
  v_fo_sb: [512, 396] as [number, number],
  v_fo_cep: [588, 378] as [number, number],

  // === CAGLIARI CENTRO & COLLI ===
  v_sm_sa: [206, 400] as [number, number],
  v_sm_tu: [272, 396] as [number, number],
  v_sm_im: [326, 374] as [number, number],
  v_im_tu: [366, 396] as [number, number],
  v_im_lv: [432, 392] as [number, number],
  v_lv_ca: [450, 420] as [number, number],
  v_lv_sb: [498, 422] as [number, number],
  sa_sw: [186, 498] as [number, number],
  v_sa_tu: [282, 468] as [number, number],
  v_sa_st: [268, 518] as [number, number],
  v_tu_ca: [368, 468] as [number, number],
  v_im_ca: [416, 464] as [number, number],
  v_sb_vi: [502, 468] as [number, number],
  v_sb_mu: [572, 474] as [number, number],
  v_sb_cep: [604, 458] as [number, number],
  st_sw: [284, 562] as [number, number],
  m_sw: [356, 600] as [number, number],
  v_st_ma: [362, 538] as [number, number],
  v_st_ca: [412, 526] as [number, number],
  v_ca_vi: [492, 526] as [number, number],
  v_vi_bo: [488, 558] as [number, number],
  v_vi_mu: [570, 552] as [number, number],
  m_se: [482, 624] as [number, number],
  b_sw: [532, 646] as [number, number],
  v_bo_mu: [588, 572] as [number, number],
  v_bo_sb: [582, 642] as [number, number],

  // === CAGLIARI EST & POETTO ===
  v_cep_mol: [712, 448] as [number, number],
  v_mu_mol: [688, 552] as [number, number],
  v_mol_po: [794, 544] as [number, number],
  v_mu_po: [696, 628] as [number, number],
  v_se_po: [696, 708] as [number, number],
  v_se_end: [694, 778] as [number, number],
  c_sw: [646, 796] as [number, number],
  c_w2: [582, 764] as [number, number],
  c_w1: [572, 718] as [number, number],
  v_po_e: [818, 676] as [number, number],
  c_se: [772, 768] as [number, number],
};

export const TERRITORIES: TerritoryDef[] = [
  // ========================
  // 1. CAPOTERRA (4) — +3
  // ========================
  {
    id: 'poggio_pini',
    name: 'Poggio dei Pini',
    shortName: 'Poggio Pini',
    zone: 'capoterra',
    neighbors: ['maddalena_spiaggia', 'capoterra_centro', 'frutti_doro', 'giorgino_sg'],
    polygon: [V.cap_nw, V.cap_n1, V.cap_mid, V.cap_w1],
    cx: 96,
    cy: 584,
    landmark: 'Lago di Poggio dei Pini & Colline di Capoterra',
  },
  {
    id: 'maddalena_spiaggia',
    name: 'Maddalena Spiaggia',
    shortName: 'Maddalena Sp.',
    zone: 'capoterra',
    neighbors: ['poggio_pini', 'frutti_doro', 'giorgino_sg', 'marina'],
    polygon: [V.cap_n1, V.cap_ne, V.cap_e1, V.cap_mid],
    cx: 188,
    cy: 572,
    landmark: 'Spiaggia La Maddalena & SS 195 Sulcitana',
  },
  {
    id: 'capoterra_centro',
    name: 'Capoterra Centro',
    shortName: 'Capoterra',
    zone: 'capoterra',
    neighbors: ['poggio_pini', 'frutti_doro'],
    polygon: [V.cap_w1, V.cap_mid, V.cap_s, V.cap_sw],
    cx: 96,
    cy: 712,
    landmark: 'Chiesa di Sant’Efisio & Monte Arcosu',
  },
  {
    id: 'frutti_doro',
    name: "Frutti d'Oro - Torre Ulivi",
    shortName: "Frutti d'Oro",
    zone: 'capoterra',
    neighbors: ['poggio_pini', 'maddalena_spiaggia', 'capoterra_centro'],
    polygon: [V.cap_mid, V.cap_e1, V.cap_e2, V.cap_se, V.cap_s],
    cx: 182,
    cy: 710,
    landmark: "Litorale Frutti d'Oro & Torre degli Ulivi",
  },

  // ========================
  // 2. SESTU (4) — +3
  // ========================
  {
    id: 'corte_sole',
    name: 'Sestu — Corte del Sole',
    shortName: 'Corte Sole',
    zone: 'sestu',
    neighbors: ['sestu_centro', 'cortexandra', 'giorgino_sg'],
    polygon: [V.se_nw, V.se_n1, V.v_cs_sc, V.v_sg_cx, V.se_sw],
    cx: 196,
    cy: 148,
    landmark: 'Ex SS 131 & Polo Commerciale Sestu',
  },
  {
    id: 'sestu_centro',
    name: 'Sestu Centro',
    shortName: 'Sestu Centro',
    zone: 'sestu',
    neighbors: ['corte_sole', 'cortexandra', 'san_gemiliano'],
    polygon: [V.se_n1, V.se_n2, V.v_sc_sg, V.v_cs_sc],
    cx: 340,
    cy: 96,
    landmark: 'Chiesa di San Giorgio & Centro Storico Sestu',
  },
  {
    id: 'cortexandra',
    name: 'Cortexandra',
    shortName: 'Cortexandra',
    zone: 'sestu',
    neighbors: ['corte_sole', 'sestu_centro', 'san_gemiliano', 'mulinu_becciu', 'pirri_centro'],
    polygon: [V.v_cs_sc, V.v_sc_sg, V.v_bm_sg, V.v_mb_cx, V.v_sg_cx],
    cx: 356,
    cy: 166,
    landmark: 'Cortexandra & Policlinico Universitario',
  },
  {
    id: 'san_gemiliano',
    name: 'San Gemiliano',
    shortName: 'S. Gemiliano',
    zone: 'sestu',
    neighbors: ['sestu_centro', 'cortexandra', 'barracca_monreale', 'quartucciu_centro'],
    polygon: [V.se_n2, V.se_ne, V.v_q_se, V.v_bm_sg, V.v_sc_sg],
    cx: 476,
    cy: 124,
    landmark: 'Chiesa Campestre di San Gemiliano',
  },

  // ========================
  // 3. QUARTUCCIU (4) — +3
  // ========================
  {
    id: 'quartucciu_centro',
    name: 'Quartucciu Centro',
    shortName: 'Quartucciu',
    zone: 'quartucciu',
    neighbors: ['san_gemiliano', 'sant_isidoro', 'le_serre', 'is_pontis_paris'],
    polygon: [V.se_ne, V.q_n1, V.v_qc_si, V.v_qc_ip, V.v_ls_qc, V.v_q_se],
    cx: 632,
    cy: 152,
    landmark: 'Piazza Crocifisso & Chiesa di San Giorgio',
  },
  {
    id: 'sant_isidoro',
    name: "Sant'Isidoro - Pill'e Matta",
    shortName: "S. Isidoro",
    zone: 'quartucciu',
    neighbors: ['quartucciu_centro', 'is_pontis_paris', 'pitze_serra', 'quartu_centro'],
    polygon: [V.q_n1, V.q_ne, V.v_si_ps, V.v_ip_qu, V.v_qc_ip, V.v_qc_si],
    cx: 792,
    cy: 176,
    landmark: "Tomba dei Giganti Is Concias & Pill'e Matta",
  },
  {
    id: 'le_serre',
    name: 'Le Serre - Su Idanu',
    shortName: 'Le Serre',
    zone: 'quartucciu',
    neighbors: ['quartucciu_centro', 'is_pontis_paris', 'barracca_monreale', 'cep_genneruxi'],
    polygon: [V.v_q_se, V.v_ls_qc, V.v_qc_ip, V.v_ls_cep, V.v_bm_ls],
    cx: 622,
    cy: 266,
    landmark: 'Parco Le Serre & Confine Selargius/Monserrato',
  },
  {
    id: 'is_pontis_paris',
    name: 'Is Pontis Paris',
    shortName: 'Pontis Paris',
    zone: 'quartucciu',
    neighbors: ['quartucciu_centro', 'sant_isidoro', 'le_serre', 'cep_genneruxi', 'molentargius', 'quartu_centro'],
    polygon: [V.v_qc_ip, V.v_ip_qu, V.v_ip_qpo, V.v_ip_mol, V.v_ls_cep],
    cx: 742,
    cy: 314,
    landmark: 'Via Nazionale & Porta delle Saline',
  },

  // ========================
  // 4. QUARTU SANT'ELENA (7) — +5
  // ========================
  {
    id: 'pitze_serra',
    name: "Pitz'e Serra",
    shortName: "Pitz'e Serra",
    zone: 'quartu',
    neighbors: ['sant_isidoro', 'bellavista', 'quartu_centro'],
    polygon: [V.q_ne, V.qe_n1, V.v_ps_be, V.v_si_ps],
    cx: 942,
    cy: 188,
    landmark: "Parco di Pitz'e Serra & Chiesa San Luca",
  },
  {
    id: 'bellavista',
    name: 'Bellavista - Santo Stefano',
    shortName: 'Bellavista',
    zone: 'quartu',
    neighbors: ['pitze_serra', 'quartu_centro', 'margine_rosso', 'foxi'],
    polygon: [V.qe_n1, V.qe_ne, V.qe_e1, V.v_be_fo, V.v_qu_be, V.v_ps_be],
    cx: 1068,
    cy: 302,
    landmark: 'Colline di Bellavista & Piana di Quartu',
  },
  {
    id: 'quartu_centro',
    name: "Quartu Sant'Elena Centro",
    shortName: 'Quartu Centro',
    zone: 'quartu',
    neighbors: ['sant_isidoro', 'is_pontis_paris', 'pitze_serra', 'bellavista', 'poetto_quartu', 'margine_rosso'],
    polygon: [V.v_si_ps, V.v_ps_be, V.v_qu_be, V.v_qu_mr, V.v_ip_qpo, V.v_ip_qu],
    cx: 902,
    cy: 334,
    landmark: "Basilica di Sant'Elena & Via Eligio Porcu",
  },
  {
    id: 'poetto_quartu',
    name: 'Poetto di Quartu',
    shortName: 'Poetto Quartu',
    zone: 'quartu',
    neighbors: ['quartu_centro', 'margine_rosso', 'molentargius', 'calamosca_poetto'],
    polygon: [V.v_ip_qpo, V.v_qu_mr, V.qe_s2, V.v_qpo_po, V.v_mol_qpo],
    cx: 862,
    cy: 496,
    landmark: 'Lungomare Poetto di Quartu & Bussola',
  },
  {
    id: 'margine_rosso',
    name: 'Margine Rosso',
    shortName: 'Margine Rosso',
    zone: 'quartu',
    neighbors: ['quartu_centro', 'bellavista', 'poetto_quartu', 'foxi', 'flumini'],
    polygon: [V.v_qu_mr, V.v_qu_be, V.v_be_fo, V.v_mr_fo, V.qe_s1, V.qe_s2],
    cx: 960,
    cy: 530,
    landmark: 'Rotonda Margine Rosso & Spiaggia',
  },
  {
    id: 'foxi',
    name: "Foxi - Sant'Andrea",
    shortName: 'Foxi',
    zone: 'quartu',
    neighbors: ['bellavista', 'margine_rosso', 'flumini'],
    polygon: [V.v_be_fo, V.qe_e1, V.qe_e2, V.v_fo_fl, V.v_mr_fo],
    cx: 1086,
    cy: 494,
    landmark: "Litorale di Foxi & Torretta Sant'Andrea",
  },
  {
    id: 'flumini',
    name: 'Flumini di Quartu',
    shortName: 'Flumini',
    zone: 'quartu',
    neighbors: ['margine_rosso', 'foxi'],
    polygon: [V.v_mr_fo, V.v_fo_fl, V.qe_e2, V.qe_se, V.qe_s1],
    cx: 1054,
    cy: 628,
    landmark: 'Litorale di Flumini & Capitana',
  },

  // ========================
  // 5. CAGLIARI PIRRI & LAGUNA (5) — +4
  // ========================
  {
    id: 'giorgino_sg',
    name: 'Giorgino - Santa Gilla',
    shortName: 'Santa Gilla',
    zone: 'cagliari_nord',
    neighbors: ['corte_sole', 'mulinu_becciu', 'san_michele', 'sant_avendrace', 'marina', 'poggio_pini', 'maddalena_spiaggia'],
    polygon: [V.se_sw, V.v_sg_cx, V.v_sg_mb, V.v_sg_sm, V.sg_sw],
    cx: 192,
    cy: 284,
    landmark: 'Stagno di Santa Gilla, Giorgino & Ponte della Scafa',
  },
  {
    id: 'mulinu_becciu',
    name: 'Mulinu Becciu',
    shortName: 'Mulinu Becciu',
    zone: 'cagliari_nord',
    neighbors: ['cortexandra', 'giorgino_sg', 'pirri_centro', 'monte_claro_fonsarda', 'is_mirrionis', 'san_michele'],
    polygon: [V.v_sg_cx, V.v_mb_cx, V.v_mb_pc, V.v_mb_mc, V.v_mb_im, V.v_sg_mb],
    cx: 322,
    cy: 242,
    landmark: 'Ospedale Brotzu & Piazza Salvo D’Acquisto',
  },
  {
    id: 'pirri_centro',
    name: 'Pirri Centro - Terramaini',
    shortName: 'Pirri Centro',
    zone: 'cagliari_nord',
    neighbors: ['cortexandra', 'mulinu_becciu', 'barracca_monreale', 'monte_claro_fonsarda'],
    polygon: [V.v_mb_cx, V.v_bm_sg, V.v_pc_bm, V.v_mc_bm, V.v_mb_mc, V.v_mb_pc],
    cx: 434,
    cy: 232,
    landmark: 'Piazza Italia, Ex Vetreria & Parco Terramaini',
  },
  {
    id: 'barracca_monreale',
    name: 'Barracca Manna - Monreale',
    shortName: 'Barracca M.',
    zone: 'cagliari_nord',
    neighbors: ['san_gemiliano', 'le_serre', 'pirri_centro', 'monte_claro_fonsarda'],
    polygon: [V.v_bm_sg, V.v_q_se, V.v_bm_ls, V.v_mc_bm, V.v_pc_bm],
    cx: 522,
    cy: 238,
    landmark: 'Barracca Manna, Monreale & Villa Doloretta',
  },
  {
    id: 'monte_claro_fonsarda',
    name: 'Monte Claro - Fonsarda',
    shortName: 'Monte Claro',
    zone: 'cagliari_nord',
    neighbors: ['mulinu_becciu', 'pirri_centro', 'barracca_monreale', 'cep_genneruxi', 'san_benedetto', 'la_vega', 'is_mirrionis'],
    polygon: [V.v_mb_mc, V.v_mc_bm, V.v_bm_ls, V.v_fo_cep, V.v_fo_sb, V.v_mc_lv],
    cx: 494,
    cy: 334,
    landmark: 'Parco di Monte Claro & Teatro Lirico',
  },

  // ========================
  // 6. CAGLIARI CENTRO & COLLI (11) — +6
  // ========================
  {
    id: 'san_michele',
    name: 'San Michele',
    shortName: 'S. Michele',
    zone: 'cagliari_centro',
    neighbors: ['giorgino_sg', 'mulinu_becciu', 'is_mirrionis', 'tuvixeddu', 'sant_avendrace'],
    polygon: [V.v_sg_sm, V.v_sg_mb, V.v_mb_im, V.v_sm_im, V.v_sm_tu, V.v_sm_sa],
    cx: 272,
    cy: 344,
    landmark: 'Castello e Colle di San Michele',
  },
  {
    id: 'sant_avendrace',
    name: "Sant'Avendrace",
    shortName: 'S. Avendrace',
    zone: 'cagliari_centro',
    neighbors: ['giorgino_sg', 'san_michele', 'tuvixeddu', 'stampace'],
    polygon: [V.sg_sw, V.v_sg_sm, V.v_sm_sa, V.v_sm_tu, V.v_sa_tu, V.v_sa_st, V.sa_sw],
    cx: 218,
    cy: 440,
    landmark: "Viale Sant'Avendrace & Grotta della Vipera",
  },
  {
    id: 'tuvixeddu',
    name: 'Tuvixeddu - Tuvumannu',
    shortName: 'Tuvixeddu',
    zone: 'cagliari_centro',
    neighbors: ['san_michele', 'sant_avendrace', 'is_mirrionis', 'stampace'],
    polygon: [V.v_sm_tu, V.v_sm_im, V.v_im_tu, V.v_tu_ca, V.v_sa_tu],
    cx: 324,
    cy: 430,
    landmark: 'Necropoli Punica di Tuvixeddu',
  },
  {
    id: 'is_mirrionis',
    name: 'Is Mirrionis - Is Maglias',
    shortName: 'Is Mirrionis',
    zone: 'cagliari_centro',
    neighbors: ['mulinu_becciu', 'monte_claro_fonsarda', 'san_michele', 'tuvixeddu', 'la_vega', 'castello', 'stampace'],
    polygon: [V.v_mb_im, V.v_mb_mc, V.v_mc_lv, V.v_im_lv, V.v_im_ca, V.v_tu_ca, V.v_im_tu, V.v_sm_im],
    cx: 384,
    cy: 378,
    landmark: "SS. Trinità & Piazza d'Armi",
  },
  {
    id: 'la_vega',
    name: 'La Vega',
    shortName: 'La Vega',
    zone: 'cagliari_centro',
    neighbors: ['monte_claro_fonsarda', 'is_mirrionis', 'san_benedetto', 'castello'],
    polygon: [V.v_mc_lv, V.v_fo_sb, V.v_lv_sb, V.v_lv_ca, V.v_im_lv],
    cx: 464,
    cy: 384,
    landmark: 'Giardini Pubblici & Galleria Comunale',
  },
  {
    id: 'san_benedetto',
    name: 'San Benedetto',
    shortName: 'S. Benedetto',
    zone: 'cagliari_centro',
    neighbors: ['monte_claro_fonsarda', 'la_vega', 'castello', 'villanova', 'cep_genneruxi', 'monte_urpinu_palma'],
    polygon: [V.v_lv_ca, V.v_lv_sb, V.v_fo_sb, V.v_fo_cep, V.v_sb_cep, V.v_sb_mu, V.v_sb_vi],
    cx: 534,
    cy: 432,
    landmark: 'Mercato Civico di San Benedetto',
  },
  {
    id: 'stampace',
    name: 'Stampace',
    shortName: 'Stampace',
    zone: 'cagliari_centro',
    neighbors: ['sant_avendrace', 'tuvixeddu', 'is_mirrionis', 'castello', 'marina'],
    polygon: [V.v_sa_st, V.v_sa_tu, V.v_tu_ca, V.v_im_ca, V.v_st_ca, V.v_st_ma, V.m_sw, V.st_sw],
    cx: 342,
    cy: 518,
    landmark: "Piazza Yenne & Chiesa di Sant'Efisio",
  },
  {
    id: 'castello',
    name: 'Castello',
    shortName: 'Castello',
    zone: 'cagliari_centro',
    neighbors: ['is_mirrionis', 'la_vega', 'san_benedetto', 'villanova', 'marina', 'stampace'],
    polygon: [V.v_im_ca, V.v_lv_ca, V.v_sb_vi, V.v_ca_vi, V.v_st_ca],
    cx: 454,
    cy: 482,
    landmark: 'Bastione di Saint Remy & Torre dell’Elefante',
  },
  {
    id: 'villanova',
    name: 'Villanova',
    shortName: 'Villanova',
    zone: 'cagliari_centro',
    neighbors: ['castello', 'san_benedetto', 'monte_urpinu_palma', 'bonaria', 'marina'],
    polygon: [V.v_sb_vi, V.v_sb_mu, V.v_vi_mu, V.v_vi_bo, V.v_ca_vi],
    cx: 532,
    cy: 516,
    landmark: 'San Domenico & Vicoli Fioriti',
  },
  {
    id: 'marina',
    name: 'Marina',
    shortName: 'Marina',
    zone: 'cagliari_centro',
    neighbors: ['stampace', 'castello', 'villanova', 'bonaria', 'giorgino_sg', 'maddalena_spiaggia'],
    polygon: [V.m_sw, V.v_st_ma, V.v_st_ca, V.v_ca_vi, V.v_vi_bo, V.m_se],
    cx: 426,
    cy: 574,
    landmark: 'Via Roma, Portici & Porto di Cagliari',
  },
  {
    id: 'bonaria',
    name: 'Bonaria',
    shortName: 'Bonaria',
    zone: 'cagliari_centro',
    neighbors: ['marina', 'villanova', 'monte_urpinu_palma', 'sant_elia_sb'],
    polygon: [V.m_se, V.v_vi_bo, V.v_vi_mu, V.v_bo_mu, V.v_bo_sb, V.b_sw],
    cx: 538,
    cy: 602,
    landmark: 'Basilica di Bonaria & Lungomare Su Siccu',
  },

  // ========================
  // 7. CAGLIARI EST & POETTO (5) — +4
  // ========================
  {
    id: 'cep_genneruxi',
    name: 'CEP - Genneruxi',
    shortName: 'CEP-Genneruxi',
    zone: 'cagliari_est',
    neighbors: ['le_serre', 'is_pontis_paris', 'monte_claro_fonsarda', 'san_benedetto', 'monte_urpinu_palma', 'molentargius'],
    polygon: [V.v_bm_ls, V.v_ls_cep, V.v_ip_mol, V.v_cep_mol, V.v_sb_cep, V.v_fo_cep],
    cx: 646,
    cy: 384,
    landmark: 'Parco di Genneruxi & Piazza Giovanni XXIII',
  },
  {
    id: 'monte_urpinu_palma',
    name: 'Monte Urpinu - La Palma',
    shortName: 'M. Urpinu',
    zone: 'cagliari_est',
    neighbors: ['san_benedetto', 'villanova', 'bonaria', 'cep_genneruxi', 'molentargius', 'calamosca_poetto', 'sant_elia_sb'],
    polygon: [V.v_sb_mu, V.v_sb_cep, V.v_cep_mol, V.v_mu_mol, V.v_mu_po, V.v_bo_sb, V.v_bo_mu, V.v_vi_mu],
    cx: 634,
    cy: 548,
    landmark: 'Parco di Monte Urpinu & La Palma',
  },
  {
    id: 'molentargius',
    name: 'Saline di Molentargius',
    shortName: 'Molentargius',
    zone: 'cagliari_est',
    neighbors: ['is_pontis_paris', 'cep_genneruxi', 'monte_urpinu_palma', 'calamosca_poetto', 'poetto_quartu'],
    polygon: [V.v_ip_mol, V.v_ip_qpo, V.v_mol_qpo, V.v_mol_po, V.v_mu_mol, V.v_cep_mol],
    cx: 756,
    cy: 462,
    landmark: 'Parco Naturale delle Saline & Fenicotteri Rosa',
  },
  {
    id: 'sant_elia_sb',
    name: "Sant'Elia - San Bartolomeo",
    shortName: "Sant'Elia",
    zone: 'cagliari_est',
    neighbors: ['bonaria', 'monte_urpinu_palma', 'calamosca_poetto'],
    polygon: [V.b_sw, V.v_bo_sb, V.v_mu_po, V.v_se_po, V.v_se_end, V.c_sw, V.c_w2, V.c_w1],
    cx: 632,
    cy: 714,
    landmark: "Stadio, Borgo Sant'Elia & Lazzaretto",
  },
  {
    id: 'calamosca_poetto',
    name: 'Calamosca - Poetto Cagliari',
    shortName: 'Poetto CA',
    zone: 'cagliari_est',
    neighbors: ['monte_urpinu_palma', 'molentargius', 'sant_elia_sb', 'poetto_quartu'],
    polygon: [V.v_mu_mol, V.v_mol_po, V.v_qpo_po, V.v_po_e, V.c_se, V.v_se_end, V.v_se_po, V.v_mu_po],
    cx: 754,
    cy: 664,
    landmark: 'Sella del Diavolo, Quartiere del Sole & Marina Piccola',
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

// Bridges & lagoon roads crossing Stagno di Santa Gilla and Golfo degli Angeli
export const SEA_LINKS: SeaLink[] = [
  {
    from: 'maddalena_spiaggia',
    to: 'marina',
    label: 'Ponte della Scafa / SS 195',
    path: 'M 234 574 Q 305 600 364 580',
  },
  {
    from: 'maddalena_spiaggia',
    to: 'giorgino_sg',
    label: 'Laguna Santa Gilla',
    path: 'M 176 502 Q 164 422 178 346',
  },
  {
    from: 'poggio_pini',
    to: 'giorgino_sg',
    label: 'Strada Macchiareddu',
    path: 'M 94 522 Q 80 420 132 344',
  },
  {
    from: 'giorgino_sg',
    to: 'marina',
    label: 'Ponte della Scafa',
    path: 'M 152 356 Q 112 528 362 590',
  },
];

export function polygonToPoints(poly: [number, number][]): string {
  return poly.map(([x, y]) => `${x},${y}`).join(' ');
}
