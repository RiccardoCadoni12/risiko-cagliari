import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Layers, Maximize2, Minus, Plus } from 'lucide-react';
import {
  SEA_LINKS,
  TERRITORIES,
  TERRITORY_BY_ID,
  TERRITORY_PATH_BY_ID,
  ZONES,
  ZONE_BY_ID,
  ZONE_TERRITORIES,
  type ZoneId,
} from '../data/cagliariMap';
import { COLOR_BY_ID, type ClientGameView, type CombatEvent, type ReinforceEvent } from '../game/types';

interface CagliariMapProps {
  game: ClientGameView;
  isMyTurn: boolean;
  isCombatRolling?: boolean;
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
const MAX_SCALE = 4.2;

const CONTINENT_PILLS: { zoneId: ZoneId; x: number; y: number; text: string; width: number }[] = [
  { zoneId: 'capoterra', x: 56, y: 830, text: 'CAPOTERRA (+2)', width: 138 },
  { zoneId: 'sestu', x: 338, y: 28, text: 'SESTU (+2)', width: 100 },
  { zoneId: 'quartucciu', x: 718, y: 40, text: 'QUARTUCCIU (+2)', width: 144 },
  { zoneId: 'quartu', x: 1072, y: 118, text: 'QUARTU (+4)', width: 116 },
  { zoneId: 'villasimius', x: 1324, y: 326, text: 'VILLASIMIUS (+3)', width: 142 },
];

function buildCurvedAttackPath(x1: number, y1: number, x2: number, y2: number): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  const lift = Math.min(44, Math.max(16, dist * 0.22));
  const mx = (x1 + x2) / 2 - (dy / dist) * lift;
  const my = (y1 + y2) / 2 + (dx / dist) * lift;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

export const CagliariMap: React.FC<CagliariMapProps> = ({
  game,
  isMyTurn,
  isCombatRolling = false,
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
  const [activeCombatFx, setActiveCombatFx] = useState<CombatEvent | null>(null);
  const seenSettledCombatId = useRef<number | null>(game.lastCombat?.id ?? null);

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

  // Trigger outcome impact shockwave & conquest starburst ONLY AFTER dice finish rolling (zero spoilers!)
  useEffect(() => {
    const ev = game.lastCombat;
    if (!ev || isCombatRolling || ev.id === seenSettledCombatId.current) return;
    seenSettledCombatId.current = ev.id;
    setActiveCombatFx(ev);
    const t = window.setTimeout(() => {
      setActiveCombatFx((cur) => (cur?.id === ev.id ? null : cur));
    }, 2200);
    return () => window.clearTimeout(t);
  }, [game.lastCombat?.id, isCombatRolling]);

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
    const maxOffsetX = Math.max(48, (w * (scale - 0.85)) / 1.35);
    const maxOffsetY = Math.max(48, (h * (scale - 0.85)) / 1.35);
    return {
      scale,
      x: Math.max(-maxOffsetX, Math.min(maxOffsetX, next.x)),
      y: Math.max(-maxOffsetY, Math.min(maxOffsetY, next.y)),
    };
  }, []);

