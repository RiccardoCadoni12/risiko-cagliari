import React, { useEffect, useRef } from 'react';
import { Music, Volume2, X } from 'lucide-react';
import {
  getZoneEasterEggKind,
  getZoneMedia,
  type ZoneEasterEggKind,
} from '../data/zoneMedia';
import {
  isSoundMuted,
  playCoolCaddishRiff,
  playKekkedduFallback,
  playOptionalClipOrFallback,
  playPrimoMoloChime,
  playSconvoltsStadiumChant,
  playSgribazBeatDrop,
  playSoniaFallback,
  playWaterfallRoar,
  stopEasterEggAudio,
} from '../utils/soundFx';

export { getZoneEasterEggKind, type ZoneEasterEggKind };

export interface ZoneEasterEggEvent {
  id: string;
  kind: ZoneEasterEggKind;
  territoryId: string;
  clipIndex?: number;
  playedInClick?: boolean;
}

interface CharacterConfig {
  badge: string;
  title: string;
  quote: string;
  subtitle: string;
  monogram: string;
  emoji: string;
  isMusic?: boolean;
}

const CHARACTER_CONFIG: Record<
  Exclude<ZoneEasterEggKind, 'primo_molo' | 'pirri_cascata'>,
  CharacterConfig
> = {
  kekkeddu: {
    badge: 'SAN MICHELE · KEKKEDDU',
    title: 'Kekkeddu',
    quote: '«LILLILALLA AL BURRO!»',
    subtitle: 'Attacco su San Michele',
    monogram: 'KK',
    emoji: '🧈',
  },
  sgribaz: {
    badge: 'GENNERUXI · SGRIBAZ',
    title: 'Sgribaz',
    quote: "🎵 Un'altra lingua (feat. Praci)",
    subtitle: 'Genneruxi Soundtrack',
    monogram: 'SG',
    emoji: '🎤',
    isMusic: true,
  },
  sconvolts: {
    badge: "SANT'ELIA · SCONVOLTS 1987",
    title: 'Sconvolts Cagliari',
    quote: '«FORZA CASTEDDU! SCONVOLTS!»',
    subtitle: 'Coro dalla Curva Nord',
    monogram: 'SC',
    emoji: '🔴🔵',
    isMusic: true,
  },
  cool_caddish: {
    badge: 'TORRE STELLE · COOL CADDISH',
    title: 'Cool Caddish',
    quote: '🎵 Torre delle Stelle',
    subtitle: 'Cool Caddish & Steve Hem',
    monogram: 'CC',
    emoji: '🌅',
    isMusic: true,
  },
  sonia: {
    badge: 'SAN BENEDETTO · SONIA 2 EURO',
    title: 'Sonia 2 Euro',
    quote: '«Me li dai due euro?»',
    subtitle: 'Pedaggio a San Benedetto',
    monogram: '2€',
    emoji: '🪙',
  },
  pdb: {
    badge: 'VILLANOVA · PDB',
    title: 'PDB',
    quote: '«PDB!»',
    subtitle: 'Attacco su Villanova',
    monogram: 'PDB',
    emoji: '🔥',
  },
  in_testa: {
    badge: 'QUARTU CENTRO · IN TESTA',
    title: 'Ma te lo vuoi entrare in testa',
    quote: '«Ma te lo vuoi entrare in testa?!»',
    subtitle: 'Attacco su Quartu Centro',
    monogram: 'QT',
    emoji: '🤯',
  },
  uno: {
    badge: 'MULINU BECCIU · UNO',
    title: 'UNO',
    quote: '«UNO!»',
    subtitle: 'Attacco su Mulinu Becciu',
    monogram: '1',
    emoji: '🃏',
  },
  fashtidio: {
    badge: 'SESTU CENTRO · FASHTIDIO',
    title: 'Fashtidio',
    quote: '«FASHTIDIOO!»',
    subtitle: 'Attacco su Sestu Centro',
    monogram: 'FS',
    emoji: '😤',
  },
  ceh_ceh_ceh: {
    badge: 'CAPOTERRA · CEH CEH CEH',
    title: 'Ceh Ceh Ceh',
    quote: '«Ceh ceh ceh...»',
    subtitle: 'Perso nei boschi di Capoterra',
    monogram: 'CEH',
    emoji: '🌲',
  },
  vele: {
    badge: 'QUARTUCCIU · ALLE VELE',
    title: 'Horus — Alle Vele',
    quote: '🎵 Alle Vele a fare male!',
    subtitle: 'Attacco su Quartucciu',
    monogram: 'VL',
    emoji: '⛵',
    isMusic: true,
  },
};

