import React, { useId } from 'react';
import type { CardSymbol } from '../game/types';

export interface EmblemIconProps {
  size?: number;
  className?: string;
}

/**
 * Logo del Cagliari Calcio (scudo rossoblù con bordo oro e Quattro Mori centrali)
 * Usato al posto degli scudi classici nell'interfaccia e nei rinforzi.
 */
export const CagliariShieldIcon: React.FC<EmblemIconProps> = ({ size = 20, className }) => {
  const uid = useId().replace(/:/g, '');
  const clipId = `cag-shield-${uid}`;
  const goldGradId = `cag-gold-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M32 5 L55 11.5 V31.5 C55 46.2 44.8 55.6 32 60 C19.2 55.6 9 46.2 9 31.5 V11.5 Z" />
        </clipPath>
        <linearGradient id={goldGradId} x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE680" />
          <stop offset="50%" stopColor="#E6B422" />
          <stop offset="100%" stopColor="#A67410" />
        </linearGradient>
      </defs>

      {/* Outer metallic gold shield silhouette */}
      <path
        d="M32 2.5 L57.5 9.8 V31.8 C57.5 47.8 46.2 58 32 62.6 C17.8 58 6.5 47.8 6.5 31.8 V9.8 Z"
        fill={`url(#${goldGradId})`}
        stroke="#4A2E05"
        strokeWidth="1.4"
      />

      {/* Classic Rossoblù split interior */}
      <g clipPath={`url(#${clipId})`}>
        {/* Left: Rosso Cagliari */}
        <rect x="6" y="4" width="26" height="58" fill="#B91C2E" />
        <rect x="6" y="4" width="10" height="58" fill="#D12639" opacity="0.35" />
        {/* Right: Blu Cagliari */}
        <rect x="32" y="4" width="26" height="58" fill="#0B2354" />
        <rect x="46" y="4" width="12" height="58" fill="#061433" opacity="0.35" />
        {/* Subtle vertical gold seam */}
        <line x1="32" y1="5" x2="32" y2="60" stroke="#F4CF5B" strokeWidth="1.2" opacity="0.7" />
        {/* Top gold specular gloss */}
        <path d="M9 11.5 L32 5 L55 11.5 V18 C43 13 21 13 9 18 Z" fill="#FFFFFF" opacity="0.14" />
      </g>

      {/* Inner gold rim */}
      <path
        d="M32 5 L55 11.5 V31.5 C55 46.2 44.8 55.6 32 60 C19.2 55.6 9 46.2 9 31.5 V11.5 Z"
        stroke="#F6D365"
        strokeWidth="1.6"
        fill="none"
      />

      {/* Central Sardinian Quattro Mori white crest */}
      <g>
        <path
          d="M32 18.5 L44.5 21.8 V32.8 C44.5 40.5 39 45.4 32 48 C25 45.4 19.5 40.5 19.5 32.8 V21.8 Z"
          fill="#FFFFFF"
          stroke="#E0B12B"
          strokeWidth="1.6"
        />
        {/* Red Cross of St. George */}
        <rect x="30.1" y="19.5" width="3.8" height="27.2" fill="#C81E2B" />
        <rect x="20.4" y="30.6" width="23.2" height="3.8" fill="#C81E2B" />
        {/* Four Moor heads (dark silhouette + crisp white headband) */}
        {/* Top-left */}
        <circle cx="25.6" cy="26.3" r="2.35" fill="#151821" />
        <line x1="23.8" y1="25.2" x2="27.4" y2="25.2" stroke="#FFFFFF" strokeWidth="1" />
        {/* Top-right */}
        <circle cx="38.4" cy="26.3" r="2.35" fill="#151821" />
        <line x1="36.6" y1="25.2" x2="40.2" y2="25.2" stroke="#FFFFFF" strokeWidth="1" />
        {/* Bottom-left */}
        <circle cx="26.2" cy="39" r="2.2" fill="#151821" />
        <line x1="24.5" y1="38" x2="27.9" y2="38" stroke="#FFFFFF" strokeWidth="1" />
        {/* Bottom-right */}
        <circle cx="37.8" cy="39" r="2.2" fill="#151821" />
        <line x1="36.1" y1="38" x2="39.5" y2="38" stroke="#FFFFFF" strokeWidth="1" />
      </g>
    </svg>
  );
};

