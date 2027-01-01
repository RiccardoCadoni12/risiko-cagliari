export type ZoneId =
  | 'capoterra'
  | 'sestu'
  | 'quartucciu'
  | 'villasimius'
  | 'quartu'
  | 'cagliari_est_nord'
  | 'cagliari_centro';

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
  kind?: 'sea' | 'bridge';
  label: string;
  shortLabel?: string;
  labelX?: number;
  labelY?: number;
  fromAnchor: [number, number];
  toAnchor: [number, number];
  path: string;
}

export const ZONES: ZoneDef[] = [
  {
    id: 'capoterra',
    name: 'Capoterra',
    shortName: 'Capoterra',
    bonus: 2,
    tint: '#58A4A6',
    stroke: '#2B6E70',
    description: "Poggio dei Pini, Maddalena Spiaggia, Capoterra Centro e Frutti d'Oro (4 territori)",
  },
  {
    id: 'sestu',
    name: 'Sestu',
    shortName: 'Sestu',
    bonus: 2,
    tint: '#C98A55',
    stroke: '#8A5424',
    description: 'Corte del Sole, Sestu Centro, Cortexandra e San Gemiliano (4 territori)',
  },
  {
    id: 'quartucciu',
    name: 'Quartucciu',
    shortName: 'Quartucciu',
    bonus: 2,
    tint: '#9B7FB8',
    stroke: '#5E447A',
    description: "Quartucciu Centro, Sant'Isidoro, Le Serre e Is Pontis Paris (4 territori)",
  },
  {
    id: 'villasimius',
    name: 'Costa Sud-Est & Villasimius',
    shortName: 'Villasimius',
    bonus: 3,
    tint: '#2E9CA0',
    stroke: '#186366',
    description: 'Capitana, Geremeas, Torre delle Stelle, Solanas e Villasimius (5 territori)',
  },
  {
    id: 'quartu',
    name: "Quartu Sant'Elena",
    shortName: 'Quartu',
    bonus: 4,
    tint: '#6694C2',
    stroke: '#305B87',
    description: "Pitz'e Serra, Bellavista, Quartu Centro, Poetto Quartu, Margine Rosso e Foxi-Flumini (6 territori)",
  },
  {
    id: 'cagliari_est_nord',
    name: 'Cagliari — Pirri & Poetto',
    shortName: 'Pirri & Poetto',
    bonus: 5,
    tint: '#7BA468',
    stroke: '#456B34',
    description: "Santa Gilla, Mulinu Becciu, Pirri, Barracca Manna, Fonsarda-CEP, Genneruxi, Bonaria-Urpinu, Molentargius e Sant'Elia-Poetto (9 territori)",
  },
  {
    id: 'cagliari_centro',
    name: 'Cagliari — Centro & Colli',
    shortName: 'Cagliari Centro',
    bonus: 6,
    tint: '#C97568',
    stroke: '#873E33',
    description: 'Castello, Stampace, Marina, Villanova, S. Avendrace, Tuvixeddu, S. Michele, Is Mirrionis, Monte Claro-La Vega e S. Benedetto (10 territori)',
  },
];

export const ZONE_BY_ID: Record<ZoneId, ZoneDef> = Object.fromEntries(
  ZONES.map((z) => [z.id, z]),
) as Record<ZoneId, ZoneDef>;