function playFallbackForKind(kind: ZoneEasterEggKind): void {
  switch (kind) {
    case 'kekkeddu':
      playKekkedduFallback();
      break;
    case 'sgribaz':
      playSgribazBeatDrop();
      break;
    case 'sconvolts':
      playSconvoltsStadiumChant();
      break;
    case 'cool_caddish':
      playCoolCaddishRiff();
      break;
    case 'sonia':
      playSoniaFallback();
      break;
    case 'pdb':
    case 'in_testa':
    case 'uno':
    case 'fashtidio':
    case 'ceh_ceh_ceh':
    case 'vele':
      playPrimoMoloChime();
      break;
    case 'primo_molo':
      playPrimoMoloChime();
      break;
    case 'pirri_cascata':
      playWaterfallRoar();
      break;
  }
}

export function playZoneEasterEggAudio(
  kind: ZoneEasterEggKind,
  clipIndex = 0,
  onEnded?: () => void,
): void {
  if (isSoundMuted()) return;
  const media = getZoneMedia(kind);
  const activeAudio =
    media.audioClips.length > 0 ? media.audioClips[clipIndex % media.audioClips.length] : null;
  if (activeAudio) {
    playOptionalClipOrFallback(activeAudio, () => playFallbackForKind(kind), onEnded);
  } else {
    playFallbackForKind(kind);
  }
}

interface ZoneEasterEggBannerProps {
  event: ZoneEasterEggEvent;
  onClose: () => void;
}

