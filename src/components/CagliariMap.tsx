import React, { useCallback, useMemo, useRef, useState } from 'react';
import { Layers, Maximize2, Minus, Plus } from 'lucide-react';
import {
  SEA_LINKS,
  TERRITORIES,
  TERRITORY_BY_ID,
  ZONE_BY_ID,
  polygonToPoints,
} from '../data/cagliariMap';
import { COLOR_BY_ID, type ClientGameView } from '../game/types';

interface CagliariMapProps {
  game: ClientGameView;
  selectedId: string | null;
  targetIds: Set<string>;
  selectableIds: Set<string>;
  onSelectTerritory: (territoryId: string) => void;
}

interface Transform {
  x: number;
  y: number;
  scale: number;
}

const MIN_SCALE = 0.85;
const MAX_SCALE = 3.2;

export const CagliariMap: React.FC<CagliariMapProps> = ({
  game,
  selectedId,
  targetIds,
  selectableIds,
  onSelectTerritory,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [transform, setTransform] = useState<Transform>({ x: 0, y: 0, scale: 1 });
  const [showZoneOverlay, setShowZoneOverlay] = useState(false);

  // Pointer tracking for smooth 1-finger pan & 2-finger pinch zoom
  const pointers = useRef<Map<number, { x: number; y: number }>>(new Map());
  const gestureRef = useRef<{
    moved: boolean;
    startX: number;
    startY: number;
    startTx: number;
    startTy: number;
    pinchDist: number | null;
    pinchScale: number;
    pinchMidX: number;
    pinchMidY: number;
  }>({
    moved: false,
    startX: 0,
    startY: 0,
    startTx: 0,
    startTy: 0,
    pinchDist: null,
    pinchScale: 1,
    pinchMidX: 0,
    pinchMidY: 0,
  });

  const clampTransform = useCallback((next: Transform): Transform => {
    const scale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, next.scale));
    const maxOffset = 420 * scale;
    return {
      scale,
      x: Math.max(-maxOffset, Math.min(maxOffset, next.x)),
      y: Math.max(-maxOffset, Math.min(maxOffset, next.y)),
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Let zoom buttons work normally
    if ((e.target as HTMLElement).closest('button')) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 1) {
      gestureRef.current = {
        moved: false,
        startX: e.clientX,
        startY: e.clientY,
        startTx: transform.x,
        startTy: transform.y,
        pinchDist: null,
        pinchScale: transform.scale,
        pinchMidX: 0,
        pinchMidY: 0,
      };
    } else if (pointers.current.size === 2) {
      const pts = Array.from(pointers.current.values());
      const dx = pts[1].x - pts[0].x;
      const dy = pts[1].y - pts[0].y;
      gestureRef.current.pinchDist = Math.hypot(dx, dy);
      gestureRef.current.pinchScale = transform.scale;
      gestureRef.current.pinchMidX = (pts[0].x + pts[1].x) / 2;
      gestureRef.current.pinchMidY = (pts[0].y + pts[1].y) / 2;
      gestureRef.current.startTx = transform.x;
      gestureRef.current.startTy = transform.y;
      gestureRef.current.moved = true;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 1) {
      const dx = e.clientX - gestureRef.current.startX;
      const dy = e.clientY - gestureRef.current.startY;
      if (Math.hypot(dx, dy) > 7) {
        gestureRef.current.moved = true;
      }
      if (gestureRef.current.moved) {
        setTransform((prev) =>
          clampTransform({
            ...prev,
            x: gestureRef.current.startTx + dx,
            y: gestureRef.current.startTy + dy,
          }),
        );
      }
    } else if (pointers.current.size === 2 && gestureRef.current.pinchDist) {
      const pts = Array.from(pointers.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const factor = dist / gestureRef.current.pinchDist;
      const nextScale = gestureRef.current.pinchScale * factor;
      setTransform(() =>
        clampTransform({
          scale: nextScale,
          x: gestureRef.current.startTx + (midX - gestureRef.current.pinchMidX),
          y: gestureRef.current.startTy + (midY - gestureRef.current.pinchMidY),
        }),
      );
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) {
      gestureRef.current.pinchDist = null;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    setTransform((prev) => clampTransform({ ...prev, scale: prev.scale * factor }));
  };

  const playerColorMap = useMemo(() => {
    const map = new Map<string, (typeof COLOR_BY_ID)[keyof typeof COLOR_BY_ID]>();
    for (const p of game.players) {
      map.set(p.id, COLOR_BY_ID[p.color]);
    }
    return map;
  }, [game.players]);

  const lastCombatArrow = useMemo(() => {
    const c = game.lastCombat;
    if (!c) return null;
    const from = TERRITORY_BY_ID[c.fromId];
    const to = TERRITORY_BY_ID[c.toId];
    if (!from || !to) return null;
    return { x1: from.cx, y1: from.cy, x2: to.cx, y2: to.cy, conquered: c.conquered };
  }, [game.lastCombat]);

  const handleTerritoryTap = (id: string) => {
    if (gestureRef.current.moved) return;
    onSelectTerritory(id);
  };

  return (
    <div
      ref={containerRef}
      className="map-stage"
      role="region"
      aria-label="Mappa interattiva dei 32 quartieri di Cagliari"
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
    >
      <svg
        className="cagliari-svg"
        viewBox="46 26 932 786"
        preserveAspectRatio="xMidYMid meet"
        style={{
          transform: `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scale})`,
        }}
      >
        <defs>
          <radialGradient id="sea-grad" cx="48%" cy="68%" r="72%">
            <stop offset="0%" stopColor="#1D5682" />
            <stop offset="58%" stopColor="#163E60" />
            <stop offset="100%" stopColor="#0F2A44" />
          </radialGradient>
          <linearGradient id="lagoon-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#26647D" />
            <stop offset="100%" stopColor="#1A4863" />
          </linearGradient>
          <filter id="land-shadow" x="-8%" y="-8%" width="116%" height="116%">
            <feDropShadow dx="0" dy="6" stdDeviation="8" floodColor="#071726" floodOpacity="0.48" />
          </filter>
          <marker
            id="attack-arrow"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="5.5"
            markerHeight="5.5"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#FFE082" />
          </marker>
        </defs>

        {/* Sea backdrop: Golfo degli Angeli */}
        <rect x="-200" y="-200" width="1400" height="1220" fill="url(#sea-grad)" />

        {/* Subtle cartographic coastline bathymetry rings */}
        <g opacity="0.16" fill="none" stroke="#9BD0F5" strokeWidth="1.2">
          <path d="M 40 675 Q 240 690 420 650 T 620 795 T 965 675" />
          <path d="M 20 715 Q 260 735 460 690 T 680 830 T 990 710" />
          <ellipse cx="130" cy="455" rx="95" ry="125" strokeDasharray="4 6" />
        </g>

        {/* Stagno di Santa Gilla decorative lagoon tint */}
        <path
          d="M 45 240 Q 150 280 185 390 Q 210 475 268 535 Q 200 570 95 545 Q 35 470 45 240 Z"
          fill="url(#lagoon-grad)"
          opacity="0.55"
        />

        {/* Cartographic Sea Labels */}
        <text x="278" y="706" className="sea-label" textAnchor="middle">
          GOLFO DEGLI ANGELI
        </text>
        <text x="98" y="458" className="sea-label sea-label-small" textAnchor="middle">
          STAGNO DI
        </text>
        <text x="98" y="476" className="sea-label sea-label-small" textAnchor="middle">
          SANTA GILLA
        </text>
        <text x="920" y="718" className="sea-label sea-label-small" textAnchor="middle">
          MAR TIRRENO
        </text>

        {/* Minimal Compass Rose (bottom-left) */}
        <g transform="translate(86, 738)" opacity="0.48">
          <circle r="28" fill="none" stroke="#D9C8A9" strokeWidth="1" />
          <path d="M 0 -34 L 5 -6 L 0 0 L -5 -6 Z" fill="#F5E9D3" />
          <path d="M 0 34 L 5 6 L 0 0 L -5 6 Z" fill="#9BB6CE" />
          <path d="M -30 0 L -6 -4 L 0 0 L -6 4 Z" fill="#9BB6CE" />
          <path d="M 30 0 L 6 -4 L 0 0 L 6 4 Z" fill="#9BB6CE" />
          <text y="-38" textAnchor="middle" fill="#F5E9D3" fontSize="11" fontWeight="700">
            N
          </text>
        </g>

        {/* Sea & Bridge connections */}
        <g className="sea-links">
          {SEA_LINKS.map((link) => {
            const isActive =
              (selectedId === link.from && targetIds.has(link.to)) ||
              (selectedId === link.to && targetIds.has(link.from));
            return (
              <path
                key={`${link.from}-${link.to}`}
                d={link.path}
                fill="none"
                stroke={isActive ? '#FFE082' : '#C8DFEE'}
                strokeWidth={isActive ? 4 : 2.2}
                strokeDasharray="6 5"
                opacity={isActive ? 1 : 0.72}
              />
            );
          })}
        </g>

        {/* Territories */}
        <g filter="url(#land-shadow)">
          {TERRITORIES.map((t) => {
            const state = game.territories[t.id];
            const ownerColor = state ? playerColorMap.get(state.ownerId) : undefined;
            const zone = ZONE_BY_ID[t.zone];
            const isSelected = selectedId === t.id;
            const isTarget = targetIds.has(t.id);
            const isSelectable = selectableIds.has(t.id);

            const fillColor = showZoneOverlay
              ? zone.tint
              : ownerColor
                ? ownerColor.fill
                : '#7F8C8D';

            const strokeColor = isSelected
              ? '#FFF5CC'
              : isTarget
                ? '#FFE066'
                : showZoneOverlay
                  ? zone.stroke
                  : '#F6F1E7';

            return (
              <g
                key={t.id}
                className={`territory-group ${isSelectable || isTarget ? 'is-interactive' : ''} ${isSelected ? 'is-selected' : ''} ${isTarget ? 'is-target' : ''}`}
                onClick={() => handleTerritoryTap(t.id)}
                role="button"
                tabIndex={0}
                aria-label={`${t.name}, zona ${zone.name}, ${state?.armies ?? 0} armate`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectTerritory(t.id);
                  }
                }}
              >
                <polygon
                  points={polygonToPoints(t.polygon)}
                  fill={fillColor}
                  fillOpacity={isSelected ? 1 : isTarget ? 0.96 : 0.88}
                  stroke={strokeColor}
                  strokeWidth={isSelected ? 4 : isTarget ? 3.2 : 1.75}
                  strokeLinejoin="round"
                  className="territory-poly"
                />

                {/* Subtle zone color border inner accent when in normal owner view */}
                {!showZoneOverlay && (
                  <polygon
                    points={polygonToPoints(t.polygon)}
                    fill="none"
                    stroke={zone.tint}
                    strokeWidth="2.4"
                    strokeOpacity="0.32"
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}
        </g>

        {/* Last battle trajectory arrow */}
        {lastCombatArrow && (
          <line
            x1={lastCombatArrow.x1}
            y1={lastCombatArrow.y1}
            x2={lastCombatArrow.x2}
            y2={lastCombatArrow.y2}
            stroke={lastCombatArrow.conquered ? '#FFE066' : '#FFADAD'}
            strokeWidth="3.2"
            strokeDasharray="6 4"
            markerEnd="url(#attack-arrow)"
            pointerEvents="none"
            opacity="0.92"
          />
        )}

        {/* Territory Labels & Army Token Badges (drawn on top so never obscured) */}
        <g pointerEvents="none">
          {TERRITORIES.map((t) => {
            const state = game.territories[t.id];
            const ownerColor = state ? playerColorMap.get(state.ownerId) : undefined;
            const isSelected = selectedId === t.id;
            const isTarget = targetIds.has(t.id);

            return (
              <g key={`label-${t.id}`} transform={`translate(${t.cx}, ${t.cy})`}>
                {/* Army circular token */}
                <circle
                  r={isSelected ? 16 : 14}
                  cy="-5"
                  fill={ownerColor?.dark ?? '#222'}
                  stroke={isSelected ? '#FFE066' : isTarget ? '#FFF3B0' : '#F8F4EC'}
                  strokeWidth={isSelected ? 3 : 2}
                />
                <text
                  y="-4"
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="army-count-text"
                >
                  {state?.armies ?? 0}
                </text>

                {/* Neighborhood name pill */}
                <text y="19" textAnchor="middle" className="territory-name-halo">
                  {t.shortName}
                </text>
                <text y="19" textAnchor="middle" className="territory-name-text">
                  {t.shortName}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Floating Map Controls (touch-friendly >= 44px) */}
      <div className="map-controls" aria-label="Controlli mappa">
        <button
          type="button"
          className={`map-ctrl-btn ${showZoneOverlay ? 'active' : ''}`}
          onClick={() => setShowZoneOverlay((v) => !v)}
          aria-label={showZoneOverlay ? 'Mostra colori giocatori' : 'Evidenzia le 6 zone di Cagliari'}
          title="Vista Zone"
        >
          <Layers size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={() => setTransform((t) => clampTransform({ ...t, scale: t.scale * 1.28 }))}
          aria-label="Ingrandisci mappa"
        >
          <Plus size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={() => setTransform((t) => clampTransform({ ...t, scale: t.scale * 0.78 }))}
          aria-label="Riduci zoom mappa"
        >
          <Minus size={18} aria-hidden="true" />
        </button>
        <button
          type="button"
          className="map-ctrl-btn"
          onClick={() => setTransform({ x: 0, y: 0, scale: 1 })}
          aria-label="Reimposta vista mappa"
        >
          <Maximize2 size={16} aria-hidden="true" />
        </button>
      </div>

      {showZoneOverlay && (
        <div className="zone-overlay-pill" aria-live="polite">
          Vista Zone attiva — tocca <Layers size={14} aria-hidden="true" /> per tornare ai giocatori
        </div>
      )}
    </div>
  );
};