/**
 * Bottiglia di Birra Ichnusa (al posto del Cannone / Bomba sulle carte)
 */
export const IchnusaIcon: React.FC<EmblemIconProps> = ({ size = 36, className }) => {
  const uid = useId().replace(/:/g, '');
  const glassGradId = `ich-glass-${uid}`;
  const foilGradId = `ich-foil-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={glassGradId} x1="18" y1="20" x2="46" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#B8621B" />
          <stop offset="45%" stopColor="#7A360A" />
          <stop offset="100%" stopColor="#4A1E05" />
        </linearGradient>
        <linearGradient id={foilGradId} x1="25" y1="4" x2="39" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF0A6" />
          <stop offset="55%" stopColor="#E4B126" />
          <stop offset="100%" stopColor="#A67410" />
        </linearGradient>
      </defs>

      {/* Soft shadow under bottle */}
      <ellipse cx="32" cy="60.5" rx="14" ry="2.6" fill="#2A1A0E" opacity="0.24" />

      {/* Amber bottle body */}
      <path
        d="M27.5 8 H36.5 L37.2 18.5 C37.5 22.8 44.5 25.5 44.5 32.5 V55.5 C44.5 58.2 42.3 59.8 39.2 59.8 H24.8 C21.7 59.8 19.5 58.2 19.5 55.5 V32.5 C19.5 25.5 26.5 22.8 26.8 18.5 Z"
        fill={`url(#${glassGradId})`}
        stroke="#361604"
        strokeWidth="1.6"
      />

      {/* Gold metallic crown cap & neck collar */}
      <rect x="26.2" y="4.2" width="11.6" height="4.4" rx="1.6" fill={`url(#${foilGradId})`} stroke="#7D5408" strokeWidth="1.2" />
      <path d="M27.2 8.6 H36.8 L37.3 18.5 H26.7 Z" fill={`url(#${foilGradId})`} />
      <line x1="26.8" y1="16.2" x2="37.2" y2="16.2" stroke="#B91C2E" strokeWidth="1.8" />

      {/* Glass specular shine */}
      <path
        d="M22.8 32.5 C22.8 28.5 26 26.5 27.6 24.4"
        stroke="#F6C88C"
        strokeWidth="2.1"
        strokeLinecap="round"
        opacity="0.7"
      />
      <line x1="22.8" y1="35" x2="22.8" y2="54.5" stroke="#F6C88C" strokeWidth="2" strokeLinecap="round" opacity="0.48" />

      {/* Iconic white Ichnusa label with Sardinian red cross & 4 Mori */}
      <rect
        x="21.4"
        y="31.5"
        width="21.2"
        height="21"
        rx="2.6"
        fill="#FFFDF7"
        stroke="#D4A63B"
        strokeWidth="1.3"
      />
      {/* Top red band */}
      <rect x="22.4" y="32.5" width="19.2" height="3.2" rx="1" fill="#B91C2E" />
      {/* Mini Quattro Mori emblem on label */}
      <rect x="26" y="37.4" width="12" height="10" rx="1.2" fill="#FFFFFF" stroke="#B91C2E" strokeWidth="0.9" />
      <rect x="31.1" y="37.6" width="1.8" height="9.6" fill="#C81E2B" />
      <rect x="26.2" y="41.5" width="11.6" height="1.8" fill="#C81E2B" />
      <circle cx="28.7" cy="39.6" r="1.15" fill="#181B22" />
      <circle cx="35.3" cy="39.6" r="1.15" fill="#181B22" />
      <circle cx="28.7" cy="45.1" r="1.15" fill="#181B22" />
      <circle cx="35.3" cy="45.1" r="1.15" fill="#181B22" />
      {/* Bottom gold ribbon accent */}
      <rect x="24.2" y="49.2" width="15.6" height="2" rx="1" fill="#C99622" />
    </svg>
  );
};

