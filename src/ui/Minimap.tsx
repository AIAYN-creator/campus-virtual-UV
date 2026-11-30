import { CAMPUS_BUILDINGS } from '../data/campusBuildings'
import { useCampusStore } from '../state/useCampusStore'
import {
  anchorToXZ,
  BUILDING_CATEGORY_META,
  distanceMeters2D,
  formatDistanceAndCompass,
  worldToMapNormalized,
} from './mapProjection'

const MINIMAP_SIZE = 160
const MINIMAP_PAD = 16
const MINIMAP_SPAN = MINIMAP_SIZE - MINIMAP_PAD * 2

function toSvgCoord(normalized: number): number {
  return MINIMAP_PAD + normalized * MINIMAP_SPAN
}

export function Minimap() {
  const playerPosition = useCampusStore((s) => s.playerPosition)
  const isMapOpen = useCampusStore((s) => s.isMapOpen)
  const toggleMap = useCampusStore((s) => s.toggleMap)

  const playerXZ = anchorToXZ(playerPosition)
  const playerNorm = worldToMapNormalized(playerXZ)
  const playerSvgX = toSvgCoord(playerNorm.x)
  const playerSvgY = toSvgCoord(playerNorm.y)

  let nearestName = ''
  let nearestDist = Number.POSITIVE_INFINITY
  for (const building of CAMPUS_BUILDINGS) {
    const dist = distanceMeters2D(playerXZ, anchorToXZ(building.anchor))
    if (dist < nearestDist) {
      nearestDist = dist
      nearestName = building.shortName
    }
  }

  return (
    <aside
      aria-label="Minimapa del campus"
      style={{
        position: 'fixed',
        bottom: 16,
        right: 16,
        width: 184,
        padding: 12,
        borderRadius: 12,
        backgroundColor: 'rgba(11, 18, 32, 0.82)',
        border: '1px solid rgba(248, 250, 252, 0.16)',
        color: '#f8fafc',
        pointerEvents: 'auto',
        backdropFilter: 'blur(8px)',
        boxShadow: '0 10px 25px rgba(0, 0, 0, 0.35)',
        zIndex: 20,
      }}
    >
      <div
        onClick={toggleMap}
        title="Haz clic para abrir el mapa completo (M)"
        style={{
          cursor: 'pointer',
          borderRadius: 8,
          overflow: 'hidden',
          backgroundColor: 'rgba(15, 23, 42, 0.9)',
          border: '1px solid rgba(148, 163, 184, 0.22)',
        }}
      >
        <svg
          width={MINIMAP_SIZE}
          height={MINIMAP_SIZE}
          viewBox={`0 0 ${MINIMAP_SIZE} ${MINIMAP_SIZE}`}
          style={{ display: 'block', width: '100%', height: 'auto' }}
          role="img"
          aria-label="Posición del jugador y edificios en el minimapa"
        >
          {/* Subtle campus grid */}
          {[0.25, 0.5, 0.75].map((t) => {
            const pos = toSvgCoord(t)
            return (
              <g key={t} opacity={0.18}>
                <line
                  x1={MINIMAP_PAD}
                  y1={pos}
                  x2={MINIMAP_SIZE - MINIMAP_PAD}
                  y2={pos}
                  stroke="#94a3b8"
                  strokeWidth={1}
                />
                <line
                  x1={pos}
                  y1={MINIMAP_PAD}
                  x2={pos}
                  y2={MINIMAP_SIZE - MINIMAP_PAD}
                  stroke="#94a3b8"
                  strokeWidth={1}
                />
              </g>
            )
          })}

          <rect
            x={MINIMAP_PAD}
            y={MINIMAP_PAD}
            width={MINIMAP_SPAN}
            height={MINIMAP_SPAN}
            fill="none"
            stroke="rgba(148, 163, 184, 0.28)"
            strokeWidth={1}
            rx={4}
          />

          {/* Campus cardinal orientation labels */}
          <text
            x={MINIMAP_SIZE / 2}
            y={11}
            textAnchor="middle"
            fontSize={9}
            fontWeight={700}
            fill="#fbbf24"
          >
            N
          </text>
          <text
            x={MINIMAP_SIZE / 2}
            y={MINIMAP_SIZE - 4}
            textAnchor="middle"
            fontSize={9}
            fontWeight={600}
            fill="#94a3b8"
          >
            S
          </text>
          <text
            x={7}
            y={MINIMAP_SIZE / 2 + 3}
            textAnchor="middle"
            fontSize={9}
            fontWeight={600}
            fill="#94a3b8"
          >
            O
          </text>
          <text
            x={MINIMAP_SIZE - 7}
            y={MINIMAP_SIZE / 2 + 3}
            textAnchor="middle"
            fontSize={9}
            fontWeight={600}
            fill="#94a3b8"
          >
            E
          </text>

          {/* Building markers */}
          {CAMPUS_BUILDINGS.map((building) => {
            const xz = anchorToXZ(building.anchor)
            const norm = worldToMapNormalized(xz)
            const cx = toSvgCoord(norm.x)
            const cy = toSvgCoord(norm.y)
            const meta = BUILDING_CATEGORY_META[building.category]
            return (
              <circle
                key={building.id}
                cx={cx}
                cy={cy}
                r={4}
                fill={meta.color}
                stroke="#0b1220"
                strokeWidth={1.25}
              >
                <title>
                  {building.shortName} ({formatDistanceAndCompass(playerXZ, xz)})
                </title>
              </circle>
            )
          })}

          {/* Live player marker */}
          <circle
            cx={playerSvgX}
            cy={playerSvgY}
            r={8}
            fill="rgba(56, 189, 248, 0.28)"
          />
          <circle
            cx={playerSvgX}
            cy={playerSvgY}
            r={4.2}
            fill="#38bdf8"
            stroke="#f8fafc"
            strokeWidth={1.6}
          >
            <title>Tu posición</title>
          </circle>
        </svg>
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          marginTop: 8,
        }}
      >
        <div
          style={{
            fontSize: 11,
            color: '#cbd5e1',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
          title={nearestName ? `Más cercano: ${nearestName}` : undefined}
        >
          {nearestName ? `Cerca: ${nearestName}` : 'Campus'}
        </div>

        <button
          type="button"
          onClick={toggleMap}
          aria-expanded={isMapOpen}
          style={{
            cursor: 'pointer',
            flexShrink: 0,
            padding: '4px 8px',
            borderRadius: 6,
            border: '1px solid rgba(56, 189, 248, 0.45)',
            backgroundColor: isMapOpen ? '#0284c7' : 'rgba(56, 189, 248, 0.16)',
            color: '#f8fafc',
            fontSize: 11,
            fontWeight: 600,
          }}
        >
          [M] Mapa
        </button>
      </div>
    </aside>
  )
}
