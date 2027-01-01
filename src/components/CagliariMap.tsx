import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Layers, Maximize2, Minus, Plus } from 'lucide-react';
import {
  SEA_LINKS,
  TERRITORIES,
  TERRITORY_BY_ID,
  TERRITORY_PATH_BY_ID,
  ZONE_BY_ID,
} from '../data/cagliariMap';
import { COLOR_BY_ID, type ClientGameView, type ReinforceEvent } from '../game/types';

interface CagliariMapProps {
  game: ClientGameView;
  isMyTurn: boolean;
  selectedId: string | null;
  targetId: string | null;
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

const CONTINENT_PILLS: { x: number; y: number; text: string; width: number }[] = [
  { x: 56, y: 830, text: 'CAPOTERRA (+2)', width: 134 },
  { x: 338, y: 28, text: 'SESTU (+2)', width: 96 },
  { x: 718, y: 40, text: 'QUARTUCCIU (+2)', width: 140 },
  { x: 1072, y: 118, text: 'QUARTU (+4)', width: 112 },
  { x: 1324, y: 326, text: 'VILLASIMIUS (+3)', width: 138 },
];

export const CagliariMap: React.FC<CagliariMapProps> = ({
  game,
  isMyTurn,
  selectedId,
  targetId,
  targetIds,
  selectableIds,
  onSelectTerritory,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [transform, setTransform] = useState<Transform>({ x: 0, y: 0, scale: 1 });
  const [showZoneOverlay, setShowZoneOverlay] = useState(false);
  const [activeReinforceFx, setActiveReinforceFx] = useState<ReinforceEvent | null>(null);

  // Trigger unmistakable reinforcement ripple + floating "+N" badge whenever troops are placed
  useEffect(() => {
    const ev = game.lastReinforce;
    if (!ev) return;
    setActiveReinforceFx(ev);
    const t = window.setTimeout(() => {
      setActiveReinforceFx((cur) => (cur?.id === ev.id ? null : cur));
    }, 2250);
    return () => window.clearTimeout(t);
  }, [game.lastReinforce?.id]);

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
    const rect = containerRef.current?.getBoundingClientRect();
    const w = rect?.width ?? 400;
    const h = rect?.height ?? 400;
    const maxOffsetX = Math.max(48, (w * (scale - 0.85)) / 1.45);
    const maxOffsetY = Math.max(48, (h * (scale - 0.85)) / 1.45);
    return {
      scale,
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, next.x)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, next.y)),
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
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
      const moveThreshold = e.pointerType === 'touch' ? 16 : 7;
      if (Math.hypot(dx, dy) > moveThreshold) {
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

  const { playerColorMap, playerNameMap } = useMemo(() => {
    const colorMap = new Map<string, (typeof COLOR_BY_ID)[keyof typeof COLOR_BY_ID]>();
    const nameMap = new Map<string, string>();
    for (const p of game.players) {
      colorMap.set(p.id, COLOR_BY_ID[p.color]);
      nameMap.set(p.id, p.name);
    }
    return { playerColorMap: colorMap, playerNameMap: nameMap };
  }, [game.players]);

  const hasFocusTargets =
    isMyTurn &&
    (game.phase === 'ATTACK' || game.phase === 'FORTIFY') &&
    Boolean(selectedId) &&
    targetIds.size > 0;

  // Planned attack/fortify arrow lines from selected territory to targets
  const plannedArrows = useMemo(() => {
    if (!hasFocusTargets || !selectedId) return [];
    const from = TERRITORY_BY_ID[selectedId];
    if (!from) return [];
    const ids = targetId && targetIds.has(targetId) ? [targetId] : Array.from(targetIds);
    return ids
      .map((tid) => {
        const to = TERRITORY_BY_ID[tid];
        if (!to) return null;
        return {
          id: `${selectedId}-${tid}`,
          x1: from.cx,
          y1: from.cy - 4,
          x2: to.cx,
          y2: to.cy - 4,
          isActiveTarget: tid === targetId,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));
  }, [hasFocusTargets, selectedId, targetId, targetIds]);

  const lastCombatArrow = useMemo(() => {
    if (hasFocusTargets) return null;
    const c = game.lastCombat;
    if (!c) return null;
    const from = TERRITORY_BY_ID[c.fromId];
    const to = TERRITORY_BY_ID[c.toId];
    if (!from || !to) return null;
    return { x1: from.cx, y1: from.cy, x2: to.cx, y2: to.cy, conquered: c.conquered };
  }, [game.lastCombat, hasFocusTargets]);

  const reinforceTargetTerr = activeReinforceFx
    ? TERRITORY_BY_ID[activeReinforceFx.territoryId]
    : null;
  const reinforceColor = activeReinforceFx
    ? COLOR_BY_ID[activeReinforceFx.playerColor]
    : null;

  const handleTerritoryTap = (id: string) => {
    if (gestureRef.current.moved) return;
    onSelectTerritory(id);
  };

  return (
    <div
      ref={containerRef}
      className="map-stage"
      role="region"
      aria-label="Mappa interattiva dei 42 territori da Capoterra a Villasimius"
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
    >
      <svg
        className="cagliari-svg"
        viewBox="-64 8 1514 844"
        preserveAspectRatio="xMidYMid meet"
        style={{
          transform: `translate3d(${transform.x}px, ${transform.y}px, 0) scale(${transform.scale})`,
        }}
      >
        <title>Mappa Risiko Cagliari — 42 territori e 7 continenti da Capoterra a Villasimius</title>
        <defs>
          <radialGradient id="sea-grad" cx="46%" cy="72%" r="74%">
            <stop offset="0%" stopColor="#1D5682" />
            <stop offset="58%" stopColor="#163E60" />
            <stop offset="100%" stopColor="#0F2A44" />
          </radialGradient>
          <linearGradient id="lagoon-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#26647D" />
            <stop offset="100%" stopColor="#1A4863" />
          </linearGradient>
          <linearGradient id="molentargius-water-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3AD2DC" />
            <stop offset="55%" stopColor="#1F9EB3" />
            <stop offset="100%" stopColor="#14738B" />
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
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#FFFFFF" />
          </marker>
          <marker
            id="attack-arrow-red"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#FF3B4E" />
          </marker>
        </defs>

        {/* LAYER 1: SEA, LAGOON & COMPASS ROSE */}
        <rect x="-320" y="-250" width="2120" height="1400" fill="url(#sea-grad)" />

        <g opacity="0.15" fill="none" stroke="#9BD0F5" strokeWidth="1.2" aria-hidden="true">
          <path d="M 140 792 Q 360 704 540 722 T 940 755 T 1410 740" />
          <path d="M 120 826 Q 370 742 570 765 T 980 795 T 1430 780" />
        </g>

        <path
          d="M -38 308 Q 92 312 152 406 Q 178 486 196 544 Q 116 566 12 528 Q -52 458 -38 308 Z"
          fill="url(#lagoon-grad)"
          opacity="0.58"
          aria-hidden="true"
        />

        <g aria-hidden="true">
          <text x="418" y="756" className="sea-label" textAnchor="middle">
            GOLFO DEGLI ANGELI
          </text>
          <text x="1034" y="720" className="sea-label sea-label-small" textAnchor="middle">
            MAR MEDITERRANEO
          </text>
        </g>

        <g transform="translate(262, 766)" opacity="0.44" aria-hidden="true">
          <circle r="24" fill="none" stroke="#D9C8A9" strokeWidth="1" />
          <path d="M 0 -29 L 4.5 -5 L 0 0 L -4.5 -5 Z" fill="#F5E9D3" />
          <path d="M 0 29 L 4.5 5 L 0 0 L -4.5 5 Z" fill="#9BB6CE" />
          <path d="M -25 0 L -5 -3.5 L 0 0 L -5 3.5 Z" fill="#9BB6CE" />
          <path d="M 25 0 L 5 -3.5 L 0 0 L 5 3.5 Z" fill="#9BB6CE" />
          <text y="-33" textAnchor="middle" fill="#F5E9D3" fontSize="10.5" fontWeight="700">
            N
          </text>
        </g>

        {/* LAYER 1B: SOFT MEDITERRANEAN SHALLOW-WATER COASTLINE HALO */}
        <g pointerEvents="none" aria-hidden="true" opacity="0.24">
          {TERRITORIES.map((t) => (
            <path
              key={`coast-${t.id}`}
              d={TERRITORY_PATH_BY_ID[t.id]}
              fill="none"
              stroke="#6BD4F2"
              strokeWidth="12"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* LAYER 1C: STAGNO DI MOLENTARGIUS TURQUOISE LAGOON WATER FILL (FRAMED BY ORGANIC SHORES) */}
        <path
          d="M 808 416 L 844 494 L 844 568 L 772 558 L 774 490 Z"
          fill="url(#molentargius-water-grad)"
          pointerEvents="none"
          aria-hidden="true"
        />

        {/* LAYER 2: ORGANIC TERRITORY SHAPES */}
        <g filter="url(#land-shadow)">
          {TERRITORIES.map((t) => {
            const state = game.territories[t.id];
            const ownerColor = state ? playerColorMap.get(state.ownerId) : undefined;
            const ownerName = state ? playerNameMap.get(state.ownerId) ?? 'Sconosciuto' : 'Nessuno';
            const zone = ZONE_BY_ID[t.zone];
            const isSelected = selectedId === t.id;
            const isTarget = targetIds.has(t.id);
            const isChosenTarget = targetId === t.id;
            const isSelectable = selectableIds.has(t.id);
            const isJustReinforced = activeReinforceFx?.territoryId === t.id;
            const organicPath = TERRITORY_PATH_BY_ID[t.id];

            let dimOpacity = 0.93;
            if (hasFocusTargets) {
              dimOpacity = isSelected || isTarget ? 1 : 0.36;
            } else if (isMyTurn && game.phase === 'REINFORCE') {
              dimOpacity = isSelectable ? 1 : 0.5;
            } else if (isMyTurn && (game.phase === 'ATTACK' || game.phase === 'FORTIFY')) {
              dimOpacity = isSelectable ? 0.98 : 0.65;
            }

            const fillColor = showZoneOverlay
              ? zone.tint
              : ownerColor
                ? ownerColor.fill
                : '#7F8C8D';

            const strokeColor = isJustReinforced
              ? '#FFE066'
              : isSelected
                ? '#FFFFFF'
                : isChosenTarget
                  ? '#FF3B4E'
                  : isTarget
                    ? '#FFFFFF'
                    : isMyTurn && isSelectable && !hasFocusTargets
                      ? '#FFF7D6'
                      : showZoneOverlay
                        ? zone.stroke
                        : '#F6F1E7';

            const strokeWidth = isJustReinforced
              ? 5.2
              : isSelected
                ? 4.6
                : isChosenTarget
                  ? 4.6
                  : isTarget
                    ? 3.4
                    : isMyTurn && isSelectable && !hasFocusTargets
                      ? 2.8
                      : 1.7;

            return (
              <g
                key={t.id}
                className={`territory-group ${isSelectable || isTarget ? 'is-interactive' : ''} ${
                  isSelected ? 'is-selected' : ''
                } ${isTarget ? 'is-target' : ''} ${isJustReinforced ? 'is-reinforced' : ''}`}
                onClick={() => handleTerritoryTap(t.id)}
                role="button"
                tabIndex={0}
                aria-label={`${t.name}, ${zone.name}, controllato da ${ownerName}, ${state?.armies ?? 0} armate`}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    onSelectTerritory(t.id);
                  } else if (e.key === ' ') {
                    e.preventDefault();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === ' ') {
                    onSelectTerritory(t.id);
                  }
                }}
              >
                <path
                  d={organicPath}
                  fill={fillColor}
                  fillOpacity={dimOpacity}
                  stroke={strokeColor}
                  strokeWidth={strokeWidth}
                  strokeDasharray={isTarget && !isChosenTarget ? '7 4' : undefined}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  className="territory-poly"
                />

                {!showZoneOverlay && (
                  <path
                    d={organicPath}
                    fill="none"
                    stroke={zone.tint}
                    strokeWidth="2.2"
                    strokeOpacity={hasFocusTargets && !isSelected && !isTarget ? 0.1 : 0.28}
                    strokeLinejoin="round"
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}
        </g>

        {/* LAYER 2B: STAGNO DI MOLENTARGIUS REALISTIC FLAMINGOS & MEDITERRANEAN SOARING SEAGULLS */}
        <g pointerEvents="none" aria-hidden="true">
          {/* Gentle turquoise ripples & salt-pan lines inside the open Molentargius lagoon */}
          <g stroke="#DCF9FD" strokeWidth="1.25" strokeLinecap="round" opacity="0.78" fill="none">
            <path d="M 796 456 Q 808 452 820 456" />
            <path d="M 791 495 Q 808 491 826 495" />
            <path d="M 788 536 Q 808 532 828 536" />
            <path d="M 796 547 Q 808 544 820 547" opacity="0.62" />
          </g>

          {/* Realistic Greater Flamingo #1 — standing gracefully on one bent leg in Molentargius */}
          <g transform="translate(809, 476) scale(1.18)">
            {/* Subtle water reflection ring */}
            <ellipse cx="-1" cy="14.5" rx="6.2" ry="1.6" fill="none" stroke="#E0FAFD" strokeWidth="0.9" opacity="0.75" />
            {/* Articulated slender wading legs (one standing, one tucked) */}
            <path
              d="M -1.4 3.5 L -1.8 8.8 L -1 14.3 M 0.8 3.6 L 2.2 8.2 L -1.2 9.4"
              fill="none"
              stroke="#FF9CB8"
              strokeWidth="1.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Sculpted body with pale pink belly & rose-coral folded wing */}
            <path
              d="M -7.5 1.8 C -5.5 -2.4, 2.2 -3.2, 5.4 -0.4 C 6.2 1.8, 3.6 4.4, -1.8 4.4 C -5.2 4.4, -7.2 3.3, -7.5 1.8 Z"
              fill="#FFB3C9"
              stroke="#FFF2F6"
              strokeWidth="0.55"
            />
            {/* Folded rose-coral wing coverts & dark primary feather tips */}
            <path
              d="M -5.8 1.5 C -3.6 -1.5, 1.8 -1.8, 4.3 0.1 C 2.2 2.4, -2.5 2.9, -5.8 1.5 Z"
              fill="#F25C8A"
            />
            <path d="M -7.4 1.9 L -4.2 1.2 L -4.8 3.1 Z" fill="#2A1D2B" opacity="0.88" />
            {/* Graceful S-curved neck & head */}
            <path
              d="M 4.1 -0.6 C 6.8 -2.8, 6.2 -7.4, 4.1 -9.4 C 3.2 -10.3, 4.2 -12.1, 6.1 -11.9"
              fill="none"
              stroke="#FF9EBC"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
            <ellipse cx="6.2" cy="-11.7" rx="2.1" ry="1.6" fill="#FFB3C9" />
            {/* Authentic curved flamingo bill: pale base + black hooked tip + eye */}
            <path d="M 7.8 -12.1 C 9.4 -11.9, 10.1 -10.8, 9.8 -9.4 L 8.2 -10.6 Z" fill="#FFE0EB" />
            <path d="M 9.2 -11.2 C 10.1 -10.6, 10.2 -9.6, 9.6 -8.8 L 8.7 -9.9 Z" fill="#18202C" />
            <circle cx="6.7" cy="-12" r="0.55" fill="#18202C" />
          </g>

          {/* Realistic Greater Flamingo #2 — facing left, foraging in lower lagoon */}
          <g transform="translate(804, 520) scale(-1.05, 1.05)">
            <ellipse cx="-1" cy="14" rx="5.8" ry="1.5" fill="none" stroke="#E0FAFD" strokeWidth="0.9" opacity="0.72" />
            <path
              d="M -1.4 3.5 L -1.6 8.8 L -0.9 13.8 M 0.9 3.6 L 0.2 8.7 L 1.2 13.6"
              fill="none"
              stroke="#FF9CB8"
              strokeWidth="1.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M -7.4 1.8 C -5.4 -2.3, 2.2 -3.1, 5.2 -0.3 C 6.0 1.8, 3.5 4.3, -1.8 4.3 C -5.1 4.3, -7.1 3.2, -7.4 1.8 Z"
              fill="#FFACC4"
              stroke="#FFF2F6"
              strokeWidth="0.55"
            />
            <path
              d="M -5.6 1.5 C -3.5 -1.4, 1.7 -1.7, 4.1 0.1 C 2.0 2.3, -2.4 2.8, -5.6 1.5 Z"
              fill="#EE5584"
            />
            <path d="M -7.3 1.9 L -4.1 1.2 L -4.7 3.0 Z" fill="#2A1D2B" opacity="0.88" />
            <path
              d="M 4.0 -0.5 C 7.0 -2.4, 7.6 -6.2, 5.6 -8.4 C 4.6 -9.4, 5.6 -10.8, 7.3 -10.4"
              fill="none"
              stroke="#FF9EBC"
              strokeWidth="2.0"
              strokeLinecap="round"
            />
            <ellipse cx="7.4" cy="-10.2" rx="2.0" ry="1.5" fill="#FFB3C9" />
            <path d="M 8.9 -10.5 C 10.4 -10.1, 10.9 -9.0, 10.5 -7.8 L 9.1 -9.0 Z" fill="#FFE0EB" />
            <path d="M 10.1 -9.6 C 10.9 -9.0, 10.9 -8.0, 10.3 -7.3 L 9.5 -8.3 Z" fill="#18202C" />
            <circle cx="7.8" cy="-10.5" r="0.52" fill="#18202C" />
          </g>

          {/* Realistic Soaring Mediterranean Seagulls (Gabbiani) gliding over Golfo degli Angeli & Mar Mediterraneo */}
          {[
            { x: 468, y: 696, scale: 1.05, rot: -10 },
            { x: 506, y: 712, scale: 0.78, rot: -4 },
            { x: 992, y: 682, scale: 0.96, rot: 8 },
            { x: 1030, y: 668, scale: 0.72, rot: 14 },
          ].map((gull, idx) => (
            <g
              key={`gull-${idx}`}
              transform={`translate(${gull.x}, ${gull.y}) rotate(${gull.rot}) scale(${gull.scale})`}
              opacity="0.92"
            >
              {/* Soft shadow on sea surface */}
              <path
                d="M -13 6 Q -6 2, 0 5 Q 6 2, 13 6 Q 6 5, 0 7 Q -6 5, -13 6 Z"
                fill="#07192B"
                opacity="0.28"
              />
              {/* Back wing (soft light gray) */}
              <path
                d="M 1 -0.5 C 5.5 -6.5, 11.5 -7.8, 17 -4.2 C 12.5 -3.6, 8.2 -2.2, 4 0.8 Z"
                fill="#DCE6F0"
                stroke="#8EA5BC"
                strokeWidth="0.45"
              />
              {/* Back wing black primary tip */}
              <path d="M 12.6 -5.7 C 14.5 -5.4, 16.0 -4.8, 17.2 -4.1 C 15.4 -3.9, 13.7 -4.1, 12.2 -4.4 Z" fill="#1E293B" />
              {/* Streamlined white seagull body & fanned tail */}
              <path
                d="M -7.5 1.8 L -3.5 0.6 C -1.2 -0.6, 3.2 -0.9, 6.2 0.2 C 4.5 1.8, 0.2 2.4, -3.6 2.1 L -7.8 2.8 Z"
                fill="#FFFFFF"
                stroke="#B8C8D8"
                strokeWidth="0.4"
              />
              {/* Golden seagull beak */}
              <path d="M 5.9 0.0 L 8.2 0.6 L 5.8 1.0 Z" fill="#F5B82E" />
              <circle cx="5.2" cy="0.3" r="0.45" fill="#1E293B" />
              {/* Foreground cambered wing (white underside + slate-gray mantle + crisp black tip) */}
              <path
                d="M -2.2 0.6 C -7.2 -5.8, -14.2 -7.4, -19.5 -3.4 C -14.2 -2.8, -8.5 -1.1, -3.2 1.6 Z"
                fill="#F8FBFF"
                stroke="#9BB0C4"
                strokeWidth="0.45"
              />
              <path
                d="M -2.8 0.3 C -7.5 -4.6, -13.2 -5.9, -17.4 -3.5 C -13.4 -3.6, -8.4 -2.2, -3.5 0.6 Z"
                fill="#B8C9DA"
              />
              <path d="M -14.6 -5.0 C -16.8 -4.7, -18.5 -4.0, -19.6 -3.3 C -17.6 -3.0, -15.6 -3.2, -13.8 -3.6 Z" fill="#1E293B" />
            </g>
          ))}
        </g>

        {/* LAYER 3: MARITIME ROUTES & BRIDGES (RENDERED ABOVE POLYGONS SO NEVER COVERED!) */}
        <g className="sea-links" pointerEvents="none">
          {SEA_LINKS.map((link) => {
            const isActive =
              (selectedId === link.from && targetIds.has(link.to)) ||
              (selectedId === link.to && targetIds.has(link.from));
            const isBridge = link.kind === 'bridge';
            const strokeMain = isActive ? '#FFE066' : isBridge ? '#FCD34D' : '#67E8F9';
            return (
              <g key={`${link.from}-${link.to}`}>
                {/* Dark high-contrast navy casing */}
                <path
                  d={link.path}
                  fill="none"
                  stroke="#061728"
                  strokeWidth={isActive ? 9.5 : 7}
                  strokeLinecap="round"
                  opacity={0.92}
                />
                {/* Animated dashed maritime/bridge lane */}
                <path
                  d={link.path}
                  fill="none"
                  stroke={strokeMain}
                  strokeWidth={isActive ? 4.8 : 3.4}
                  strokeDasharray={isBridge ? '11 5' : '9 7'}
                  strokeLinecap="round"
                  className={`sea-route-dash ${isActive ? 'is-active' : ''}`}
                />
                {/* Glowing harbor / bridgehead anchor pins on both connected coasts */}
                {[link.fromAnchor, link.toAnchor].map(([ax, ay], idx) => (
                  <g key={idx} transform={`translate(${ax}, ${ay})`}>
                    <circle
                      r={isActive ? 8.5 : 6.8}
                      fill="#061728"
                      stroke={strokeMain}
                      strokeWidth="2.4"
                    />
                    <circle r={isActive ? 3.2 : 2.6} fill="#FFFFFF" />
                  </g>
                ))}
              </g>
            );
          })}
        </g>

        {/* LAYER 4: PLANNED ATTACK/FORTIFY ARROWS & LAST BATTLE ARROW */}
        {plannedArrows.map((arrow) => (
          <line
            key={arrow.id}
            x1={arrow.x1}
            y1={arrow.y1}
            x2={arrow.x2}
            y2={arrow.y2}
            stroke={arrow.isActiveTarget ? '#FF3B4E' : '#FFFFFF'}
            strokeWidth={arrow.isActiveTarget ? 4.6 : 3}
            strokeDasharray={arrow.isActiveTarget ? undefined : '7 5'}
            markerEnd={arrow.isActiveTarget ? 'url(#attack-arrow-red)' : 'url(#attack-arrow)'}
            pointerEvents="none"
            opacity={arrow.isActiveTarget ? 1 : 0.88}
          />
        ))}

        {lastCombatArrow && (
          <line
            x1={lastCombatArrow.x1}
            y1={lastCombatArrow.y1}
            x2={lastCombatArrow.x2}
            y2={lastCombatArrow.y2}
            stroke={lastCombatArrow.conquered ? '#FFE066' : '#FFADAD'}
            strokeWidth="3.4"
            strokeDasharray="6 4"
            markerEnd="url(#attack-arrow)"
            pointerEvents="none"
            opacity="0.92"
          />
        )}

        {/* LAYER 5: ARMY TOKENS & ACTION MARKERS */}
        <g pointerEvents="none">
          {TERRITORIES.map((t) => {
            const state = game.territories[t.id];
            const ownerColor = state ? playerColorMap.get(state.ownerId) : undefined;
            const isSelected = selectedId === t.id;
            const isTarget = targetIds.has(t.id);
            const isChosenTarget = targetId === t.id;
            const isSelectable = selectableIds.has(t.id);
            const isJustReinforced = activeReinforceFx?.territoryId === t.id;
            const dimmed = hasFocusTargets && !isSelected && !isTarget;

            return (
              <g
                key={`token-${t.id}`}
                transform={`translate(${t.cx}, ${t.cy})`}
                opacity={dimmed ? 0.55 : 1}
              >
                <circle
                  r={isJustReinforced ? 20 : isSelected || isChosenTarget ? 18.5 : 16}
                  cy="-5"
                  fill={ownerColor?.dark ?? '#222'}
                  stroke={
                    isJustReinforced
                      ? '#FFE066'
                      : isChosenTarget
                        ? '#FF3B4E'
                        : isSelected || isTarget
                          ? '#FFFFFF'
                          : '#F8F4EC'
                  }
                  strokeWidth={isJustReinforced || isSelected || isChosenTarget ? 3.6 : 2.2}
                />
                <text
                  y="-4.5"
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="army-count-text"
                >
                  {state?.armies ?? 0}
                </text>

                {/* Action marker on attackable/fortifiable targets */}
                {isTarget && (
                  <g transform="translate(16, -19)">
                    <circle
                      r="11.5"
                      fill={game.phase === 'ATTACK' ? '#D62839' : '#1E8254'}
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                    <text
                      y="0.5"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="11.5"
                      fill="#FFFFFF"
                      fontWeight="800"
                    >
                      {game.phase === 'ATTACK' ? '⚔' : '+'}
                    </text>
                  </g>
                )}

                {/* "+" marker during reinforce on owned territories */}
                {!hasFocusTargets && isMyTurn && game.phase === 'REINFORCE' && isSelectable && (
                  <g transform="translate(15, -18)">
                    <circle r="9" fill="#1E8254" stroke="#FFFFFF" strokeWidth="1.8" />
                    <text
                      y="0.5"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="11.5"
                      fill="#FFFFFF"
                      fontWeight="800"
                    >
                      +
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </g>

        {/* LAYER 6: TERRITORY NAME LABELS (STRICTLY ABOVE ALL POLYGONS & TOKENS SO NEVER COVERED!) */}
        <g pointerEvents="none">
          {TERRITORIES.map((t) => {
            const isSelected = selectedId === t.id;
            const isTarget = targetIds.has(t.id);
            const dimmed = hasFocusTargets && !isSelected && !isTarget;
            return (
              <g
                key={`name-${t.id}`}
                transform={`translate(${t.cx}, ${t.cy + 23})`}
                opacity={dimmed ? 0.62 : 1}
              >
                <text textAnchor="middle" className="territory-name-halo">
                  {t.shortName}
                </text>
                <text textAnchor="middle" className="territory-name-text">
                  {t.shortName}
                </text>
              </g>
            );
          })}
        </g>

        {/* LAYER 7: HIGH-CONTRAST MARITIME ROUTE PILL LABELS (ALWAYS VISIBLE ABOVE MAP!) */}
        <g className="sea-link-pills" pointerEvents="none">
          {SEA_LINKS.map((link) => {
            if (!link.shortLabel || link.labelX === undefined || link.labelY === undefined) {
              return null;
            }
            const isActive =
              (selectedId === link.from && targetIds.has(link.to)) ||
              (selectedId === link.to && targetIds.has(link.from));
            const icon = link.kind === 'bridge' ? '🌉' : '⚓';
            const fullText = `${icon} ${link.shortLabel}`;
            const pillW = Math.max(76, fullText.length * 7.2 + 16);
            return (
              <g
                key={`pill-${link.from}-${link.to}`}
                transform={`translate(${link.labelX}, ${link.labelY})`}
              >
                <rect
                  x={-pillW / 2}
                  y={-12}
                  width={pillW}
                  height={22}
                  rx={11}
                  fill={isActive ? '#3A2800' : 'rgba(6, 23, 40, 0.94)'}
                  stroke={isActive ? '#FFE066' : link.kind === 'bridge' ? '#FCD34D' : '#67E8F9'}
                  strokeWidth={isActive ? 2.2 : 1.5}
                />
                <text
                  y={0}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={`sea-link-pill-text ${isActive ? 'is-active' : ''}`}
                >
                  {fullText}
                </text>
              </g>
            );
          })}
        </g>

        {/* LAYER 8: CONTINENT HEADER PILLS (ALWAYS VISIBLE ABOVE ALL POLYGONS!) */}
        <g className="continent-rim-labels" pointerEvents="none" aria-hidden="true">
          {CONTINENT_PILLS.map((c) => (
            <g key={c.text} transform={`translate(${c.x}, ${c.y})`}>
              <rect
                x={-c.width / 2}
                y={-11}
                width={c.width}
                height={22}
                rx={11}
                fill="rgba(8, 25, 44, 0.88)"
                stroke="rgba(255, 231, 173, 0.55)"
                strokeWidth="1.2"
              />
              <text
                y={0.5}
                textAnchor="middle"
                dominantBaseline="central"
                className="continent-tag"
              >
                {c.text}
              </text>
            </g>
          ))}
        </g>

        {/* LAYER 9: LIVE REINFORCEMENT PLACEMENT ANIMATION (RIPPLE RINGS + FLOATING +N BADGE) */}
        {activeReinforceFx && reinforceTargetTerr && reinforceColor && (
          <g
            key={`rfx-${activeReinforceFx.id}`}
            transform={`translate(${reinforceTargetTerr.cx}, ${reinforceTargetTerr.cy - 5})`}
            pointerEvents="none"
            className="reinforce-fx-group"
          >
            <circle
              r="20"
              fill="none"
              stroke="#FFE066"
              strokeWidth="5"
              className="reinforce-ripple-ring"
            />
            <circle
              r="20"
              fill="none"
              stroke={reinforceColor.fill}
              strokeWidth="4"
              className="reinforce-ripple-ring ring-delayed"
            />
            <g className="reinforce-float-badge">
              <rect
                x="-34"
                y="-44"
                width="68"
                height="26"
                rx="13"
                fill={reinforceColor.dark}
                stroke="#FFE066"
                strokeWidth="2.4"
              />
              <text
                y="-30.5"
                textAnchor="middle"
                dominantBaseline="central"
                className="reinforce-float-text"
              >
                +{activeReinforceFx.amount} 🛡️
              </text>
            </g>
          </g>
        )}
      </svg>

      {/* Floating Map Controls */}
      <div className="map-controls" aria-label="Controlli mappa">
        <button
          type="button"
          className={`map-ctrl-btn ${showZoneOverlay ? 'active' : ''}`}
          onClick={() => setShowZoneOverlay((v) => !v)}
          aria-label={
            showZoneOverlay
              ? 'Mostra colori giocatori'
              : 'Evidenzia i 7 continenti della Città Metropolitana'
          }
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
          Vista Zone attiva — tocca <Layers size={14} aria-hidden="true" /> per uscire
        </div>
      )}
    </div>
  );
};