/**
 * Statua di Carlo Felice in Piazza Yenne (al posto del Fante sulle carte)
 * Inconfondibile silhouette in bronzo scuro sul piedistallo bianco col braccio destro puntato!
 */
export const CarloFeliceIcon: React.FC<EmblemIconProps> = ({ size = 36, className }) => {
  const uid = useId().replace(/:/g, '');
  const bronzeGradId = `cf-bronze-${uid}`;
  const stoneGradId = `cf-stone-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={bronzeGradId} x1="20" y1="6" x2="46" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#657D70" />
          <stop offset="45%" stopColor="#35463D" />
          <stop offset="100%" stopColor="#1D2923" />
        </linearGradient>
        <linearGradient id={stoneGradId} x1="16" y1="42" x2="48" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F4EFE4" />
          <stop offset="60%" stopColor="#DDD3BF" />
          <stop offset="100%" stopColor="#B8A98F" />
        </linearGradient>
      </defs>

      {/* Piazza Yenne tiered limestone pedestal */}
      <rect x="14" y="56.5" width="36" height="4.5" rx="1.2" fill="#A9997F" stroke="#5C5140" strokeWidth="1.2" />
      <rect x="18" y="47" width="28" height="9.8" rx="1" fill={`url(#${stoneGradId})`} stroke="#6B5E4B" strokeWidth="1.2" />
      <rect x="16" y="43.2" width="32" height="4.2" rx="1.1" fill="#EDE5D5" stroke="#6B5E4B" strokeWidth="1.2" />
      {/* Pedestal bronze inscription plaque */}
      <rect x="24" y="49.6" width="16" height="4.6" rx="0.8" fill="#5D5140" opacity="0.72" />
      <line x1="26.5" y1="51.3" x2="37.5" y2="51.3" stroke="#E5D5B2" strokeWidth="0.9" />
      <line x1="28" y1="53" x2="36" y2="53" stroke="#E5D5B2" strokeWidth="0.8" />

      {/* Bronze Statue of King Carlo Felice */}
      {/* Head with Roman crown/laurel */}
      <circle cx="30" cy="11.2" r="4.3" fill={`url(#${bronzeGradId})`} stroke="#141C18" strokeWidth="1.2" />
      <path d="M26 9.5 Q30 6.5 34 9.5" stroke="#9BB6A6" strokeWidth="1.3" strokeLinecap="round" fill="none" />

      {/* Royal Roman cloak & standing tunic */}
      <path
        d="M24.2 17.5 C24.2 15.6 26.8 14.8 30 14.8 C33.2 14.8 35.6 15.8 35.8 17.8 L37.2 31.5 L34.6 43.2 H25.2 L23.5 32.2 C22.5 28 22.8 21.5 24.2 17.5 Z"
        fill={`url(#${bronzeGradId})`}
        stroke="#141C18"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      {/* Draped mantle fold & highlights */}
      <path
        d="M24.8 19 C22 22.5 21.5 30.5 23.8 38.5 L26.8 37.5 C25.6 31 26.4 24.5 29.8 21.5"
        fill="#27362E"
        stroke="#141C18"
        strokeWidth="1.1"
      />
      <path d="M27.6 18.8 L33.2 26.5" stroke="#89A696" strokeWidth="1.3" strokeLinecap="round" opacity="0.7" />
      <path d="M28.5 31.5 L27.6 42" stroke="#141C18" strokeWidth="1.1" />
      <path d="M32.4 31.5 L32.8 42" stroke="#141C18" strokeWidth="1.1" />

      {/* Left arm holding royal scepter/scroll at hip */}
      <path
        d="M24.4 18.8 C21.2 22.5 21 27.2 24.8 29.2"
        stroke="#35463D"
        strokeWidth="3.6"
        strokeLinecap="round"
        fill="none"
      />
      <line x1="22.8" y1="26.8" x2="20.6" y2="35.8" stroke="#C8A24A" strokeWidth="1.7" strokeLinecap="round" />

      {/* Iconic outstretched pointing right arm (pointing toward Largo Carlo Felice!) */}
      <path
        d="M34.6 18.2 L48.5 14.8"
        stroke="#27362E"
        strokeWidth="4.4"
        strokeLinecap="round"
      />
      <path
        d="M34.8 17.8 L48.5 14.5"
        stroke="#6B8577"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Extended pointing index finger */}
      <path
        d="M48.5 14.7 L53.8 13.4"
        stroke="#27362E"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
};