  // Non-passive native wheel & iOS Safari gesture listeners: guarantees zooming ALWAYS moves
  // ONLY the map inside .map-stage and NEVER zooms the page or HUD!
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const rect = el.getBoundingClientRect();
      const cx = e.clientX - (rect.left + rect.width / 2);
      const cy = e.clientY - (rect.top + rect.height / 2);
      const step = e.ctrlKey ? Math.exp(-e.deltaY * 0.01) : e.deltaY < 0 ? 1.12 : 0.89;
      setTransform((prev) => {
        const nextScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, prev.scale * step));
        const ratio = nextScale / prev.scale;
        return clampTransform({
          scale: nextScale,
          x: cx - (cx - prev.x) * ratio,
          y: cy - (cy - prev.y) * ratio,
        });
      });
    };

    const preventSafariGesture = (e: Event) => {
      e.preventDefault();
    };

    el.addEventListener('wheel', onNativeWheel, { passive: false });
    el.addEventListener('gesturestart', preventSafariGesture, { passive: false });
    el.addEventListener('gesturechange', preventSafariGesture, { passive: false });
    el.addEventListener('gestureend', preventSafariGesture, { passive: false });
    return () => {
      el.removeEventListener('wheel', onNativeWheel);
      el.removeEventListener('gesturestart', preventSafariGesture);
      el.removeEventListener('gesturechange', preventSafariGesture);
      el.removeEventListener('gestureend', preventSafariGesture);
    };
  }, [clampTransform]);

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
      const nextScale = Math.max(
        MIN_SCALE,
        Math.min(MAX_SCALE, gestureRef.current.pinchScale * factor),
      );
      const rect = containerRef.current?.getBoundingClientRect();
      const originX = rect ? gestureRef.current.pinchMidX - (rect.left + rect.width / 2) : 0;
      const originY = rect ? gestureRef.current.pinchMidY - (rect.top + rect.height / 2) : 0;
      const ratio = nextScale / gestureRef.current.pinchScale;
      const panDx = midX - gestureRef.current.pinchMidX;
      const panDy = midY - gestureRef.current.pinchMidY;
      setTransform(() =>
        clampTransform({
          scale: nextScale,
          x: originX - (originX - gestureRef.current.startTx) * ratio + panDx,
          y: originY - (originY - gestureRef.current.startTy) * ratio + panDy,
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

  const controlledZoneOwners = useMemo(() => {
    const map = new Map<ZoneId, string>();
    for (const z of ZONES) {
      const tids = ZONE_TERRITORIES[z.id];
      const first = tids[0] ? game.territories[tids[0]]?.ownerId : null;
      if (first && tids.every((tid) => game.territories[tid]?.ownerId === first)) {
        map.set(z.id, first);
      }
    }
    return map;
  }, [game.territories]);

  const lastCombatArrow = useMemo(() => {
    if (hasFocusTargets) return null;
    const c = game.lastCombat;
    if (!c) return null;
    const from = TERRITORY_BY_ID[c.fromId];
    const to = TERRITORY_BY_ID[c.toId];
    if (!from || !to) return null;
    const isRolling = isCombatRolling;
    return {
      id: c.id,
      x1: from.cx,
      y1: from.cy - 5,
      x2: to.cx,
      y2: to.cy - 5,
      path: buildCurvedAttackPath(from.cx, from.cy - 5, to.cx, to.cy - 5),
      isRolling,
      conquered: isRolling ? false : c.conquered,
      isFreshImpact: !isRolling && activeCombatFx?.id === c.id,
    };
  }, [game.lastCombat, hasFocusTargets, isCombatRolling, activeCombatFx?.id]);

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
          <linearGradient id="lighthouse-beam-grad" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#FFE88A" stopOpacity="0.62" />
            <stop offset="55%" stopColor="#FFE88A" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFE88A" stopOpacity="0" />
          </linearGradient>
          {/* Organic Mediterranean limestone & soil micro-texture for real-earth tactile relief */}
          <pattern id="terrain-earth-grain" width="48" height="48" patternUnits="userSpaceOnUse">
            <path
              d="M 2 10 Q 12 6 22 11 T 44 9 M 0 28 Q 14 24 28 30 T 48 26 M 6 42 Q 18 39 30 43 T 46 41"
              fill="none"
              stroke="#FFF8E2"
              strokeWidth="0.7"
              opacity="0.11"
            />
            <path
              d="M 0 18 Q 16 21 32 16 T 48 19 M 4 35 Q 20 38 36 33 T 48 36"
              fill="none"
              stroke="#07121E"
              strokeWidth="0.75"
              opacity="0.12"
            />
            <circle cx="7" cy="6" r="0.85" fill="#FFFDF2" opacity="0.14" />
            <circle cx="29" cy="14" r="1.0" fill="#081421" opacity="0.14" />
            <circle cx="41" cy="23" r="0.75" fill="#FFFDF2" opacity="0.13" />
            <circle cx="15" cy="31" r="1.05" fill="#081421" opacity="0.13" />
            <circle cx="35" cy="39" r="0.85" fill="#FFFDF2" opacity="0.13" />
            <circle cx="21" cy="44" r="0.7" fill="#081421" opacity="0.12" />
            <circle cx="44" cy="7" r="0.65" fill="#081421" opacity="0.11" />
            <circle cx="11" cy="21" r="0.65" fill="#FFFDF2" opacity="0.11" />
          </pattern>
          {/* NW-to-SE directional sunlight slope for 3D embossed terrain depth */}
          <linearGradient id="terrain-sunlight" x1="8%" y1="4%" x2="92%" y2="96%">
            <stop offset="0%" stopColor="#FFF7DC" stopOpacity="0.25" />
            <stop offset="38%" stopColor="#FFFDF5" stopOpacity="0.04" />
            <stop offset="72%" stopColor="#081726" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#040E1A" stopOpacity="0.32" />
          </linearGradient>
          {/* Topographic hillshade domes (sunlit NW slope + shadowed SE leeward slope) */}
          <radialGradient id="hill-lit" cx="38%" cy="35%" r="62%">
            <stop offset="0%" stopColor="#FFF7DC" stopOpacity="0.36" />
            <stop offset="55%" stopColor="#FFF4D0" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#FFF4D0" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="hill-shade" cx="55%" cy="55%" r="55%">
            <stop offset="0%" stopColor="#05111E" stopOpacity="0.4" />
            <stop offset="60%" stopColor="#071524" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#071524" stopOpacity="0" />
          </radialGradient>
          {/* Layered coastal limestone cliff strata */}
          <linearGradient id="coastal-cliff-grad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#8F7A5B" />
            <stop offset="52%" stopColor="#5D4E3A" />
            <stop offset="100%" stopColor="#322A20" />
          </linearGradient>
          {/* Unified landmass clipPath so topographic ridges & contours stay strictly on land */}
          <clipPath id="cagliari-landmass-clip">
            {TERRITORIES.map((t) => (
              <path key={`clip-${t.id}`} d={TERRITORY_PATH_BY_ID[t.id]} />
            ))}
          </clipPath>
          {/* Enamel tabletop token gloss highlight */}
          <linearGradient id="token-gloss" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
          </linearGradient>
          <clipPath id="dolphin-waterline-clip">
            <rect x="-46" y="-44" width="92" height="46" />
          </clipPath>
          <filter id="land-shadow" x="-8%" y="-8%" width="116%" height="116%">
            <feDropShadow dx="1" dy="5" stdDeviation="5.5" floodColor="#04101C" floodOpacity="0.52" />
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
          <marker
            id="attack-arrow-gold"
            viewBox="0 0 10 10"
            refX="7"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#FFE066" />
          </marker>
        </defs>

        {/* LAYER 1: LIVING MEDITERRANEAN SEA, DRIFTING WAVES, SUN GLINTS & COMPASS ROSE */}
        <rect x="-320" y="-250" width="2120" height="1400" fill="url(#sea-grad)" />

        <g fill="none" stroke="#9BD0F5" strokeWidth="1.25" aria-hidden="true" pointerEvents="none">
          <path
            d="M 80 792 Q 360 704 540 722 T 940 755 T 1450 740"
            className="sea-wave-drift sea-wave-1"
          />
          <path
            d="M 60 826 Q 370 742 570 765 T 980 795 T 1470 780"
            className="sea-wave-drift sea-wave-2"
          />
          <path
            d="M 210 688 Q 410 662 600 682 T 1050 698 T 1430 684"
            className="sea-wave-drift sea-wave-3"
          />
        </g>

        {/* Subtle twinkling Mediterranean sunlight glints on open water */}
        <g pointerEvents="none" aria-hidden="true">
          {[
            { x: 356, y: 716, d: '0s' },
            { x: 582, y: 774, d: '-2.1s' },
            { x: 878, y: 712, d: '-4.4s' },
            { x: 1112, y: 752, d: '-1.3s' },
            { x: 1244, y: 794, d: '-3.5s' },
            { x: 146, y: 744, d: '-5.2s' },
            { x: 966, y: 644, d: '-2.8s' },
          ].map((glint, i) => (
            <g key={`glint-${i}`} transform={`translate(${glint.x}, ${glint.y})`}>
              <path
                d="M -6 0 L 0 -1.6 L 6 0 L 0 1.6 Z M 0 -4 L 1.1 0 L 0 4 L -1.1 0 Z"
                fill="#E0F7FF"
                className="sea-sun-glint"
                style={{ animationDelay: glint.d }}
              />
            </g>
          ))}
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

        {/* LAYER 1B: SOFT ANIMATED MEDITERRANEAN SHALLOW-WATER COASTLINE HALO (WRAPS CLIFF BASE) */}
        <g pointerEvents="none" aria-hidden="true" transform="translate(0, 7)" className="coast-tide-shimmer">
          {TERRITORIES.map((t) => (
            <path
              key={`coast-${t.id}`}
              d={TERRITORY_PATH_BY_ID[t.id]}
              fill="none"
              stroke="#6BD4F2"
              strokeWidth="15"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
        </g>

        {/* LAYER 1D: 3D EXTRUDED SARDINIAN COASTAL CLIFF PEDESTAL (RAISES LAND PHYSICALLY OUT OF THE SEA) */}
        <g pointerEvents="none" aria-hidden="true">
          {/* Deep submerged sea-floor cast shadow */}
          <g transform="translate(2, 16)" opacity="0.54">
            {TERRITORIES.map((t) => (
              <path
                key={`shelf-shadow-${t.id}`}
                d={TERRITORY_PATH_BY_ID[t.id]}
                fill="#04101C"
                stroke="#04101C"
                strokeWidth="8"
                strokeLinejoin="round"
              />
            ))}
          </g>
          {/* Lower basalt / wet dark coastal rock stratum */}
          <g transform="translate(0, 10.5)">
            {TERRITORIES.map((t) => (
              <path
                key={`cliff-base-${t.id}`}
                d={TERRITORY_PATH_BY_ID[t.id]}
                fill="#3C3226"
                stroke="#2C241B"
                strokeWidth="4.2"
                strokeLinejoin="round"
              />
            ))}
          </g>
          {/* Mid Sardinian limestone-earth cliff face */}
          <g transform="translate(0, 6)">
            {TERRITORIES.map((t) => (
              <path
                key={`cliff-mid-${t.id}`}
                d={TERRITORY_PATH_BY_ID[t.id]}
                fill="url(#coastal-cliff-grad)"
                stroke="#5F503B"
                strokeWidth="3.4"
                strokeLinejoin="round"
              />
            ))}
          </g>
          {/* Sunlit sandy-ochre coastal rim ledge */}
          <g transform="translate(0, 2.6)" opacity="0.9">
            {TERRITORIES.map((t) => (
              <path
                key={`cliff-rim-${t.id}`}
                d={TERRITORY_PATH_BY_ID[t.id]}
                fill="#BFA782"
                stroke="#D6C29E"
                strokeWidth="2.4"
                strokeLinejoin="round"
              />
            ))}
          </g>
        </g>

        {/* LAYER 1C: STAGNO DI MOLENTARGIUS TURQUOISE LAGOON BASIN (CARVED INTO RAISED TERRAIN) */}
        <g pointerEvents="none" aria-hidden="true">
          <path
            d="M 808 416 L 844 494 L 844 568 L 772 558 L 774 490 Z"
            fill="url(#molentargius-water-grad)"
            stroke="#CBB692"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />
          {/* Subtle northern bank shadow showing depth below surrounding land */}
          <path
            d="M 776 490 L 808 420 L 841 493"
            fill="none"
            stroke="#0A3A4A"
            strokeWidth="4.5"
            strokeOpacity="0.42"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>

        {/* LAYER 2: SCULPTED 3D RELIEF TERRITORY SHAPES */}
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

            let dimOpacity = 0.94;
            if (hasFocusTargets) {
              dimOpacity = isSelected || isTarget ? 1 : 0.42;
            } else if (isMyTurn && game.phase === 'REINFORCE') {
              dimOpacity = isSelectable ? 1 : 0.56;
            } else if (isMyTurn && (game.phase === 'ATTACK' || game.phase === 'FORTIFY')) {
              dimOpacity = isSelectable ? 0.98 : 0.68;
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
                        : '#EDE3CE';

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
                      : 1.65;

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
                {/* Base limestone slab underneath so dimmed territories look like shaded stone */}
                <path
                  d={organicPath}
                  fill="#2C2721"
                  pointerEvents="none"
                />
                {/* Faction territory surface */}
                <path
                  d={organicPath}
                  fill={fillColor}
                  fillOpacity={dimOpacity}
                  stroke={
                    !isJustReinforced && !isSelected && !isChosenTarget && !isTarget && controlledZoneOwners.has(t.zone)
                      ? '#FFE066'
                      : strokeColor
                  }
                  strokeWidth={
                    !isJustReinforced && !isSelected && !isChosenTarget && !isTarget && controlledZoneOwners.has(t.zone)
                      ? 2.8
                      : strokeWidth
                  }
                  strokeDasharray={isTarget && !isChosenTarget ? '7 4' : undefined}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  className="territory-poly"
                />

                {/* NW-to-SE 3D sunlight slope & embossed relief bevel */}
                <path
                  d={organicPath}
                  fill="url(#terrain-sunlight)"
                  fillOpacity={dimOpacity}
                  pointerEvents="none"
                />

                {/* Organic Sardinian soil & limestone micro-texture */}
                <path
                  d={organicPath}
                  fill="url(#terrain-earth-grain)"
                  fillOpacity={dimOpacity}
                  pointerEvents="none"
                />

                {/* Carved earth border groove / continent highlight */}
                {!showZoneOverlay && (
                  <path
                    d={organicPath}
                    fill="none"
                    stroke={controlledZoneOwners.has(t.zone) ? '#FFE066' : '#121B24'}
                    strokeWidth={controlledZoneOwners.has(t.zone) ? 3.2 : 1.1}
                    strokeOpacity={
                      controlledZoneOwners.has(t.zone)
                        ? 0.65
                        : hasFocusTargets && !isSelected && !isTarget
                          ? 0.14
                          : 0.32
                    }
                    strokeLinejoin="round"
                    pointerEvents="none"
                  />
                )}
              </g>
            );
          })}
        </g>

        {/* LAYER 2A-TOPO: REAL SARDINIAN HILLSHADING, ELEVATION CONTOURS & COASTAL RIDGES (CLIPPED TO LAND) */}
        <g clipPath="url(#cagliari-landmass-clip)" pointerEvents="none" aria-hidden="true">
          {/* Sculpted 3D elevation domes over Cagliari's real hills & surrounding mountains */}
          {[
            { x: 54, y: 602, rx: 108, ry: 122 }, // Monti di Capoterra / Poggio dei Pini
            { x: 356, y: 432, rx: 118, ry: 86 }, // Colli di San Michele & Tuvixeddu
            { x: 564, y: 534, rx: 118, ry: 88 }, // Colle di Castello & Monte Urpinu
            { x: 734, y: 682, rx: 104, ry: 68 }, // Promontorio Sella del Diavolo / Capo S. Elia
            { x: 554, y: 218, rx: 158, ry: 88 }, // Altopiano di Sestu, Pirri & Quartucciu
            { x: 966, y: 316, rx: 154, ry: 108 }, // Colline di Quartu / Pitz'e Serra
            { x: 1252, y: 492, rx: 146, ry: 132 }, // Monti dei Sette Fratelli / Geremeas / Villasimius
          ].map((hill, i) => (
            <g key={`hill-${i}`}>
              <ellipse
                cx={hill.x - 16}
                cy={hill.y - 14}
                rx={hill.rx}
                ry={hill.ry}
                fill="url(#hill-lit)"
              />
              <ellipse
                cx={hill.x + 22}
                cy={hill.y + 20}
                rx={hill.rx * 0.92}
                ry={hill.ry * 0.92}
                fill="url(#hill-shade)"
              />
            </g>
          ))}

          {/* Delicate topographic elevation contour rings (curve di livello) */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {/* Monti di Capoterra contours */}
            <path
              d="M 14 532 Q 72 512 108 564 Q 124 636 86 692 Q 36 724 12 674 Z"
              stroke="#FFF8E2"
              strokeWidth="1.2"
              opacity="0.24"
            />
            <path
              d="M 30 562 Q 68 548 88 584 Q 98 630 74 664 Q 44 680 28 648 Z"
              stroke="#FFF8E2"
              strokeWidth="1.0"
              opacity="0.2"
            />
            <path
              d="M 16 534 Q 74 514 110 566 Q 126 638 88 694"
              stroke="#07131E"
              strokeWidth="1.4"
              opacity="0.2"
            />

            {/* Colli di Cagliari (San Michele, Castello, Monte Urpinu) */}
            <path
              d="M 284 398 Q 362 362 436 404 Q 454 468 386 498 Q 308 504 276 456 Z"
              stroke="#FFF8E2"
              strokeWidth="1.15"
              opacity="0.2"
            />
            <path
              d="M 488 492 Q 558 456 634 494 Q 656 562 592 602 Q 512 610 476 558 Z"
              stroke="#FFF8E2"
              strokeWidth="1.2"
              opacity="0.22"
            />
            <path
              d="M 518 514 Q 564 492 604 518 Q 616 558 578 580 Q 528 584 508 552 Z"
              stroke="#07131E"
              strokeWidth="1.1"
              opacity="0.18"
            />

            {/* Sella del Diavolo headland ridge contours */}
            <path
              d="M 656 672 Q 726 634 794 674 Q 778 726 714 736 Q 664 726 656 672 Z"
              stroke="#FFF8E2"
              strokeWidth="1.2"
              opacity="0.25"
            />
            <path
              d="M 684 684 Q 726 658 768 684 Q 756 714 716 720 Z"
              stroke="#FFF8E2"
              strokeWidth="1.0"
              opacity="0.22"
            />

            {/* Sestu / Quartucciu / Quartu inland hills */}
            <path
              d="M 412 184 Q 546 132 692 188 Q 716 266 592 296 Q 442 294 398 242 Z"
              stroke="#FFF8E2"
              strokeWidth="1.15"
              opacity="0.18"
            />
            <path
              d="M 832 272 Q 952 214 1068 278 Q 1086 382 978 418 Q 858 416 822 346 Z"
              stroke="#FFF8E2"
              strokeWidth="1.15"
              opacity="0.2"
            />
            <path
              d="M 874 298 Q 954 256 1028 302 Q 1040 364 968 386 Q 892 384 868 340 Z"
              stroke="#07131E"
              strokeWidth="1.1"
              opacity="0.17"
            />

            {/* Sette Fratelli / Geremeas / Solanas / Villasimius rugged coastal ridges */}
            <path
              d="M 1142 426 Q 1244 374 1344 432 Q 1372 544 1308 634 Q 1202 642 1146 544 Z"
              stroke="#FFF8E2"
              strokeWidth="1.25"
              opacity="0.24"
            />
            <path
              d="M 1182 456 Q 1248 418 1312 460 Q 1332 536 1286 594 Q 1214 600 1180 532 Z"
              stroke="#FFF8E2"
              strokeWidth="1.1"
              opacity="0.2"
            />
            <path
              d="M 1212 486 Q 1252 462 1288 490 Q 1296 536 1266 562 Q 1226 564 1210 526 Z"
              stroke="#07131E"
              strokeWidth="1.15"
              opacity="0.2"
            />
          </g>

          {/* Subtle sunlit NW coastal inner bevel along top edges of landmass */}
          <g transform="translate(-1.5, -1.5)" opacity="0.24">
            {TERRITORIES.map((t) => (
              <path
                key={`bevel-hi-${t.id}`}
                d={TERRITORY_PATH_BY_ID[t.id]}
                fill="none"
                stroke="#FFFDF2"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            ))}
          </g>
        </g>

        {/* LAYER 2A-LANDMARKS: SUBTLE CAGLIARI ARCHITECTURAL WATERMARKS (NEVER OBSCURE NUMBERS) */}
        <g pointerEvents="none" aria-hidden="true" opacity="0.24" fill="#FFFDF5" stroke="#FFFDF5" strokeLinecap="round" strokeLinejoin="round">
          {/* Bastione di Saint Remy twin-arch silhouette near Castello */}
          <g transform="translate(506, 540) scale(0.76)">
            <rect x="-18" y="4" width="36" height="4" strokeWidth="0" />
            <path d="M -15 4 V -7 H 15 V 4 M -10 4 V -2 A 4 4 0 0 1 -2 -2 V 4 M 2 4 V -2 A 4 4 0 0 1 10 -2 V 4" fill="none" strokeWidth="1.9" />
            <path d="M -17 -7 H 17 M -6 -12 L 0 -16 L 6 -12 Z" fill="#FFFDF5" strokeWidth="1.2" />
          </g>
          {/* Sella del Diavolo iconic headland ridge at Capo Sant'Elia */}
          <g transform="translate(758, 694) scale(0.9)">
            <path d="M -26 6 Q -14 -9 -5 -3 Q 1 1 7 -6 Q 15 -11 26 6 Z" strokeWidth="0" />
          </g>
          {/* Spanish coastal watchtower (Torre Saracena) near Torre delle Stelle */}
          <g transform="translate(1208, 560) scale(0.76)">
            <path d="M -7 8 L -5 -9 H 5 L 7 8 Z" strokeWidth="0" />
            <rect x="-7" y="-12" width="14" height="3" strokeWidth="0" />
            <path d="M -7 -12 V -15 M -2 -12 V -15 M 3 -12 V -15 M 7 -12 V -15" fill="none" strokeWidth="1.6" />
          </g>
          {/* Villasimius coastal watchtower (Torre di Porto Giunco) */}
          <g transform="translate(1312, 640) scale(0.76)">
            <path d="M -6.5 8 L -4.5 -8 H 4.5 L 6.5 8 Z" strokeWidth="0" />
            <rect x="-6.5" y="-11" width="13" height="3" strokeWidth="0" />
          </g>
          {/* Historic Sardinian Nuraghe silhouette at Capoterra & Quartu */}
          <g transform="translate(106, 706) scale(0.78)">
            <path d="M -10 8 L -6 -8 H 6 L 10 8 Z" strokeWidth="0" />
            <path d="M -14 8 L -11 -1 H -6 M 6 -1 H 11 L 14 8" fill="none" strokeWidth="1.8" />
          </g>
          <g transform="translate(918, 368) scale(0.76)">
            <path d="M -10 8 L -6 -8 H 6 L 10 8 Z" strokeWidth="0" />
            <path d="M -14 8 L -11 -1 H -6 M 6 -1 H 11 L 14 8" fill="none" strokeWidth="1.8" />
          </g>
          {/* Santa Gilla lagoon reeds */}
          <g transform="translate(226, 364) scale(0.82)" fill="none" strokeWidth="1.6">
            <path d="M -8 8 Q -10 -2 -14 -8 M 0 8 Q 0 -3 2 -11 M 8 8 Q 10 -1 14 -7" />
          </g>
        </g>

        {/* LAYER 2B: LIVING CAGLIARI WILDLIFE & COASTAL LIFE (FLAMINGOS, DOLPHINS, SAILBOATS, LIGHTHOUSES, SOARING SEAGULLS) */}
        <g pointerEvents="none" aria-hidden="true">
          {/* Gentle drifting turquoise ripples inside Stagno di Molentargius */}
          <g stroke="#DCF9FD" strokeWidth="1.25" strokeLinecap="round" opacity="0.78" fill="none" className="lagoon-ripple-drift">
            <path d="M 796 456 Q 808 452 820 456" />
            <path d="M 791 495 Q 808 491 826 495" />
            <path d="M 788 536 Q 808 532 828 536" />
            <path d="M 796 547 Q 808 544 820 547" opacity="0.62" />
          </g>

          {/* Animated Greater Flamingo #1 — standing gracefully on one bent leg in Molentargius */}
          <g transform="translate(809, 476) scale(1.18)">
            {/* Expanding concentric water reflection rings */}
            <ellipse cx="-1" cy="14.5" rx="6.2" ry="1.6" fill="none" stroke="#E0FAFD" strokeWidth="0.9" className="lagoon-ripple-ring" />
            <ellipse cx="-1" cy="14.5" rx="6.2" ry="1.6" fill="none" stroke="#E0FAFD" strokeWidth="0.75" className="lagoon-ripple-ring lagoon-ripple-ring-2" />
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
            <path
              d="M -5.8 1.5 C -3.6 -1.5, 1.8 -1.8, 4.3 0.1 C 2.2 2.4, -2.5 2.9, -5.8 1.5 Z"
              fill="#F25C8A"
            />
            <path d="M -7.4 1.9 L -4.2 1.2 L -4.8 3.1 Z" fill="#2A1D2B" opacity="0.88" />
            {/* Gently swaying S-curved neck, head & authentic hooked bill */}
            <g className="flamingo-neck-sway">
              <path
                d="M 4.1 -0.6 C 6.8 -2.8, 6.2 -7.4, 4.1 -9.4 C 3.2 -10.3, 4.2 -12.1, 6.1 -11.9"
                fill="none"
                stroke="#FF9EBC"
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <ellipse cx="6.2" cy="-11.7" rx="2.1" ry="1.6" fill="#FFB3C9" />
              <path d="M 7.8 -12.1 C 9.4 -11.9, 10.1 -10.8, 9.8 -9.4 L 8.2 -10.6 Z" fill="#FFE0EB" />
              <path d="M 9.2 -11.2 C 10.1 -10.6, 10.2 -9.6, 9.6 -8.8 L 8.7 -9.9 Z" fill="#18202C" />
              <circle cx="6.7" cy="-12" r="0.55" fill="#18202C" />
            </g>
          </g>

          {/* Animated Greater Flamingo #2 — facing left, foraging in lower lagoon */}
          <g transform="translate(804, 520) scale(-1.05, 1.05)">
            <ellipse cx="-1" cy="14" rx="5.8" ry="1.5" fill="none" stroke="#E0FAFD" strokeWidth="0.9" className="lagoon-ripple-ring lagoon-ripple-ring-2" />
            <ellipse cx="-1" cy="14" rx="5.8" ry="1.5" fill="none" stroke="#E0FAFD" strokeWidth="0.7" className="lagoon-ripple-ring" />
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
            <g className="flamingo-neck-sway flamingo-neck-sway-2">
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
          </g>

          {/* Rotating Golden Lighthouse Beams on Capo Sant'Elia & Capo Carbonara */}
          {[
            { x: 766, y: 744, beamClass: 'lighthouse-sweep' },
            { x: 1356, y: 738, beamClass: 'lighthouse-sweep lighthouse-sweep-2' },
          ].map((lh, idx) => (
            <g key={`lighthouse-${idx}`} transform={`translate(${lh.x}, ${lh.y})`}>
              <polygon
                points="0,0 78,-17 78,17"
                fill="url(#lighthouse-beam-grad)"
                className={lh.beamClass}
              />
              <circle r="4.2" fill="#FFF2A8" opacity="0.35" className="lighthouse-dot" />
              <circle r="2.2" fill="#FFFBE0" stroke="#D97706" strokeWidth="0.7" />
            </g>
          ))}

          {/* Smoothly Cruising Mediterranean Sailboats in Open Golfo degli Angeli & Mar Mediterraneo */}
          {[
            { x: 350, y: 742, scale: 0.92, dir: 'east' as const, delay: '-8s' },
            { x: 1030, y: 748, scale: 0.84, dir: 'west' as const, delay: '-19s' },
          ].map((boat, idx) => (
            <g key={`boat-${idx}`} transform={`translate(${boat.x}, ${boat.y})`}>
              <g
                className={boat.dir === 'east' ? 'sailboat-cruise-east' : 'sailboat-cruise-west'}
                style={{ animationDelay: boat.delay }}
              >
                <g transform={`scale(${boat.dir === 'west' ? -boat.scale : boat.scale}, ${boat.scale})`}>
                  {/* Soft sea wake behind the hull */}
                  <path
                    d="M -26 5.5 Q -16 4.2, -9 5.5 M -22 7.5 Q -13 6.5, -8 7"
                    fill="none"
                    stroke="#BCEEFF"
                    strokeWidth="1.05"
                    strokeLinecap="round"
                    opacity="0.6"
                  />
                  <g className="sailboat-rock">
                    {/* Hull */}
                    <path d="M -9 3.5 L 10 3.5 L 7.5 7 L -7.5 7 Z" fill="#F8FAFC" stroke="#1E3A5F" strokeWidth="0.7" />
                    <path d="M -8 5.2 L 8.8 5.2" stroke="#D9483B" strokeWidth="0.85" />
                    {/* Mast */}
                    <line x1="-0.5" y1="3.5" x2="-0.5" y2="-14.5" stroke="#E2E8F0" strokeWidth="0.9" />
                    {/* Mainsail & jib */}
                    <path d="M -1 -13.5 C -4.5 -8, -6.5 -2, -7.8 2.5 L -1 2.5 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.45" />
                    <path d="M 0.2 -12.5 C 4.2 -7, 6.8 -2, 8.8 2.5 L 0.2 2.5 Z" fill="#F0F9FF" stroke="#BAE6FD" strokeWidth="0.45" />
                  </g>
                </g>
              </g>
            </g>
          ))}

          {/* Arc-Leaping Bottlenose Dolphins in Golfo degli Angeli & Mar Mediterraneo */}
          {[
            { x: 472, y: 706, scale: 1.08, flip: 1, delay: '-1.5s', dur: '9.5s' },
            { x: 508, y: 726, scale: 0.84, flip: 1, delay: '-2.15s', dur: '9.5s' },
            { x: 1018, y: 686, scale: 1.0, flip: -1, delay: '-5.8s', dur: '11.2s' },
          ].map((d, idx) => (
            <g
              key={`dolphin-${idx}`}
              transform={`translate(${d.x}, ${d.y}) scale(${d.flip * d.scale}, ${d.scale})`}
            >
              {/* Exit & entry white water-surface splashes */}
              <g transform="translate(-14, 2)">
                <ellipse
                  rx="7.5"
                  ry="2.2"
                  fill="none"
                  stroke="#D8F8FF"
                  strokeWidth="1.2"
                  className="dolphin-splash-out"
                  style={{ animationDelay: d.delay, animationDuration: d.dur }}
                />
              </g>
              <g transform="translate(15, 2)">
                <ellipse
                  rx="8.5"
                  ry="2.4"
                  fill="none"
                  stroke="#E8FBFF"
                  strokeWidth="1.35"
                  className="dolphin-splash-in"
                  style={{ animationDelay: d.delay, animationDuration: d.dur }}
                />
              </g>
              {/* Clipped cleanly at waterline so dolphin breaks out of sea & dives back under */}
              <g clipPath="url(#dolphin-waterline-clip)">
                <g
                  className="dolphin-arc"
                  style={{ animationDelay: d.delay, animationDuration: d.dur }}
                >
                  {/* Sleek arched bottlenose dolphin silhouette */}
                  <path
                    d="M -14 3.5 C -10 -3.2, -1 -6.2, 8.2 -2.4 C 11.4 -1.0, 14.2 0.2, 16.2 1.4 C 13.6 2.2, 11.2 1.8, 9.2 1.4 C 4.2 -0.2, -3.5 0.6, -9.8 4.4 L -15.4 6.8 L -12.6 3.5 L -16.2 1.2 Z"
                    fill="#5C9EC9"
                    stroke="#DDF4FF"
                    strokeWidth="0.6"
                    strokeLinejoin="round"
                  />
                  {/* Curved dorsal fin */}
                  <path d="M -1.5 -3.6 C -0.4 -8.2, 2.2 -8.4, 3.6 -3.8 Z" fill="#3D78A3" />
                  {/* Pale silver belly highlight */}
                  <path
                    d="M -7.5 2.4 C -2.2 -0.4, 4.4 -0.6, 10.2 1.1 C 5.6 1.5, -1.2 1.6, -7.5 2.4 Z"
                    fill="#CFEBFB"
                    opacity="0.9"
                  />
                  {/* Pectoral fin & eye */}
                  <path d="M 3.2 0.4 L 0.5 4.2 L 4.8 2.1 Z" fill="#3D78A3" />
                  <circle cx="10.8" cy="-0.4" r="0.55" fill="#0F172A" />
                </g>
              </g>
            </g>
          ))}

          {/* Realistic Articulated Wing-Flapping & Gliding Mediterranean Seagulls (Gabbiani) */}
          {(() => {
            const backUp =
              'M 0.8 -0.4 C 4.2 -7.6, 9.4 -14.8, 16.4 -13.2 C 11.8 -8.0, 7.4 -2.8, 3.8 0.8 Z';
            const backDown =
              'M 0.8 -0.4 C 4.8 4.8, 10.0 11.8, 16.2 11.2 C 11.4 7.6, 7.0 3.6, 3.8 0.8 Z';
            const backGlide =
              'M 0.8 -0.4 C 6.0 -6.0, 12.6 -7.2, 19.2 -3.4 C 13.8 -2.5, 8.2 -1.2, 3.8 0.8 Z';

            const backTipUp =
              'M 11.4 -12.6 C 13.4 -13.5, 15.1 -13.6, 16.4 -13.2 C 14.5 -11.2, 13.0 -9.5, 11.2 -8.0 Z';
            const backTipDown =
              'M 11.2 9.4 C 13.2 10.8, 14.9 11.4, 16.2 11.2 C 14.1 9.6, 12.4 8.2, 10.7 6.8 Z';
            const backTipGlide =
              'M 13.8 -5.8 C 16.0 -5.3, 17.8 -4.4, 19.2 -3.4 C 17.0 -3.0, 15.0 -2.7, 13.2 -2.5 Z';

            const frontUp =
              'M -2.5 0.4 C -5.6 -7.0, -10.8 -15.2, -18.4 -13.8 C -13.4 -8.4, -8.2 -2.8, -3.8 1.9 Z';
            const frontDown =
              'M -2.5 0.4 C -6.8 5.6, -12.6 13.4, -19.2 12.8 C -13.8 8.6, -8.2 4.4, -3.8 1.9 Z';
            const frontGlide =
              'M -2.5 0.4 C -8.0 -5.6, -15.6 -7.0, -22.4 -2.8 C -16.2 -2.0, -9.2 -0.4, -3.8 1.9 Z';

            const frontTipUp =
              'M -13.0 -13.0 C -15.2 -14.0, -17.1 -14.1, -18.4 -13.8 C -16.3 -11.6, -14.6 -9.9, -12.6 -8.4 Z';
            const frontTipDown =
              'M -13.8 11.0 C -16.0 12.4, -17.9 13.0, -19.2 12.8 C -17.0 11.1, -15.1 9.6, -13.2 8.1 Z';
            const frontTipGlide =
              'M -16.4 -5.5 C -19.0 -5.0, -21.0 -4.0, -22.4 -2.8 C -20.0 -2.4, -17.8 -2.2, -15.8 -2.0 Z';

            const keyTimes = '0; 0.16; 0.34; 0.50; 0.76; 1';
            const keySplines = '0.4 0 0.6 1; 0.4 0 0.6 1; 0.4 0 0.6 1; 0.35 0 0.65 1; 0.4 0 0.6 1';

            const backWingAnim = `${backUp}; ${backDown}; ${backUp}; ${backDown}; ${backGlide}; ${backUp}`;
            const backTipAnim = `${backTipUp}; ${backTipDown}; ${backTipUp}; ${backTipDown}; ${backTipGlide}; ${backTipUp}`;
            const frontWingAnim = `${frontUp}; ${frontDown}; ${frontUp}; ${frontDown}; ${frontGlide}; ${frontUp}`;
            const frontTipAnim = `${frontTipUp}; ${frontTipDown}; ${frontTipUp}; ${frontTipDown}; ${frontTipGlide}; ${frontTipUp}`;

            return [
              { x: 340, y: 694, scale: 1.32, dir: 'east' as const, delay: '-4s', dur: '26s', flapDur: '2.2s', flapBegin: '0s', bobDelay: '0s' },
              { x: 384, y: 718, scale: 1.04, dir: 'east' as const, delay: '-6.2s', dur: '26s', flapDur: '2.05s', flapBegin: '-0.7s', bobDelay: '-0.7s' },
              { x: 430, y: 668, scale: 1.16, dir: 'east' as const, delay: '-16.5s', dur: '29s', flapDur: '2.35s', flapBegin: '-1.3s', bobDelay: '-1.3s' },
              { x: 1090, y: 682, scale: 1.24, dir: 'west' as const, delay: '-7.5s', dur: '28s', flapDur: '2.25s', flapBegin: '-0.4s', bobDelay: '-0.4s' },
              { x: 1134, y: 662, scale: 0.98, dir: 'west' as const, delay: '-9.6s', dur: '28s', flapDur: '2.1s', flapBegin: '-1.6s', bobDelay: '-1.6s' },
            ].map((gull, idx) => (
              <g key={`gull-${idx}`} transform={`translate(${gull.x}, ${gull.y})`}>
                <g
                  className={gull.dir === 'east' ? 'gull-fly-east' : 'gull-fly-west'}
                  style={{ animationDelay: gull.delay, animationDuration: gull.dur }}
                >
                  <g
                    className="gull-bob"
                    style={{ animationDelay: gull.bobDelay, animationDuration: gull.flapDur }}
                  >
                    <g transform={`scale(${gull.dir === 'west' ? -gull.scale : gull.scale}, ${gull.scale})`}>
                      {/* Soft shadow gliding underneath on sea surface */}
                      <ellipse cx="-2" cy="14.5" rx="11" ry="2.2" fill="#07192B" opacity="0.2" />

                      {/* Articulated Far/Back Wing (morphs high upstroke -> deep downstroke -> glide) */}
                      <path d={backGlide} fill="#DCE6F0" stroke="#7E97B0" strokeWidth="0.45" strokeLinejoin="round">
                        <animate
                          attributeName="d"
                          values={backWingAnim}
                          keyTimes={keyTimes}
                          keySplines={keySplines}
                          calcMode="spline"
                          dur={gull.flapDur}
                          begin={gull.flapBegin}
                          repeatCount="indefinite"
                        />
                      </path>
                      <path d={backTipGlide} fill="#1E293B">
                        <animate
                          attributeName="d"
                          values={backTipAnim}
                          keyTimes={keyTimes}
                          keySplines={keySplines}
                          calcMode="spline"
                          dur={gull.flapDur}
                          begin={gull.flapBegin}
                          repeatCount="indefinite"
                        />
                      </path>

                      {/* Streamlined white seagull body, fanned tail, golden beak & eye */}
                      <path
                        d="M -9.0 1.6 L -4.0 0.4 C -1.0 -1.0, 3.8 -1.2, 7.0 0.2 C 5.0 2.0, 0.4 2.6, -4.2 2.2 L -9.4 3.0 Z"
                        fill="#FFFFFF"
                        stroke="#AFC2D4"
                        strokeWidth="0.42"
                      />
                      <path d="M 6.6 0.0 L 9.4 0.7 L 6.5 1.2 Z" fill="#F5B82E" />
                      <circle cx="5.7" cy="0.3" r="0.5" fill="#1E293B" />

                      {/* Articulated Near/Foreground Wing (sweeps above back & deep below belly!) */}
                      <path d={frontGlide} fill="#F8FBFF" stroke="#8CA4BA" strokeWidth="0.48" strokeLinejoin="round">
                        <animate
                          attributeName="d"
                          values={frontWingAnim}
                          keyTimes={keyTimes}
                          keySplines={keySplines}
                          calcMode="spline"
                          dur={gull.flapDur}
                          begin={gull.flapBegin}
                          repeatCount="indefinite"
                        />
                      </path>
                      <path d={frontTipGlide} fill="#1E293B">
                        <animate
                          attributeName="d"
                          values={frontTipAnim}
                          keyTimes={keyTimes}
                          keySplines={keySplines}
                          calcMode="spline"
                          dur={gull.flapDur}
                          begin={gull.flapBegin}
                          repeatCount="indefinite"
                        />
                      </path>
                    </g>
                  </g>
                </g>
              </g>
            ));
          })()}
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
          <g key={`combat-arc-${lastCombatArrow.id}`} pointerEvents="none">
            {/* Soft glow under curved battle arc (neutral white while dice roll — zero spoilers!) */}
            <path
              d={lastCombatArrow.path}
              fill="none"
              stroke={
                lastCombatArrow.isRolling
                  ? '#BAE6FD'
                  : lastCombatArrow.conquered
                    ? '#FFE066'
                    : '#FF3B4E'
              }
              strokeWidth={lastCombatArrow.isRolling || lastCombatArrow.isFreshImpact ? 8.5 : 5.5}
              strokeLinecap="round"
              opacity={lastCombatArrow.isRolling || lastCombatArrow.isFreshImpact ? 0.36 : 0.16}
            />
            <path
              d={lastCombatArrow.path}
              fill="none"
              stroke={
                lastCombatArrow.isRolling
                  ? '#FFFFFF'
                  : lastCombatArrow.conquered
                    ? '#FFE066'
                    : '#FF9AA2'
              }
              strokeWidth={lastCombatArrow.isRolling || lastCombatArrow.isFreshImpact ? 4.4 : 3.2}
              strokeDasharray={lastCombatArrow.isRolling || lastCombatArrow.isFreshImpact ? '12 6' : '7 5'}
              strokeLinecap="round"
              markerEnd={
                lastCombatArrow.isRolling
                  ? 'url(#attack-arrow)'
                  : lastCombatArrow.conquered
                    ? 'url(#attack-arrow-gold)'
                    : 'url(#attack-arrow-red)'
              }
              className={lastCombatArrow.isRolling || lastCombatArrow.isFreshImpact ? 'battle-arc-live' : ''}
              opacity={lastCombatArrow.isRolling || lastCombatArrow.isFreshImpact ? 0.98 : 0.78}
            />
            {/* Animated impact shockwave & starburst on defender ONLY AFTER dice finish rolling */}
            {lastCombatArrow.isFreshImpact && (
              <g transform={`translate(${lastCombatArrow.x2}, ${lastCombatArrow.y2})`}>
                <circle
                  r="18"
                  fill="none"
                  stroke={lastCombatArrow.conquered ? '#FFE066' : '#FF5A67'}
                  strokeWidth="4.5"
                  className="combat-impact-ring"
                />
                {lastCombatArrow.conquered && (
                  <path
                    d="M 0 -28 L 5 -9 L 24 -14 L 10 0 L 24 14 L 5 9 L 0 28 L -5 9 L -24 14 L -10 0 L -24 -14 L -5 -9 Z"
                    fill="#FFE066"
                    className="combat-conquest-star"
                  />
                )}
              </g>
            )}
          </g>
        )}

        {/* LAYER 5: ENAMEL TABLETOP ARMY TOKENS & ACTION MARKERS */}
        <g pointerEvents="none">
          {TERRITORIES.map((t) => {
            const state = game.territories[t.id];
            const armies = state?.armies ?? 0;
            const ownerColor = state ? playerColorMap.get(state.ownerId) : undefined;
            const isSelected = selectedId === t.id;
            const isTarget = targetIds.has(t.id);
            const isChosenTarget = targetId === t.id;
            const isSelectable = selectableIds.has(t.id);
            const isJustReinforced = activeReinforceFx?.territoryId === t.id;
            const isFortress = armies >= 8;
            const dimmed = hasFocusTargets && !isSelected && !isTarget;
            const tokenR = isJustReinforced ? 20 : isSelected || isChosenTarget ? 18.5 : isFortress ? 17.2 : 16;

            return (
              <g
                key={`token-${t.id}`}
                transform={`translate(${t.cx}, ${t.cy})`}
                opacity={dimmed ? 0.55 : 1}
              >
                {/* Grounded tabletop contact shadow */}
                <ellipse cx="0" cy="11.5" rx={tokenR * 0.86} ry="5" fill="#061424" opacity="0.46" />
                {/* Outer enamel token body */}
                <circle
                  r={tokenR}
                  cy="-5"
                  fill={ownerColor?.dark ?? '#222'}
                  stroke={
                    isJustReinforced
                      ? '#FFE066'
                      : isChosenTarget
                        ? '#FF3B4E'
                        : isSelected || isTarget
                          ? '#FFFFFF'
                          : isFortress
                            ? '#F4CF5B'
                            : '#F8F4EC'
                  }
                  strokeWidth={isJustReinforced || isSelected || isChosenTarget ? 3.6 : isFortress ? 2.7 : 2.2}
                />
                {/* Glossy enamel top reflection */}
                <circle r={Math.max(1, tokenR - 1.8)} cy="-5" fill="url(#token-gloss)" />
                {/* Inner micro metallic ring */}
                <circle
                  r={Math.max(1, tokenR - 3.6)}
                  cy="-5"
                  fill="none"
                  stroke="#FFFFFF"
                  strokeOpacity={isFortress ? 0.34 : 0.2}
                  strokeWidth="0.9"
                />
                {/* Golden fortress star crest on top when territory has >= 8 armies */}
                {isFortress && !isTarget && (
                  <g transform={`translate(0, ${-5 - tokenR + 0.5})`}>
                    <circle r="5.8" fill="#1A1204" stroke="#F4CF5B" strokeWidth="1.2" />
                    <text
                      y="0.5"
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="7.5"
                      fill="#FFE066"
                      fontWeight="900"
                    >
                      ★
                    </text>
                  </g>
                )}
                <text
                  y="-4.5"
                  textAnchor="middle"
                  dominantBaseline="central"
                  className="army-count-text"
                >
                  {armies}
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

        {/* LAYER 8: CONTINENT HEADER PILLS (GLOW GOLD WITH OWNER DOT WHEN FULLY CONQUERED!) */}
        <g className="continent-rim-labels" pointerEvents="none" aria-hidden="true">
          {CONTINENT_PILLS.map((c) => {
            const ownerId = controlledZoneOwners.get(c.zoneId);
            const ownerCol = ownerId ? playerColorMap.get(ownerId) : null;
            const pillW = ownerCol ? c.width + 20 : c.width;
            return (
              <g key={c.text} transform={`translate(${c.x}, ${c.y})`}>
                <rect
                  x={-pillW / 2}
                  y={-11.5}
                  width={pillW}
                  height={23}
                  rx={11.5}
                  fill={ownerCol ? 'rgba(26, 20, 4, 0.94)' : 'rgba(8, 25, 44, 0.88)'}
                  stroke={ownerCol ? '#FFE066' : 'rgba(255, 231, 173, 0.55)'}
                  strokeWidth={ownerCol ? 2.1 : 1.2}
                />
                {ownerCol && (
                  <circle
                    cx={-pillW / 2 + 12}
                    cy={0}
                    r="5"
                    fill={ownerCol.fill}
                    stroke="#FFE066"
                    strokeWidth="1.2"
                  />
                )}
                <text
                  x={ownerCol ? 6 : 0}
                  y={0.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                  className={`continent-tag ${ownerCol ? 'is-conquered' : ''}`}
                >
                  {ownerCol ? `👑 ${c.text}` : c.text}
                </text>
              </g>
            );
          })}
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
                x="-38"
                y="-46"
                width="76"
                height="28"
                rx="14"
                fill={reinforceColor.dark}
                stroke="#FFE066"
                strokeWidth="2.4"
              />
              <text
                x="-11"
                y="-31.5"
                textAnchor="middle"
                dominantBaseline="central"
                className="reinforce-float-text"
              >
                +{activeReinforceFx.amount}
              </text>
              {/* Mini Cagliari Calcio Rossoblù crest shield */}
              <g transform="translate(8, -42.5) scale(0.34)">
                <path
                  d="M32 3 L56 10 V31.5 C56 47 45.5 57 32 61.5 C18.5 57 8 47 8 31.5 V10 Z"
                  fill="#E6B422"
                />
                <path
                  d="M32 6.5 L11 12.5 V31.5 C11 45 20.2 53.5 32 57.6 Z"
                  fill="#B91C2E"
                />
                <path
                  d="M32 6.5 L53 12.5 V31.5 C53 45 43.8 53.5 32 57.6 Z"
                  fill="#0B2354"
                />
                <path
                  d="M32 19 L43.5 22 V32.5 C43.5 39.8 38.5 44.5 32 47 C25.5 44.5 20.5 39.8 20.5 32.5 V22 Z"
                  fill="#FFFFFF"
                />
                <rect x="30.2" y="20" width="3.6" height="26" fill="#C81E2B" />
                <rect x="21.5" y="30.5" width="21" height="3.6" fill="#C81E2B" />
              </g>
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