// Shared vertex mesh (1440x840) for EXACT 42 classic Risiko territories:
// Capoterra (4), Sestu (4), Quartucciu (4), Villasimius/Costa SE (5), Quartu (6), Cagliari Pirri&Poetto (9), Cagliari Centro&Colli (10)
const V = {
  // === CAPOTERRA (SW — shifted west to open Stagno di Santa Gilla & Porto Canale) ===
  cap_nw: [-24, 556] as [number, number],
  cap_n1: [68, 508] as [number, number],
  cap_ne: [162, 546] as [number, number],
  cap_e1: [172, 638] as [number, number],
  cap_e2: [142, 734] as [number, number],
  cap_se: [98, 808] as [number, number],
  cap_s: [55, 798] as [number, number],
  cap_sw: [-2, 784] as [number, number],
  cap_w1: [-32, 674] as [number, number],
  cap_mid: [72, 652] as [number, number],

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

  // === QUARTU SANT'ELENA (EAST) ===
  qe_n1: [1018, 142] as [number, number],
  qe_ne: [1144, 242] as [number, number],
  qe_e1: [1166, 408] as [number, number],
  v_fl_cap: [1152, 554] as [number, number],
  v_fl_s: [1084, 678] as [number, number],
  qe_s1: [980, 664] as [number, number],
  qe_s2: [896, 616] as [number, number],
  v_ps_be: [1002, 262] as [number, number],
  v_qu_be: [968, 366] as [number, number],
  v_qu_mr: [922, 454] as [number, number],
  v_be_fo: [1042, 434] as [number, number],
  v_mr_fo: [1006, 526] as [number, number],
  v_mol_qpo: [808, 422] as [number, number],
  v_stagno_w: [782, 490] as [number, number],
  v_stagno_e: [835, 494] as [number, number],
  v_qpo_po: [838, 560] as [number, number],

  // === COSTA SUD-EST & VILLASIMIUS (FAR EAST CAPE) ===
  cs_n1: [1278, 354] as [number, number],
  cs_n2: [1378, 430] as [number, number],
  cs_e1: [1414, 552] as [number, number],
  cs_se: [1392, 728] as [number, number],
  cs_s3: [1296, 766] as [number, number],
  cs_s2: [1224, 704] as [number, number],
  cs_s1: [1156, 682] as [number, number],
  v_cap_ge: [1236, 448] as [number, number],
  v_cap_ts: [1196, 574] as [number, number],
  v_ge_so: [1312, 516] as [number, number],
  v_ts_so: [1284, 616] as [number, number],
  v_so_vi: [1338, 618] as [number, number],

  // === CAGLIARI PIRRI & POETTO ===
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
  v_fo_gen: [592, 376] as [number, number],
  v_cep_gen: [720, 386] as [number, number],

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
  v_sb_cep: [604, 462] as [number, number],
  st_sw: [284, 562] as [number, number],
  m_sw: [356, 600] as [number, number],
  v_st_ma: [362, 538] as [number, number],
  v_st_ca: [412, 526] as [number, number],
  v_ca_vi: [492, 526] as [number, number],
  v_vi_bo: [488, 558] as [number, number],
  v_vi_mu: [570, 552] as [number, number],
  m_se: [482, 624] as [number, number],
  b_sw: [532, 646] as [number, number],
  v_bo_sb: [582, 642] as [number, number],

  // === CAGLIARI EST & POETTO ===
  v_cep_mol: [712, 466] as [number, number],
  v_mu_mol: [688, 552] as [number, number],
  v_mol_po: [778, 552] as [number, number],
  v_mu_po: [696, 628] as [number, number],
  v_se_end: [694, 778] as [number, number],
  c_sw: [646, 796] as [number, number],
  c_w2: [582, 764] as [number, number],
  c_w1: [572, 718] as [number, number],
  v_po_e: [818, 676] as [number, number],
  c_se: [772, 768] as [number, number],
};