/**
 * Stemma Cavaliere (coerente con le altre carte sarde)
 */
export const CavaliereIcon: React.FC<EmblemIconProps> = ({ size = 36, className }) => {
  const uid = useId().replace(/:/g, '');
  const gradId = `cav-grad-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={gradId} x1="16" y1="8" x2="50" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#26A269" />
          <stop offset="55%" stopColor="#1A754A" />
          <stop offset="100%" stopColor="#0E472C" />
        </linearGradient>
      </defs>
      {/* Chess knight / cavalry crest on wooden base */}
      <rect x="15" y="52.5" width="34" height="5.8" rx="2.4" fill="#135235" stroke="#0B3320" strokeWidth="1.5" />
      <path
        d="M21 52.5 C21 43.5 24 38.5 29.5 34.5 C24.8 33.8 21.8 30.8 20.6 28.4 L16 29.6 C14.4 29.8 13.4 28.4 13.8 26.8 L16.2 19.6 C17.5 15.8 21.2 12.6 25.8 11.4 L27.6 7.5 C29.8 8.2 31.8 9.8 33.2 11.8 C41.8 13.2 47.2 20.2 47.2 31.4 C47.2 39.2 44.5 46.5 43.8 52.5 Z"
        fill={`url(#${gradId})`}
        stroke="#0A2E1C"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      {/* Mane & bridle highlight */}
      <path
        d="M34 15.5 C39.8 17.8 43 24 42.5 33.5"
        stroke="#7AE0B0"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.72"
      />
      <circle cx="23.5" cy="18.8" r="1.8" fill="#FFFDF5" />
      <path d="M16.5 25.2 L23.5 23.6" stroke="#F4CF5B" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
};

/**
 * Stemma Jolly d'Oro Casteddu
 */
export const JollyIcon: React.FC<EmblemIconProps> = ({ size = 36, className }) => {
  const uid = useId().replace(/:/g, '');
  const starGradId = `jolly-grad-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
      style={{ display: 'inline-block', verticalAlign: 'middle', flexShrink: 0 }}
    >
      <defs>
        <linearGradient id={starGradId} x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF2A6" />
          <stop offset="50%" stopColor="#F5B81D" />
          <stop offset="100%" stopColor="#C47408" />
        </linearGradient>
      </defs>
      <path
        d="M32 6 L38.8 22.2 L56.5 23.8 L43 35.4 L47.2 52.8 L32 43.4 L16.8 52.8 L21 35.4 L7.5 23.8 L25.2 22.2 Z"
        fill={`url(#${starGradId})`}
        stroke="#7D4904"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="31.5" r="7.5" fill="#FFFDF4" stroke="#B91C2E" strokeWidth="1.8" />
      <rect x="30.8" y="25.2" width="2.4" height="12.6" fill="#B91C2E" />
      <rect x="25.7" y="30.3" width="12.6" height="2.4" fill="#B91C2E" />
    </svg>
  );
};

export const CardSymbolIcon: React.FC<{
  symbol: CardSymbol;
  size?: number;
  className?: string;
}> = ({ symbol, size = 36, className }) => {
  switch (symbol) {
    case 'fante':
      return <CarloFeliceIcon size={size} className={className} />;
    case 'cavaliere':
      return <CagliariShieldIcon size={size} className={className} />;
    case 'cannone':
      return <IchnusaIcon size={size} className={className} />;
    case 'jolly':
      return <JollyIcon size={size} className={className} />;
  }
};

/**
 * Stemma araldico illustrato "Risiko Cagliari" (spade incrociate oro + alloro + scudo Cagliari Calcio)
 */
export const RisikoCagliariCrest: React.FC<{ size?: number }> = ({ size = 76 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 96 96"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="risiko-crest-svg"
  >
    <defs>
      <radialGradient id="crestGlow" cx="50%" cy="46%" r="50%">
        <stop offset="0%" stopColor="#FFE680" stopOpacity="0.48" />
        <stop offset="100%" stopColor="#FFE680" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="crestSword" x1="16" y1="16" x2="80" y2="80" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF5C0" />
        <stop offset="50%" stopColor="#E6B422" />
        <stop offset="100%" stopColor="#9C6B0D" />
      </linearGradient>
    </defs>

    {/* Warm golden medallion halo */}
    <circle cx="48" cy="48" r="45" fill="url(#crestGlow)" />

    {/* Crossed golden sabers behind shield */}
    <g stroke="url(#crestSword)" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="20" x2="78" y2="76" strokeWidth="4.2" />
      <line x1="78" y1="20" x2="18" y2="76" strokeWidth="4.2" />
      {/* Hilts */}
      <line x1="16" y1="68" x2="27" y2="79" strokeWidth="3.6" />
      <line x1="80" y1="68" x2="69" y2="79" strokeWidth="3.6" />
      <circle cx="15" cy="79" r="3.4" fill="#F4CF5B" stroke="#5A3A06" strokeWidth="1.2" />
      <circle cx="81" cy="79" r="3.4" fill="#F4CF5B" stroke="#5A3A06" strokeWidth="1.2" />
    </g>

    {/* Subtle golden laurel ring */}
    <path
      d="M 22 66 C 12 52 14 31 28 19 M 74 66 C 84 52 82 31 68 19"
      stroke="#F4CF5B"
      strokeWidth="2.4"
      strokeDasharray="4 4"
      strokeLinecap="round"
      opacity="0.82"
    />

    {/* Royal top crown accent */}
    <path
      d="M 36 16 L 40 8 L 48 13 L 56 8 L 60 16 Z"
      fill="#F4CF5B"
      stroke="#6B4406"
      strokeWidth="1.3"
      strokeLinejoin="round"
    />

    {/* Central Cagliari Rossoblù Quattro Mori Shield */}
    <g transform="translate(18, 18) scale(0.94)">
      <path
        d="M32 2.5 L57.5 9.8 V31.8 C57.5 47.8 46.2 58 32 62.6 C17.8 58 6.5 47.8 6.5 31.8 V9.8 Z"
        fill="#E6B422"
        stroke="#4A2E05"
        strokeWidth="1.6"
      />
      <path d="M32 5 L9 11.5 V31.5 C9 46.2 19.2 55.6 32 60 Z" fill="#B91C2E" />
      <path d="M32 5 L55 11.5 V31.5 C55 46.2 44.8 55.6 32 60 Z" fill="#0B2354" />
      <path
        d="M32 18.5 L44.5 21.8 V32.8 C44.5 40.5 39 45.4 32 48 C25 45.4 19.5 40.5 19.5 32.8 V21.8 Z"
        fill="#FFFFFF"
        stroke="#E0B12B"
        strokeWidth="1.6"
      />
      <rect x="30.1" y="19.5" width="3.8" height="27.2" fill="#C81E2B" />
      <rect x="20.4" y="30.6" width="23.2" height="3.8" fill="#C81E2B" />
      <circle cx="25.6" cy="26.3" r="2.35" fill="#151821" />
      <circle cx="38.4" cy="26.3" r="2.35" fill="#151821" />
      <circle cx="26.2" cy="39" r="2.2" fill="#151821" />
      <circle cx="37.8" cy="39" r="2.2" fill="#151821" />
    </g>
  </svg>
);

/**
 * Panorama stilizzato di Cagliari al tramonto (Castello, Bastione, Torre dell'Elefante & Sella del Diavolo sul Golfo degli Angeli)
 */
export const CagliariSunsetBackdrop: React.FC = () => (
  <div className="cagliari-sunset-backdrop" aria-hidden="true">
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" className="sunset-svg">
      <defs>
        <linearGradient id="cagSkyGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#071324" />
          <stop offset="42%" stopColor="#122B4A" />
          <stop offset="72%" stopColor="#3B3454" />
          <stop offset="88%" stopColor="#B8533D" />
          <stop offset="100%" stopColor="#E69A4C" />
        </linearGradient>
        <radialGradient id="cagSunGlow" cx="50%" cy="68%" r="36%">
          <stop offset="0%" stopColor="#FFE699" stopOpacity="0.95" />
          <stop offset="32%" stopColor="#F59E42" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#F59E42" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cagSeaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#183454" />
          <stop offset="100%" stopColor="#071426" />
        </linearGradient>
      </defs>

      {/* Twilight Mediterranean sky */}
      <rect width="1440" height="900" fill="url(#cagSkyGrad)" />
      {/* Twinkling evening stars above Castello */}
      <g fill="#FFF5D6" opacity="0.65">
        <circle cx="190" cy="110" r="1.4" />
        <circle cx="340" cy="76" r="1.1" />
        <circle cx="520" cy="140" r="1.6" />
        <circle cx="880" cy="95" r="1.5" />
        <circle cx="1090" cy="145" r="1.2" />
        <circle cx="1275" cy="88" r="1.7" />
        <circle cx="715" cy="64" r="1.3" />
      </g>

      {/* Golden sun dipping over Golfo degli Angeli */}
      <rect width="1440" height="900" fill="url(#cagSunGlow)" />
      <circle cx="720" cy="610" r="88" fill="#FFE8A3" opacity="0.88" />

      {/* Far hills silhouette */}
      <path
        d="M 0 650 Q 190 590 380 622 Q 560 648 730 628 Q 920 605 1130 634 Q 1300 650 1440 618 L 1440 720 L 0 720 Z"
        fill="#14233C"
        opacity="0.72"
      />

      {/* Iconic Cagliari skyline: Castello, Torre dell'Elefante, Bastione di Saint Remy & Sella del Diavolo */}
      <path
        d="
          M 0 700
          L 0 645 Q 95 628 190 615
          L 202 615 L 202 552 L 228 552 L 228 608
          L 265 604 L 265 568 L 308 564 L 308 588
          L 338 584 L 338 548 Q 368 532 398 548 L 398 584
          L 442 588 L 442 560 L 478 560 L 478 594
          Q 538 614 610 644
          Q 730 676 885 660
          Q 980 652 1065 604
          Q 1118 574 1152 600
          Q 1188 624 1222 590
          Q 1272 548 1345 625
          Q 1392 658 1440 662
          L 1440 720 L 0 720 Z
        "
        fill="#0A192D"
      />
      {/* Warm golden Bastione arch lights */}
      <g fill="#FCD34D" opacity="0.62">
        <rect x="348" y="562" width="10" height="14" rx="5" />
        <rect x="364" y="560" width="10" height="16" rx="5" />
        <rect x="380" y="562" width="10" height="14" rx="5" />
        <circle cx="215" cy="566" r="2.2" />
        <circle cx="1315" cy="600" r="2.8" />
      </g>

      {/* Golfo degli Angeli sea foreground + golden sunset reflection */}
      <rect x="0" y="692" width="1440" height="208" fill="url(#cagSeaGrad)" />
      <g fill="#FFD68A" opacity="0.42">
        <rect x="640" y="706" width="160" height="4" rx="2" />
        <rect x="665" y="720" width="110" height="3.5" rx="2" />
        <rect x="682" y="736" width="76" height="3" rx="2" />
        <rect x="698" y="754" width="44" height="2.6" rx="2" />
        <rect x="708" y="772" width="24" height="2.2" rx="1" />
      </g>
    </svg>
  </div>
);

