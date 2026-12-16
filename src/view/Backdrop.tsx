import type { Backdrop as Kind } from '../engine/types';

const PINES = [[-10, 250, 70], [40, 230, 60], [300, 220, 80], [340, 250, 60], [250, 240, 50], [90, 255, 45]];

function Pines({ fill, ground }: { fill: string; ground: number }) {
  return (
    <>
      {PINES.map(([x, top, w], i) => <polygon key={i} points={`${x},${ground} ${x + w / 2},${top} ${x + w},${ground}`} fill={fill} />)}
    </>
  );
}

/** Placeholder scene art drawn in the page; a PixelLab pass replaces it. */
export function Backdrop({ kind, dark }: { kind: Kind; dark: boolean }) {
  const glow = dark ? '#3a3046' : '#ffb547';
  const glowOp = dark ? 0.35 : 0.6;
  const ground = 360;
  return (
    <svg className="backdrop" viewBox="0 0 360 480" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <rect width="360" height="480" fill={dark ? '#09070f' : '#100d1a'} />
      <circle cx="292" cy="58" r="20" fill={dark ? '#8f88a0' : '#d9d3e3'} />
      <polygon points={`0,${ground - 40} 60,${ground - 70} 120,${ground - 50} 200,${ground - 80} 280,${ground - 55} 360,${ground - 75} 360,${ground} 0,${ground}`} fill="#0d1410" />
      <Pines fill="#081008" ground={ground + (kind === 'lake' ? -20 : 0)} />
      {kind !== 'lake' && <rect y={ground} width="360" height={480 - ground} fill={kind === 'fire' ? '#1c1a14' : '#151d16'} />}

      {kind === 'lake' && (
        <>
          <rect y={ground - 20} width="360" height={500 - ground} fill="#0c1a28" />
          <rect x="286" y={ground - 12} width="12" height="80" fill="#d9d3e3" opacity="0.12" />
          <rect x="60" y={ground + 30} width="240" height="22" fill="#3a2e22" />
          <rect x="60" y={ground + 52} width="240" height="6" fill="#241b13" />
          {[80, 140, 200, 260].map((x) => <rect key={x} x={x} y={ground + 58} width="8" height="40" fill="#241b13" />)}
          <rect y="440" width="360" height="40" fill="#151d16" />
        </>
      )}

      {kind === 'cabin' && (
        <>
          <polygon points={`60,200 180,120 300,200`} fill="#1f1a26" />
          <rect x="80" y="198" width="200" height={ground - 198} fill="#2d2533" />
          <rect x="104" y="234" width="56" height="44" fill={glow} opacity={glowOp} />
          <rect x="196" y="262" width="50" height={ground - 262} fill="#15111c" />
          <rect x="176" y={ground} width="92" height="10" fill="#3a2e22" />
        </>
      )}

      {kind === 'shed' && (
        <>
          <polygon points={`110,230 180,180 250,230`} fill="#211b1a" />
          <rect x="122" y="228" width="116" height={ground - 228} fill="#352a24" />
          <rect x="160" y="262" width="40" height={ground - 262} fill="#1a1412" />
          <rect x="132" y="244" width="20" height="14" fill={glow} opacity={glowOp * 0.6} />
        </>
      )}

      {kind === 'hall' && (
        <>
          <polygon points={`20,210 180,160 340,210`} fill="#1f1a26" />
          <rect x="34" y="208" width="292" height={ground - 208} fill="#2a2330" />
          {[58, 118, 222, 282].map((x) => <rect key={x} x={x} y="238" width="34" height="32" fill={glow} opacity={glowOp * 0.8} />)}
          <rect x="160" y="262" width="40" height={ground - 262} fill="#15111c" />
        </>
      )}

      {kind === 'fire' && (
        <>
          <circle className="fireglow" cx="180" cy={ground + 30} r="150" fill="#ff7a2f" opacity="0.14" />
          <rect x="132" y={ground + 34} width="96" height="12" rx="6" fill="#3a2414" transform={`rotate(-12 180 ${ground + 40})`} />
          <rect x="132" y={ground + 34} width="96" height="12" rx="6" fill="#2e1c10" transform={`rotate(12 180 ${ground + 40})`} />
          <polygon className="flame" points={`160,${ground + 34} 180,${ground - 30} 200,${ground + 34}`} fill="#ffb547" />
          <polygon className="flame" points={`170,${ground + 34} 182,${ground} 194,${ground + 34}`} fill="#ff7a2f" />
          <rect x="30" y={ground + 70} width="90" height="16" rx="8" fill="#2e2318" />
          <rect x="250" y={ground + 70} width="90" height="16" rx="8" fill="#2e2318" />
        </>
      )}

      {kind === 'woods' && (
        <>
          {[60, 180, 300].map((x) => (
            <g key={x}>
              <rect x={x - 2} y="270" width="4" height="90" fill="#3a2e22" />
              <circle cx={x} cy="262" r="22" fill="#e9e4f0" opacity="0.5" />
              <circle cx={x} cy="262" r="14" fill="#e2384d" opacity="0.5" />
              <circle cx={x} cy="262" r="6" fill="#ffb547" opacity="0.6" />
            </g>
          ))}
        </>
      )}

      {dark && <rect width="360" height="480" fill="#000" opacity="0.35" />}
    </svg>
  );
}