export const TERRITORIES: TerritoryDef[] = [
  // ========================
  // 1. CAPOTERRA (4) — +2
  // ========================
  {
    id: 'poggio_pini',
    name: 'Poggio dei Pini',
    shortName: 'Poggio Pini',
    zone: 'capoterra',
    neighbors: ['maddalena_spiaggia', 'capoterra_centro', 'frutti_doro', 'giorgino_sg'],
    polygon: [V.cap_nw, V.cap_n1, V.cap_mid, V.cap_w1],
    cx: 26,
    cy: 600,
    landmark: 'Lago di Poggio dei Pini & Colline di Capoterra',
  },
  {
    id: 'maddalena_spiaggia',
    name: 'Maddalena Spiaggia',
    shortName: 'Maddalena Sp.',
    zone: 'capoterra',
    neighbors: ['poggio_pini', 'frutti_doro', 'giorgino_sg', 'marina'],
    polygon: [V.cap_n1, V.cap_ne, V.cap_e1, V.cap_mid],
    cx: 118,
    cy: 588,
    landmark: 'Spiaggia La Maddalena & SS 195 Sulcitana',
  },
  {
    id: 'capoterra_centro',
    name: 'Capoterra Centro',
    shortName: 'Capoterra',
    zone: 'capoterra',
    neighbors: ['poggio_pini', 'frutti_doro'],
    polygon: [V.cap_w1, V.cap_mid, V.cap_s, V.cap_sw],
    cx: 26,
    cy: 728,
    landmark: "Chiesa di Sant'Efisio & Monte Arcosu",
  },
  {
    id: 'frutti_doro',
    name: "Frutti d'Oro - Torre Ulivi",
    shortName: "Frutti d'Oro",
    zone: 'capoterra',
    neighbors: ['poggio_pini', 'maddalena_spiaggia', 'capoterra_centro'],
    polygon: [V.cap_mid, V.cap_e1, V.cap_e2, V.cap_se, V.cap_s],
    cx: 112,
    cy: 726,
    landmark: "Litorale Frutti d'Oro & Torre degli Ulivi",
  },

  // ========================
  // 2. SESTU (4) — +2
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
  // 3. QUARTUCCIU (4) — +2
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
    shortName: 'S. Isidoro',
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
    neighbors: ['quartucciu_centro', 'is_pontis_paris', 'barracca_monreale', 'fonsarda_cep'],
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
    neighbors: ['quartucciu_centro', 'sant_isidoro', 'le_serre', 'fonsarda_cep', 'molentargius', 'quartu_centro'],
    polygon: [V.v_qc_ip, V.v_ip_qu, V.v_ip_qpo, V.v_ip_mol, V.v_ls_cep],
    cx: 742,
    cy: 314,
    landmark: 'Via Nazionale & Porta delle Saline',
  },

  // ========================
  // 4. QUARTU SANT'ELENA (6) — +4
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
    neighbors: ['pitze_serra', 'quartu_centro', 'margine_rosso', 'foxi_flumini'],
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
    neighbors: ['quartu_centro', 'margine_rosso', 'molentargius', 'sant_elia_poetto'],
    polygon: [V.v_ip_qpo, V.v_qu_mr, V.qe_s2, V.v_qpo_po, V.v_stagno_e, V.v_mol_qpo],
    cx: 874,
    cy: 502,
    landmark: 'Lungomare Poetto di Quartu & Bussola',
  },
  {
    id: 'margine_rosso',
    name: 'Margine Rosso',
    shortName: 'Margine Rosso',
    zone: 'quartu',
    neighbors: ['quartu_centro', 'bellavista', 'poetto_quartu', 'foxi_flumini'],
    polygon: [V.v_qu_mr, V.v_qu_be, V.v_be_fo, V.v_mr_fo, V.qe_s1, V.qe_s2],
    cx: 958,
    cy: 528,
    landmark: 'Rotonda Margine Rosso & Spiaggia',
  },
  {
    id: 'foxi_flumini',
    name: 'Foxi - Flumini di Quartu',
    shortName: 'Foxi-Flumini',
    zone: 'quartu',
    neighbors: ['bellavista', 'margine_rosso', 'capitana'],
    polygon: [V.v_be_fo, V.qe_e1, V.v_fl_cap, V.v_fl_s, V.qe_s1, V.v_mr_fo],
    cx: 1076,
    cy: 548,
    landmark: "Litorale di Foxi, Sant'Andrea & Flumini",
  },

  // ========================
  // 5. COSTA SUD-EST & VILLASIMIUS (5) — +3
  // ========================
  {
    id: 'capitana',
    name: 'Capitana - Is Mortorius',
    shortName: 'Capitana',
    zone: 'villasimius',
    neighbors: ['foxi_flumini', 'geremeas', 'torre_stelle'],
    polygon: [V.qe_e1, V.v_cap_ge, V.v_cap_ts, V.cs_s1, V.v_fl_s, V.v_fl_cap],
    cx: 1174,
    cy: 524,
    landmark: 'Porto di Capitana, Baia Azzurra & Is Mortorius',
  },
  {
    id: 'geremeas',
    name: "Geremeas - Kal'e Moru",
    shortName: 'Geremeas',
    zone: 'villasimius',
    neighbors: ['capitana', 'torre_stelle', 'solanas'],
    polygon: [V.qe_e1, V.cs_n1, V.cs_n2, V.v_ge_so, V.v_cap_ge],
    cx: 1274,
    cy: 432,
    landmark: "Spiaggia di Geremeas, Mari Pintau & Kal'e Moru",
  },
  {
    id: 'torre_stelle',
    name: 'Torre delle Stelle',
    shortName: 'Torre Stelle',
    zone: 'villasimius',
    neighbors: ['capitana', 'geremeas', 'solanas', 'villasimius'],
    polygon: [V.v_cap_ge, V.v_ge_so, V.v_ts_so, V.cs_s2, V.cs_s1, V.v_cap_ts],
    cx: 1236,
    cy: 604,
    landmark: "Cannesisa, Genn'e Mari & Promontorio Torre delle Stelle",
  },
  {
    id: 'solanas',
    name: 'Solanas',
    shortName: 'Solanas',
    zone: 'villasimius',
    neighbors: ['geremeas', 'torre_stelle', 'villasimius'],
    polygon: [V.v_ge_so, V.cs_n2, V.cs_e1, V.v_so_vi, V.v_ts_so],
    cx: 1344,
    cy: 544,
    landmark: 'Spiaggia di Solanas & Capo Boi',
  },
  {
    id: 'villasimius',
    name: 'Villasimius - Capo Carbonara',
    shortName: 'Villasimius',
    zone: 'villasimius',
    neighbors: ['torre_stelle', 'solanas', 'sant_elia_poetto'],
    polygon: [V.v_ts_so, V.v_so_vi, V.cs_e1, V.cs_se, V.cs_s3, V.cs_s2],
    cx: 1326,
    cy: 686,
    landmark: 'Porto Giunco, Punta Molentis & Area Marina Capo Carbonara',
  },

  // ========================
  // 6. CAGLIARI — PIRRI & POETTO (9) — +5
  // ========================
  {
    id: 'giorgino_sg',
    name: 'Giorgino - Santa Gilla',
    shortName: 'Santa Gilla',
    zone: 'cagliari_est_nord',
    neighbors: [
      'corte_sole',
      'mulinu_becciu',
      'san_michele',
      'sant_avendrace',
      'poggio_pini',
      'maddalena_spiaggia',
      'marina',
    ],
    polygon: [V.se_sw, V.v_sg_cx, V.v_sg_mb, V.v_sg_sm, V.sg_sw],
    cx: 192,
    cy: 284,
    landmark: 'Stagno di Santa Gilla, Giorgino & Ponte della Scafa',
  },
  {
    id: 'mulinu_becciu',
    name: 'Mulinu Becciu',
    shortName: 'Mulinu Becciu',
    zone: 'cagliari_est_nord',
    neighbors: ['cortexandra', 'giorgino_sg', 'pirri_centro', 'monte_claro_lavega', 'is_mirrionis', 'san_michele'],
    polygon: [V.v_sg_cx, V.v_mb_cx, V.v_mb_pc, V.v_mb_mc, V.v_mb_im, V.v_sg_mb],
    cx: 322,
    cy: 242,
    landmark: "Ospedale Brotzu & Piazza Salvo D'Acquisto",
  },
  {
    id: 'pirri_centro',
    name: 'Pirri Centro - Terramaini',
    shortName: 'Pirri Centro',
    zone: 'cagliari_est_nord',
    neighbors: ['cortexandra', 'mulinu_becciu', 'barracca_monreale', 'monte_claro_lavega'],
    polygon: [V.v_mb_cx, V.v_bm_sg, V.v_pc_bm, V.v_mc_bm, V.v_mb_mc, V.v_mb_pc],
    cx: 434,
    cy: 232,
    landmark: 'Piazza Italia, Ex Vetreria & Parco Terramaini',
  },
  {
    id: 'barracca_monreale',
    name: 'Barracca Manna - Monreale',
    shortName: 'Barracca M.',
    zone: 'cagliari_est_nord',
    neighbors: ['san_gemiliano', 'le_serre', 'pirri_centro', 'monte_claro_lavega', 'fonsarda_cep'],
    polygon: [V.v_bm_sg, V.v_q_se, V.v_bm_ls, V.v_mc_bm, V.v_pc_bm],
    cx: 522,
    cy: 238,
    landmark: 'Barracca Manna, Monreale & Villa Doloretta',
  },
  {
    id: 'fonsarda_cep',
    name: 'Fonsarda - CEP',
    shortName: 'Fonsarda-CEP',
    zone: 'cagliari_est_nord',
    neighbors: ['barracca_monreale', 'le_serre', 'is_pontis_paris', 'molentargius', 'genneruxi', 'san_benedetto', 'monte_claro_lavega'],
    polygon: [V.v_mc_bm, V.v_bm_ls, V.v_ls_cep, V.v_ip_mol, V.v_cep_gen, V.v_fo_gen, V.v_fo_sb],
    cx: 602,
    cy: 340,
    landmark: 'Parco della Musica, Teatro Lirico & Via Castiglione',
  },
  {
    id: 'genneruxi',
    name: 'Genneruxi',
    shortName: 'Genneruxi',
    zone: 'cagliari_est_nord',
    neighbors: ['fonsarda_cep', 'molentargius', 'bonaria_urpinu', 'san_benedetto'],
    polygon: [V.v_fo_gen, V.v_cep_gen, V.v_cep_mol, V.v_sb_cep],
    cx: 658,
    cy: 422,
    landmark: 'Parco di Genneruxi, Via Londra & Via Parigi',
  },
  {
    id: 'bonaria_urpinu',
    name: 'Bonaria - Monte Urpinu',
    shortName: 'Bonaria-Urpinu',
    zone: 'cagliari_est_nord',
    neighbors: ['marina', 'villanova', 'san_benedetto', 'genneruxi', 'molentargius', 'sant_elia_poetto'],
    polygon: [
      V.m_se,
      V.v_vi_bo,
      V.v_vi_mu,
      V.v_sb_mu,
      V.v_sb_cep,
      V.v_cep_mol,
      V.v_mu_mol,
      V.v_mu_po,
      V.v_bo_sb,
      V.b_sw,
    ],
    cx: 616,
    cy: 564,
    landmark: 'Basilica di Bonaria, Parco Monte Urpinu & La Palma',
  },
  {
    id: 'molentargius',
    name: 'Saline di Molentargius',
    shortName: 'Molentargius',
    zone: 'cagliari_est_nord',
    neighbors: ['is_pontis_paris', 'fonsarda_cep', 'genneruxi', 'bonaria_urpinu', 'sant_elia_poetto', 'poetto_quartu'],
    polygon: [V.v_ip_mol, V.v_ip_qpo, V.v_mol_qpo, V.v_stagno_w, V.v_mol_po, V.v_mu_mol, V.v_cep_mol, V.v_cep_gen],
    cx: 737,
    cy: 472,
    landmark: 'Parco Naturale delle Saline & Fenicotteri Rosa',
  },
  {
    id: 'sant_elia_poetto',
    name: "Sant'Elia - Poetto Cagliari",
    shortName: "S. Elia-Poetto",
    zone: 'cagliari_est_nord',
    neighbors: ['bonaria_urpinu', 'molentargius', 'poetto_quartu', 'villasimius'],
    polygon: [
      V.b_sw,
      V.v_bo_sb,
      V.v_mu_po,
      V.v_mu_mol,
      V.v_mol_po,
      V.v_qpo_po,
      V.v_po_e,
      V.c_se,
      V.v_se_end,
      V.c_sw,
      V.c_w2,
      V.c_w1,
    ],
    cx: 704,
    cy: 688,
    landmark: 'Stadio, Sella del Diavolo, Quartiere del Sole & Marina Piccola',
  },

  // ========================
  // 7. CAGLIARI — CENTRO & COLLI (10) — +6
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
    neighbors: ['mulinu_becciu', 'monte_claro_lavega', 'san_michele', 'tuvixeddu', 'castello', 'stampace'],
    polygon: [V.v_mb_im, V.v_mb_mc, V.v_mc_lv, V.v_im_lv, V.v_im_ca, V.v_tu_ca, V.v_im_tu, V.v_sm_im],
    cx: 384,
    cy: 378,
    landmark: "SS. Trinità & Piazza d'Armi",
  },
  {
    id: 'monte_claro_lavega',
    name: 'Monte Claro - La Vega',
    shortName: 'M. Claro-Vega',
    zone: 'cagliari_centro',
    neighbors: ['mulinu_becciu', 'pirri_centro', 'barracca_monreale', 'fonsarda_cep', 'san_benedetto', 'castello', 'is_mirrionis'],
    polygon: [V.v_mb_mc, V.v_mc_bm, V.v_fo_sb, V.v_lv_sb, V.v_lv_ca, V.v_im_lv, V.v_mc_lv],
    cx: 468,
    cy: 350,
    landmark: 'Parco di Monte Claro, Giardini Pubblici & Galleria Comunale',
  },
  {
    id: 'san_benedetto',
    name: 'San Benedetto',
    shortName: 'S. Benedetto',
    zone: 'cagliari_centro',
    neighbors: ['monte_claro_lavega', 'fonsarda_cep', 'genneruxi', 'bonaria_urpinu', 'villanova', 'castello'],
    polygon: [V.v_lv_ca, V.v_lv_sb, V.v_fo_sb, V.v_fo_gen, V.v_sb_cep, V.v_sb_mu, V.v_sb_vi],
    cx: 540,
    cy: 430,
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
    neighbors: ['is_mirrionis', 'monte_claro_lavega', 'san_benedetto', 'villanova', 'marina', 'stampace'],
    polygon: [V.v_im_ca, V.v_lv_ca, V.v_sb_vi, V.v_ca_vi, V.v_st_ca],
    cx: 454,
    cy: 482,
    landmark: "Bastione di Saint Remy & Torre dell'Elefante",
  },
  {
    id: 'villanova',
    name: 'Villanova',
    shortName: 'Villanova',
    zone: 'cagliari_centro',
    neighbors: ['castello', 'san_benedetto', 'bonaria_urpinu', 'marina'],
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
    neighbors: [
      'stampace',
      'castello',
      'villanova',
      'bonaria_urpinu',
      'maddalena_spiaggia',
      'giorgino_sg',
    ],
    polygon: [V.m_sw, V.v_st_ma, V.v_st_ca, V.v_ca_vi, V.v_vi_bo, V.m_se],
    cx: 426,
    cy: 574,
    landmark: 'Via Roma, Portici & Porto di Cagliari',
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

// Clean, non-overlapping Maritime & Bridge Routes across Stagno di Santa Gilla and Golfo degli Angeli
export const SEA_LINKS: SeaLink[] = [
  {
    from: 'poggio_pini',
    to: 'giorgino_sg',
    kind: 'sea',
    label: 'Rotta Laguna Ovest (Poggio Pini ↔ Santa Gilla)',
    shortLabel: 'Poggio↔S.Gilla',
    labelX: 18,
    labelY: 412,
    fromAnchor: [16, 534],
    toAnchor: [118, 316],
    path: 'M 16 534 Q -14 416 118 316',
  },
  {
    from: 'maddalena_spiaggia',
    to: 'giorgino_sg',
    kind: 'sea',
    label: 'Canale Santa Gilla (Maddalena ↔ Santa Gilla)',
    shortLabel: 'Laguna',
    labelX: 98,
    labelY: 462,
    fromAnchor: [94, 518],
    toAnchor: [126, 344],
    path: 'M 94 518 Q 100 432 126 344',
  },
  {
    from: 'giorgino_sg',
    to: 'marina',
    kind: 'sea',
    label: 'Porto Canale / Giorgino (Santa Gilla ↔ Marina)',
    shortLabel: 'S.Gilla↔Marina',
    labelX: 242,
    labelY: 586,
    fromAnchor: [148, 356],
    toAnchor: [366, 604],
    path: 'M 148 356 C 154 538, 226 610, 366 604',
  },
  {
    from: 'maddalena_spiaggia',
    to: 'marina',
    kind: 'bridge',
    label: 'Ponte della Scafa / SS 195 (Maddalena ↔ Marina)',
    shortLabel: 'Ponte Scafa',
    labelX: 278,
    labelY: 664,
    fromAnchor: [170, 616],
    toAnchor: [388, 612],
    path: 'M 170 616 Q 278 688 388 612',
  },
  {
    from: 'sant_elia_poetto',
    to: 'villasimius',
    kind: 'sea',
    label: 'Rotta Golfo degli Angeli (S. Elia-Poetto ↔ Villasimius)',
    shortLabel: 'S. Elia ↔ Villasimius',
    labelX: 1044,
    labelY: 800,
    fromAnchor: [776, 756],
    toAnchor: [1294, 758],
    path: 'M 776 756 Q 1044 830 1294 758',
  },
];

export function polygonToPoints(poly: [number, number][]): string {
  return poly.map(([x, y]) => `${x},${y}`).join(' ');
}

interface CubicSeg {
  c1: [number, number];
  c2: [number, number];
  end: [number, number];
}

function hashEdge(ax: number, ay: number, bx: number, by: number, salt: number): number {
  let h = (Math.imul(ax + 733, 374761393) ^ Math.imul(ay + 911, 668265263)) | 0;
  h = (h ^ Math.imul(bx + 1237, 2147483647) ^ Math.imul(by + 1597, 1274126177)) | 0;
  h = Math.imul(h ^ (salt * 1597334677), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

function buildOrganicTerritoryPaths(territories: TerritoryDef[]): Record<string, string> {
  const ptKey = ([x, y]: [number, number]) => `${x},${y}`;
  const canonEdgeKey = (a: [number, number], b: [number, number]) => {
    const ka = ptKey(a);
    const kb = ptKey(b);
    return ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
  };

  // 1. Count edge & vertex sharing across the 42-territory mesh (0 T-junctions)
  const edgeCount = new Map<string, number>();
  const vertexCount = new Map<string, number>();

  for (const t of territories) {
    const n = t.polygon.length;
    for (let i = 0; i < n; i++) {
      const a = t.polygon[i];
      const b = t.polygon[(i + 1) % n];
      const vk = ptKey(a);
      vertexCount.set(vk, (vertexCount.get(vk) ?? 0) + 1);
      const ek = canonEdgeKey(a, b);
      edgeCount.set(ek, (edgeCount.get(ek) ?? 0) + 1);
    }
  }

  // 2. Build canonical organic knot sequence for every unique edge (exact endpoint locking!)
  const edgeKnotsCache = new Map<string, [number, number][]>();

  const getCanonicalKnots = (a: [number, number], b: [number, number]): [number, number][] => {
    const ka = ptKey(a);
    const kb = ptKey(b);
    const forward = ka < kb;
    const ek = forward ? `${ka}|${kb}` : `${kb}|${ka}`;
    const p0 = forward ? a : b;
    const p1 = forward ? b : a;

    let knots = edgeKnotsCache.get(ek);
    if (!knots) {
      const dx = p1[0] - p0[0];
      const dy = p1[1] - p0[1];
      const len = Math.hypot(dx, dy);
      const isOuterCoast = (edgeCount.get(ek) ?? 1) === 1;

      if (len < 16) {
        knots = [p0, p1];
      } else {
        const nx = -dy / len;
        const ny = dx / len;
        const steps = Math.max(3, Math.min(6, Math.round(len / 28)));
        // Shared borders meander gently so they never self-intersect; outer coasts curve more richly
        const maxAmp = isOuterCoast ? Math.min(len * 0.11, 13) : Math.min(len * 0.075, 8.2);
        const a1 = (hashEdge(p0[0], p0[1], p1[0], p1[1], 1) * 2 - 1) * maxAmp * 0.78;
        const a2 = (hashEdge(p0[0], p0[1], p1[0], p1[1], 2) * 2 - 1) * maxAmp * 0.52;
        const a3 = (hashEdge(p0[0], p0[1], p1[0], p1[1], 3) * 2 - 1) * maxAmp * 0.24;

        knots = [p0];
        for (let i = 1; i < steps; i++) {
          const t = i / steps;
          const env = Math.sin(Math.PI * t);
          const disp =
            env * (a1 + a2 * Math.cos(Math.PI * t) + a3 * Math.sin(2 * Math.PI * t));
          knots.push([
            Number((p0[0] + dx * t + nx * disp).toFixed(2)),
            Number((p0[1] + dy * t + ny * disp).toFixed(2)),
          ]);
        }
        knots.push(p1);
      }
      edgeKnotsCache.set(ek, knots);
    }

    return forward ? knots : [...knots].reverse();
  };

  // Convert an edge's knot polyline into symmetric Catmull-Rom cubic Bezier segments
  const knotsToCubics = (
    pts: [number, number][],
    startTangent?: [number, number],
    endTangent?: [number, number],
  ): CubicSeg[] => {
    const m = pts.length;
    const tangents: [number, number][] = [];
    for (let i = 0; i < m; i++) {
      if (i === 0) {
        tangents.push(
          startTangent ?? [(pts[1][0] - pts[0][0]) / 3, (pts[1][1] - pts[0][1]) / 3],
        );
      } else if (i === m - 1) {
        tangents.push(
          endTangent ?? [(pts[m - 1][0] - pts[m - 2][0]) / 3, (pts[m - 1][1] - pts[m - 2][1]) / 3],
        );
      } else {
        tangents.push([(pts[i + 1][0] - pts[i - 1][0]) / 6, (pts[i + 1][1] - pts[i - 1][1]) / 6]);
      }
    }

    const segs: CubicSeg[] = [];
    for (let i = 0; i < m - 1; i++) {
      const pA = pts[i];
      const pB = pts[i + 1];
      const tA = tangents[i];
      const tB = tangents[i + 1];
      segs.push({
        c1: [Number((pA[0] + tA[0]).toFixed(2)), Number((pA[1] + tA[1]).toFixed(2))],
        c2: [Number((pB[0] - tB[0]).toFixed(2)), Number((pB[1] - tB[1]).toFixed(2))],
        end: pB,
      });
    }
    return segs;
  };

  const result: Record<string, string> = {};

  for (const t of territories) {
    const poly = t.polygon;
    const n = poly.length;
    const edgeChains: [number, number][][] = [];
    for (let i = 0; i < n; i++) {
      edgeChains.push(getCanonicalKnots(poly[i], poly[(i + 1) % n]));
    }

    // Smooth G1 tangents ONLY at unshared outer cape vertices (vertexCount === 1) so capes look natural
    // while shared junctions remain bit-for-bit identical between neighboring territories!
    const smoothOuterTangent = (idx: number): [number, number] | undefined => {
      const v = poly[idx];
      if ((vertexCount.get(ptKey(v)) ?? 0) !== 1) return undefined;
      const prevChain = edgeChains[(idx - 1 + n) % n];
      const nextChain = edgeChains[idx];
      const prevPt = prevChain[prevChain.length - 2];
      const nextPt = nextChain[1];
      return [(nextPt[0] - prevPt[0]) * 0.19, (nextPt[1] - prevPt[1]) * 0.19];
    };

    const startPt = poly[0];
    const parts: string[] = [`M ${startPt[0]} ${startPt[1]}`];

    for (let i = 0; i < n; i++) {
      const chain = edgeChains[i];
      const tStart = smoothOuterTangent(i);
      const tEnd = smoothOuterTangent((i + 1) % n);
      const segs = knotsToCubics(chain, tStart, tEnd);
      for (const s of segs) {
        parts.push(`C ${s.c1[0]} ${s.c1[1]}, ${s.c2[0]} ${s.c2[1]}, ${s.end[0]} ${s.end[1]}`);
      }
    }
    parts.push('Z');
    result[t.id] = parts.join(' ');
  }

  return result;
}

export const TERRITORY_PATH_BY_ID: Record<string, string> = buildOrganicTerritoryPaths(TERRITORIES);