export const ZoneEasterEggBanner: React.FC<ZoneEasterEggBannerProps> = ({ event, onClose }) => {
  const lastPlayedIdRef = useRef<string | null>(null);
  const closeAfterAudioTimerRef = useRef<number | null>(null);
  const media = getZoneMedia(event.kind);
  const clipIdx = event.clipIndex ?? 0;
  const activePhoto =
    media.photos.length > 0 ? media.photos[clipIdx % media.photos.length] : null;
  const activeAudio =
    media.audioClips.length > 0 ? media.audioClips[clipIdx % media.audioClips.length] : null;

  const scheduleCloseAfterAudio = () => {
    if (closeAfterAudioTimerRef.current !== null) {
      window.clearTimeout(closeAfterAudioTimerRef.current);
    }
    closeAfterAudioTimerRef.current = window.setTimeout(() => {
      onClose();
    }, 1400);
  };

  const triggerAudio = () => {
    if (closeAfterAudioTimerRef.current !== null) {
      window.clearTimeout(closeAfterAudioTimerRef.current);
      closeAfterAudioTimerRef.current = null;
    }
    playZoneEasterEggAudio(event.kind, clipIdx, scheduleCloseAfterAudio);
  };

  useEffect(() => {
    return () => {
      if (closeAfterAudioTimerRef.current !== null) {
        window.clearTimeout(closeAfterAudioTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (lastPlayedIdRef.current === event.id) return;
    lastPlayedIdRef.current = event.id;
    // Skip re-firing if audio was already started synchronously inside the user's click handler
    if (!event.playedInClick) {
      triggerAudio();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id]);

  const handleClose = () => {
    if (closeAfterAudioTimerRef.current !== null) {
      window.clearTimeout(closeAfterAudioTimerRef.current);
      closeAfterAudioTimerRef.current = null;
    }
    stopEasterEggAudio();
    onClose();
  };

  return (
    <div
      className={`zone-easter-egg egg-${event.kind}`}
      role="status"
      aria-live="polite"
      data-egg-kind={event.kind}
    >
      <button
        type="button"
        className="egg-close-btn"
        onClick={handleClose}
        aria-label="Chiudi effetto zona"
      >
        <X size={15} aria-hidden="true" />
      </button>

      {event.kind === 'primo_molo' ? (
        <div className="egg-primo-molo">
          <div className="egg-pm-emblem">
            {activePhoto ? (
              <img
                src={activePhoto}
                alt="Logo Primo Molo Villasimius"
                className="egg-pm-custom-img"
              />
            ) : (
              <svg
                viewBox="0 0 236 78"
                className="egg-pm-svg"
                role="img"
                aria-label="Logo Primo Molo Villasimius"
              >
                <defs>
                  <linearGradient id="pmGold" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFE69A" />
                    <stop offset="50%" stopColor="#E6B24A" />
                    <stop offset="100%" stopColor="#C48A26" />
                  </linearGradient>
                  <linearGradient id="pmSea" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#2CC5D8" />
                    <stop offset="100%" stopColor="#138CA6" />
                  </linearGradient>
                </defs>
                <path d="M 18 52 Q 118 45 218 52" fill="none" stroke="url(#pmSea)" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M 42 59 Q 118 53 194 59" fill="none" stroke="url(#pmSea)" strokeWidth="1.6" strokeLinecap="round" opacity="0.72" />
                <g transform="translate(34, 26)" stroke="#F2C662" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="0" cy="-10" r="3.4" />
                  <line x1="0" y1="-6.5" x2="0" y2="11" />
                  <line x1="-6.5" y1="-2" x2="6.5" y2="-2" />
                  <path d="M -9 5 C -7 12, 7 12, 9 5" />
                </g>
                <text
                  x="130"
                  y="27"
                  textAnchor="middle"
                  fill="url(#pmGold)"
                  fontFamily="Georgia, serif"
                  fontWeight="800"
                  fontSize="17"
                  letterSpacing="1.8"
                >
                  PRIMO MOLO
                </text>
                <text
                  x="130"
                  y="41"
                  textAnchor="middle"
                  fill="#CBEFF6"
                  fontFamily="sans-serif"
                  fontWeight="700"
                  fontSize="7.4"
                  letterSpacing="1.5"
                >
                  VILLASIMIUS · PORTO TURISTICO
                </text>
                <g stroke="#F0C35B" strokeWidth="1.4" opacity="0.82">
                  <line x1="88" y1="67" x2="148" y2="67" />
                  <circle cx="81" cy="67" r="1.5" fill="#FFE69A" stroke="none" />
                  <circle cx="155" cy="67" r="1.5" fill="#FFE69A" stroke="none" />
                </g>
              </svg>
            )}
          </div>
          <div className="egg-caption-row">
            <span>🍹 Attacco a Villasimius — Aperitivo al Primo Molo!</span>
          </div>
        </div>
      ) : event.kind === 'pirri_cascata' ? (
        <div className="egg-pirri">
          <div className="egg-pirri-visual" aria-hidden="true">
            {activePhoto ? (
              <img src={activePhoto} alt="Pirri cascata" className="egg-portrait-img" />
            ) : (
              <svg viewBox="0 0 64 56" className="egg-waterfall-svg">
                <rect x="0" y="0" width="64" height="56" rx="10" fill="#0B4F6C" />
                <path d="M 14 4 L 14 44" stroke="#7AE4F2" strokeWidth="5" strokeLinecap="round" className="wf-stream wf-s1" />
                <path d="M 26 2 L 26 45" stroke="#B7F4FC" strokeWidth="6" strokeLinecap="round" className="wf-stream wf-s2" />
                <path d="M 38 4 L 38 45" stroke="#7AE4F2" strokeWidth="5" strokeLinecap="round" className="wf-stream wf-s3" />
                <path d="M 49 6 L 49 44" stroke="#D7FBFF" strokeWidth="4" strokeLinecap="round" className="wf-stream wf-s4" />
                <ellipse cx="32" cy="47" rx="24" ry="5" fill="#CCF7FC" opacity="0.85" />
                <ellipse cx="32" cy="49" rx="18" ry="3.2" fill="#FFFFFF" opacity="0.7" />
              </svg>
            )}
          </div>
          <div className="egg-pirri-copy">
            <span className="egg-badge-pill egg-badge-aqua">🌊 ALLERTA PIRRI</span>
            <strong>Cascata in corso!</strong>
            <span className="egg-pirri-sub">Appena attacchi Pirri scende il diluvio universale</span>
          </div>
          <button
            type="button"
            className="egg-mini-action egg-mini-aqua"
            onClick={triggerAudio}
            title="Ripeti suono cascata"
          >
            <Volume2 size={14} aria-hidden="true" />
          </button>
        </div>
      ) : (
        (() => {
          const cfg = CHARACTER_CONFIG[event.kind];
          return (
            <div className="egg-person-layout">
              <div className="egg-portrait-frame">
                {activePhoto ? (
                  <img src={activePhoto} alt={cfg.title} className="egg-portrait-img" />
                ) : (
                  <div className="egg-portrait-placeholder" aria-hidden="true">
                    <span className="egg-portrait-emoji">{cfg.emoji}</span>
                    <span className="egg-portrait-mono">{cfg.monogram}</span>
                  </div>
                )}
              </div>

              <div className="egg-person-body">
                <div className="egg-person-top">
                  <span className={`egg-badge-pill egg-pill-${event.kind}`}>
                    {cfg.isMusic && <Music size={11} aria-hidden="true" />}
                    {cfg.badge}
                  </span>
                </div>

                <div className={`egg-quote-box ${cfg.isMusic ? 'is-music' : ''}`}>
                  <strong>{cfg.quote}</strong>
                  {cfg.isMusic && (
                    <div className="egg-eq" aria-hidden="true">
                      <span />
                      <span />
                      <span />
                      <span />
                    </div>
                  )}
                </div>

                <div className="egg-person-footer">
                  <span className="egg-person-sub">
                    {activeAudio
                      ? `Audio locale${media.audioClips.length > 1 ? ` (${(clipIdx % media.audioClips.length) + 1}/${media.audioClips.length})` : ''}`
                      : cfg.subtitle}
                  </span>
                  <button
                    type="button"
                    className="egg-mini-action"
                    onClick={triggerAudio}
                    title="Riascolta audio"
                  >
                    <Volume2 size={13} aria-hidden="true" /> Riascolta
                  </button>
                </div>
              </div>
            </div>
          );
        })()
      )}
    </div>
  );
};
