import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, Music, Play, Volume2, X } from 'lucide-react';
import {
  isSoundMuted,
  playPrimoMoloChime,
  playSgribazBeatDrop,
  playWaterfallRoar,
  speakChecchedduCalloni,
  stopEasterEggAudio,
} from '../utils/soundFx';

export type ZoneEasterEggKind = 'primo_molo' | 'checcheddu' | 'sgribaz' | 'pirri_cascata';

export interface ZoneEasterEggEvent {
  id: string;
  kind: ZoneEasterEggKind;
  territoryId: string;
  trackIndex?: number;
}

const SGRIBAZ_TRACKS = [
  { title: 'CICATRICI (prod. Enomoney)', videoId: 'ZkteitI37Rs', start: 22 },
  { title: 'FORSE E COME (prod. Enomoney)', videoId: '-9BF-W2Lmgg', start: 18 },
  { title: "Un'altra lingua feat. Praci", videoId: 'TI3P36EBRC0', start: 16 },
  { title: 'DAY BY DAY', videoId: 'yeCRHi3TUoI', start: 15 },
];

const CHECCHEDDU_YOUTUBE = {
  title: 'Alfabeto di Checcheddu — Cagliari',
  videoId: 'ftaoYGa1dc8',
  start: 0,
};

/**
 * Maps attacked territory IDs to Cagliari local Easter eggs:
 * - Villasimius -> Logo "Primo Molo"
 * - Sant'Elia -> Checcheddu "Oh calloni!" (+ YouTube clip)
 * - Genneruxi -> Canzone di Sgribaz (+ YouTube player)
 * - Pirri (Pirri Centro / Barracca Manna) -> Rumore di una cascata
 */
export function getZoneEasterEggKind(territoryId: string): ZoneEasterEggKind | null {
  switch (territoryId) {
    case 'villasimius':
      return 'primo_molo';
    case 'sant_elia_poetto':
      return 'checcheddu';
    case 'genneruxi':
      return 'sgribaz';
    case 'pirri_centro':
    case 'barracca_monreale':
      return 'pirri_cascata';
    default:
      return null;
  }
}

interface ZoneEasterEggBannerProps {
  event: ZoneEasterEggEvent;
  onClose: () => void;
}

