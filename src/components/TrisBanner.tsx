import React from 'react';
import { Sparkles, X } from 'lucide-react';
import { TERRITORY_BY_ID, ZONE_BY_ID } from '../data/cagliariMap';
import { COLOR_BY_ID, type TrisEvent } from '../game/types';
import { CagliariShieldIcon, CardSymbolIcon } from './CagliariIcons';
import { SYMBOL_META } from './Modals';

interface TrisBannerProps {
  tris: TrisEvent;
  onClose: () => void;
}

export const TrisBanner: React.FC<TrisBannerProps> = ({ tris, onClose }) => {
  const playerColor = COLOR_BY_ID[tris.playerColor] ?? COLOR_BY_ID.rosso;

  return (
    <div
      key={`tris-${tris.id}`}
      className="tris-banner"
      style={
        {
          '--tris-accent': playerColor.fill,
          '--tris-dark': playerColor.dark,
        } as React.CSSProperties
      }
      role="status"
      aria-live="assertive"
    >
      <div className="tris-banner-shimmer" aria-hidden="true" />

      <div className="tris-banner-header">
        <div className="tris-banner-title-wrap">
          <span className="tris-player-badge" style={{ background: playerColor.fill }}>
            <Sparkles size={13} aria-hidden="true" />
            TRIS!
          </span>
          <div className="tris-headline-col">
            <strong className="tris-headline">{tris.playerName} gioca un Tris!</strong>
            <span className="tris-combo-sub">{tris.comboLabel}</span>
          </div>
        </div>
        <button
          type="button"
          className="tris-close-btn"
          onClick={onClose}
          aria-label="Chiudi animazione Tris"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </div>

      {/* 3 Animated Fanned Cards */}
      <div className="tris-cards-fan" aria-label="Carte giocate nel Tris">
        {tris.cards.map((card, idx) => {
          const meta = SYMBOL_META[card.symbol];
          const terr = card.territoryId ? TERRITORY_BY_ID[card.territoryId] : null;
          const zone = terr ? ZONE_BY_ID[terr.zone] : null;
          return (
            <div
              key={`${tris.id}-${card.id}-${idx}`}
              className={`tris-fan-card tris-fan-card-${idx}`}
              style={{ '--card-delay': `${idx * 100}ms` } as React.CSSProperties}
            >
              <div
                className="tris-fan-stripe"
                style={{ background: zone ? zone.tint : meta.accent }}
              >
                {zone ? zone.shortName : 'Speciale'}
              </div>
              <div className="tris-fan-emblem">
                <CardSymbolIcon symbol={card.symbol} size={32} />
              </div>
              <span className="tris-fan-symbol">{meta.label}</span>
              <span className="tris-fan-name">{card.label}</span>
            </div>
          );
        })}
      </div>

      {/* Celebratory Army Bonus Pill with Cagliari Calcio Shield */}
      <div className="tris-bonus-row">
        <span className="tris-bonus-pill">
          <CagliariShieldIcon size={20} />
          <strong>+{tris.totalBonus} ARMATE!</strong>
        </span>
        {tris.territoryBonus > 0 && (
          <span className="tris-extra-tag">
            (include +{tris.territoryBonus} bonus territori)
          </span>
        )}
      </div>
    </div>
  );
};