export const ZoneEasterEggBanner: React.FC<ZoneEasterEggBannerProps> = ({ event, onClose }) => {
  const [showYoutubePlayer, setShowYoutubePlayer] = useState(
    () => (event.kind === 'sgribaz' || event.kind === 'checcheddu') && !isSoundMuted(),
  );
  const lastPlayedIdRef = useRef<string | null>(null);

  const sgribazTrack = SGRIBAZ_TRACKS[(event.trackIndex ?? 0) % SGRIBAZ_TRACKS.length];

  const triggerAudio = () => {
    if (isSoundMuted()) return;
    switch (event.kind) {
      case 'primo_molo':
        playPrimoMoloChime();
        break;
      case 'checcheddu':
        speakChecchedduCalloni();
        break;
      case 'sgribaz':
        playSgribazBeatDrop();
        break;
      case 'pirri_cascata':
        playWaterfallRoar();
        break;
    }
  };

  useEffect(() => {
    if (lastPlayedIdRef.current === event.id) return;
    lastPlayedIdRef.current = event.id;
    setShowYoutubePlayer((event.kind === 'sgribaz' || event.kind === 'checcheddu') && !isSoundMuted());
    triggerAudio();

    return () => {
      stopEasterEggAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id]);

  const handleClose = () => {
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

      {event.kind === 'primo_molo' && (
        <div className="egg-primo-molo">
          <div className="egg-pm-emblem">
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
                {/* Sunset horizon arc & harbor waves */}
                <path d="M 18 52 Q 118 45 218 52" fill="none" stroke="url(#pmSea)" strokeWidth="2.4" strokeLinecap="round" />
                <path d="M 42 59 Q 118 53 194 59" fill="none" stroke="url(#pmSea)" strokeWidth="1.6" strokeLinecap="round" opacity="0.72" />
                {/* Stylized golden anchor emblem (solid stroke so H/V lines always render) */}
                <g transform="translate(34, 26)" stroke="#F2C662" fill="none" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="0" cy="-10" r="3.4" />
                  <line x1="0" y1="-6.5" x2="0" y2="11" />
                  <line x1="-6.5" y1="-2" x2="6.5" y2="-2" />
                  <path d="M -9 5 C -7 12, 7 12, 9 5" />
                </g>
                {/* Brand lettering */}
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
                {/* Pier reflection ticks */}
                <g stroke="#F0C35B" strokeWidth="1.4" opacity="0.82">
                  <line x1="88" y1="67" x2="148" y2="67" />
                  <circle cx="81" cy="67" r="1.5" fill="#FFE69A" stroke="none" />
                  <circle cx="155" cy="67" r="1.5" fill="#FFE69A" stroke="none" />
                </g>
            </svg>
          </div>
          <div className="egg-caption-row">
            <span>🍹 Attacco a Villasimius — Aperitivo al Primo Molo!</span>
          </div>
        </div>
      )}

      {event.kind === 'checcheddu' && (
        <div className="egg-checcheddu">
          <div className="egg-header-row">
            <span className="egg-badge-pill egg-badge-red">📣 SANT&apos;ELIA · CHECCHEDDU</span>
            <button
              type="button"
              className="egg-mini-action"
              onClick={() => speakChecchedduCalloni()}
              title="Ripeti voce"
            >
              <Volume2 size={13} aria-hidden="true" /> Voce
            </button>
          </div>
          <div className="egg-speech-bubble">
            <strong>«OH CALLONI!»</strong>
          </div>
          <div className="egg-yt-controls">
            <button
              type="button"
              className="egg-yt-toggle"
              onClick={() => setShowYoutubePlayer((v) => !v)}
            >
              <Play size={12} aria-hidden="true" />
              {showYoutubePlayer ? 'Nascondi video YouTube' : 'Apri clip YouTube'}
            </button>
            <a
              href={`https://www.youtube.com/watch?v=${CHECCHEDDU_YOUTUBE.videoId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="egg-yt-link"
            >
              YouTube <ExternalLink size={11} aria-hidden="true" />
            </a>
          </div>
          {showYoutubePlayer && (
            <div className="egg-yt-frame-wrap">
              <iframe
                title={CHECCHEDDU_YOUTUBE.title}
                src={`https://www.youtube-nocookie.com/embed/${CHECCHEDDU_YOUTUBE.videoId}?autoplay=1&playsinline=1&rel=0&start=${CHECCHEDDU_YOUTUBE.start}`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            </div>
          )}
        </div>
      )}

      {event.kind === 'sgribaz' && (
        <div className="egg-sgribaz">
          <div className="egg-header-row">
            <span className="egg-badge-pill egg-badge-purple">
              <Music size={12} aria-hidden="true" /> GENNERUXI · SGRIBAZ
            </span>
            <div className="egg-eq" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
          </div>
          <div className="egg-track-line">
            <strong>Sgribaz — {sgribazTrack.title}</strong>
          </div>
          <div className="egg-yt-controls">
            <button
              type="button"
              className="egg-yt-toggle"
              onClick={() => setShowYoutubePlayer((v) => !v)}
            >
              <Play size={12} aria-hidden="true" />
              {showYoutubePlayer ? 'Nascondi player' : 'Ascolta su YouTube'}
            </button>
            <button
              type="button"
              className="egg-mini-action"
              onClick={() => playSgribazBeatDrop()}
              title="Ripeti beat"
            >
              <Volume2 size={13} aria-hidden="true" /> Beat
            </button>
            <a
              href={`https://www.youtube.com/watch?v=${sgribazTrack.videoId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="egg-yt-link"
            >
              YouTube <ExternalLink size={11} aria-hidden="true" />
            </a>
          </div>
          {showYoutubePlayer && (
            <div className="egg-yt-frame-wrap">
              <iframe
                title={`Sgribaz - ${sgribazTrack.title}`}
                src={`https://www.youtube-nocookie.com/embed/${sgribazTrack.videoId}?autoplay=1&playsinline=1&rel=0&start=${sgribazTrack.start}`}
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                loading="lazy"
              />
            </div>
          )}
        </div>
      )}

      {event.kind === 'pirri_cascata' && (
        <div className="egg-pirri">
          <div className="egg-pirri-visual" aria-hidden="true">
            <svg viewBox="0 0 64 56" className="egg-waterfall-svg">
              <rect x="0" y="0" width="64" height="56" rx="10" fill="#0B4F6C" />
              <path d="M 14 4 L 14 44" stroke="#7AE4F2" strokeWidth="5" strokeLinecap="round" className="wf-stream wf-s1" />
              <path d="M 26 2 L 26 45" stroke="#B7F4FC" strokeWidth="6" strokeLinecap="round" className="wf-stream wf-s2" />
              <path d="M 38 4 L 38 45" stroke="#7AE4F2" strokeWidth="5" strokeLinecap="round" className="wf-stream wf-s3" />
              <path d="M 49 6 L 49 44" stroke="#D7FBFF" strokeWidth="4" strokeLinecap="round" className="wf-stream wf-s4" />
              <ellipse cx="32" cy="47" rx="24" ry="5" fill="#CCF7FC" opacity="0.85" />
              <ellipse cx="32" cy="49" rx="18" ry="3.2" fill="#FFFFFF" opacity="0.7" />
            </svg>
          </div>
          <div className="egg-pirri-copy">
            <span className="egg-badge-pill egg-badge-aqua">🌊 ALLERTA PIRRI</span>
            <strong>Cascata in corso!</strong>
            <span className="egg-pirri-sub">Appena attacchi Pirri scende il diluvio universale</span>
          </div>
          <button
            type="button"
            className="egg-mini-action egg-mini-aqua"
            onClick={() => playWaterfallRoar()}
            title="Ripeti suono cascata"
          >
            <Volume2 size={14} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
};
