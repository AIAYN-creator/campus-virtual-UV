import { useEffect, useState } from 'react'
import {
  CAMPUS_BUILDINGS,
  getCampusBuildingById,
  type CampusBuilding,
} from '../data/campusBuildings'
import { BURJASSOT_CAMPUS } from '../data/campusConfig'
import { useCampusStore } from '../state/useCampusStore'
import {
  anchorToXZ,
  BUILDING_CATEGORY_META,
  BURJASSOT_MAP_BOUNDS,
  formatDistanceAndCompass,
  worldToMapNormalized,
  yawToMapRotationDeg,
} from './mapProjection'

const MAP_SVG_SIZE = 600
const MAP_PAD = 42
const MAP_DRAW_SPAN = MAP_SVG_SIZE - MAP_PAD * 2

interface LabelPlacement {
  readonly dx: number
  readonly dy: number
  readonly anchor: 'start' | 'middle' | 'end'
}

const DEFAULT_LABEL_PLACEMENT: LabelPlacement = {
  dx: 0,
  dy: -14,
  anchor: 'middle',
}

const BUILDING_LABEL_PLACEMENTS: Readonly<Record<string, LabelPlacement>> = {
  'hivernacles-biblioteca': { dx: -12, dy: -12, anchor: 'end' },
  'biblioteca-eduard-bosca': { dx: -12, dy: 4, anchor: 'end' },
  'aulario-interfacultativo': { dx: 0, dy: -14, anchor: 'middle' },
  'fac-farmacia': { dx: 12, dy: 4, anchor: 'start' },
  'cafeteria-campus': { dx: 12, dy: 4, anchor: 'start' },
  'fac-matematiques': { dx: -12, dy: -10, anchor: 'end' },
  'fac-biologia': { dx: -12, dy: 14, anchor: 'end' },
  'fac-fisica': { dx: 12, dy: -10, anchor: 'start' },
  'fac-quimica': { dx: 12, dy: 4, anchor: 'start' },
}

function toMapSvg(normalized: number): number {
  return MAP_PAD + normalized * MAP_DRAW_SPAN
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  )
}

export function CampusMapModal() {
  const isMapOpen = useCampusStore((s) => s.isMapOpen)
  const playerPosition = useCampusStore((s) => s.playerPosition)
  const playerYaw = useCampusStore((s) => s.playerYaw)
  const selectedDestinationId = useCampusStore((s) => s.selectedDestinationId)
  const toggleMap = useCampusStore((s) => s.toggleMap)
  const setSelectedDestinationId = useCampusStore((s) => s.setSelectedDestinationId)

  const [hoveredBuildingId, setHoveredBuildingId] = useState<string | null>(null)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableTarget(event.target)) return
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return

      if (event.code === 'KeyM' || event.key.toLowerCase() === 'm') {
        event.preventDefault()
        useCampusStore.getState().toggleMap()
        return
      }

      if (event.code === 'Escape' && useCampusStore.getState().isMapOpen) {
        event.preventDefault()
        useCampusStore.getState().toggleMap()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    if (
      isMapOpen &&
      typeof document !== 'undefined' &&
      document.pointerLockElement
    ) {
      document.exitPointerLock?.()
    }
  }, [isMapOpen])

  if (!isMapOpen) return null

  const playerXZ = anchorToXZ(playerPosition)
  const playerNorm = worldToMapNormalized(playerXZ, BURJASSOT_MAP_BOUNDS)
  const playerSvgX = toMapSvg(playerNorm.x)
  const playerSvgY = toMapSvg(playerNorm.y)
  const playerRotDeg = yawToMapRotationDeg(playerYaw)

  const destBuilding: CampusBuilding | undefined = selectedDestinationId
    ? getCampusBuildingById(selectedDestinationId)
    : undefined
  const destXZ = destBuilding ? anchorToXZ(destBuilding.anchor) : null
  const destNorm = destXZ
    ? worldToMapNormalized(destXZ, BURJASSOT_MAP_BOUNDS)
    : null
  const destSvgX = destNorm ? toMapSvg(destNorm.x) : null
  const destSvgY = destNorm ? toMapSvg(destNorm.y) : null
  const destDistanceLabel = destXZ
    ? formatDistanceAndCompass(playerXZ, destXZ)
    : null

  const hoveredBuilding: CampusBuilding | undefined =
    hoveredBuildingId && hoveredBuildingId !== selectedDestinationId
      ? getCampusBuildingById(hoveredBuildingId)
      : undefined
  const hoveredXZ = hoveredBuilding ? anchorToXZ(hoveredBuilding.anchor) : null
  const hoveredNorm = hoveredXZ
    ? worldToMapNormalized(hoveredXZ, BURJASSOT_MAP_BOUNDS)
    : null

  const activeBuildingId = hoveredBuildingId ?? selectedDestinationId
  const activeBuilding = hoveredBuilding ?? destBuilding
  const activeXZ = activeBuilding ? anchorToXZ(activeBuilding.anchor) : null

  const handleToggleDestination = (buildingId: string) => {
    setSelectedDestinationId(
      selectedDestinationId === buildingId ? null : buildingId,
    )
  }

  const worldSpanMeters = BURJASSOT_MAP_BOUNDS.maxX - BURJASSOT_MAP_BOUNDS.minX
  const scale100mPx = (100 / worldSpanMeters) * MAP_DRAW_SPAN

  const routeMidX =
    destSvgX !== null ? (playerSvgX + destSvgX) / 2 : null
  const routeMidY =
    destSvgY !== null ? (playerSvgY + destSvgY) / 2 : null
  const routeSvgDist =
    destSvgX !== null && destSvgY !== null
      ? Math.hypot(destSvgX - playerSvgX, destSvgY - playerSvgY)
      : 0

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Mapa interactivo de ${BURJASSOT_CAMPUS.name}`}
      onClick={toggleMap}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        backgroundColor: 'rgba(2, 6, 23, 0.84)',
        backdropFilter: 'blur(10px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        pointerEvents: 'auto',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(1180px, 100%)',
          height: 'min(760px, 100%)',
          backgroundColor: '#0f172a',
          border: '1px solid rgba(148, 163, 184, 0.24)',
          borderRadius: 16,
          boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
          color: '#f8fafc',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            padding: '14px 20px',
            borderBottom: '1px solid rgba(148, 163, 184, 0.16)',
            backgroundColor: 'rgba(15, 23, 42, 0.95)',
          }}
        >
          <div>
            <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>
              Mapa del {BURJASSOT_CAMPUS.name}
            </h2>
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
              Posición actual: X {Math.round(playerXZ[0])} m · Z {Math.round(playerXZ[1])} m
              {!playerNorm.inBounds ? ' (fuera del perímetro principal)' : ''}
              {destBuilding && destDistanceLabel
                ? ` · Ruta activa: ${destBuilding.shortName} (${destDistanceLabel})`
                : activeBuilding && activeXZ
                  ? ` · Vista previa: ${activeBuilding.shortName} (${formatDistanceAndCompass(
                      playerXZ,
                      activeXZ,
                    )})`
                  : ''}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {destBuilding && (
              <button
                type="button"
                onClick={() => setSelectedDestinationId(null)}
                style={{
                  cursor: 'pointer',
                  padding: '6px 12px',
                  borderRadius: 8,
                  border: '1px solid rgba(251, 191, 36, 0.55)',
                  backgroundColor: 'rgba(251, 191, 36, 0.16)',
                  color: '#fef08a',
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Cancelar ruta
              </button>
            )}

            <button
              type="button"
              onClick={toggleMap}
              style={{
                cursor: 'pointer',
                padding: '6px 12px',
                borderRadius: 8,
                border: '1px solid rgba(148, 163, 184, 0.3)',
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                color: '#f8fafc',
                fontSize: 12,
                fontWeight: 600,
              }}
            >
              Cerrar [Esc]
            </button>
          </div>
        </header>

        {/* Body: Interactive map + Building cards */}
        <div
          style={{
            flex: 1,
            minHeight: 0,
            display: 'grid',
            gridTemplateColumns: 'minmax(320px, 1.15fr) minmax(300px, 0.85fr)',
          }}
        >
          {/* Left: Interactive SVG Map + Legend */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              padding: 16,
              borderRight: '1px solid rgba(148, 163, 184, 0.16)',
              minHeight: 0,
            }}
          >
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#0b1220',
                borderRadius: 12,
                border: '1px solid rgba(148, 163, 184, 0.18)',
                padding: 8,
              }}
            >
              <svg
                viewBox={`0 0 ${MAP_SVG_SIZE} ${MAP_SVG_SIZE}`}
                style={{ width: '100%', height: '100%', maxHeight: '100%' }}
                role="img"
                aria-label="Plano interactivo del Campus de Burjassot-Paterna"
              >
                {/* 100 m grid */}
                {[0, 1, 2, 3, 4, 5, 6].map((step) => {
                  const pos = toMapSvg(step / 6)
                  return (
                    <g key={step} opacity={step === 0 || step === 6 ? 0.35 : 0.14}>
                      <line
                        x1={MAP_PAD}
                        y1={pos}
                        x2={MAP_SVG_SIZE - MAP_PAD}
                        y2={pos}
                        stroke="#94a3b8"
                        strokeWidth={1}
                      />
                      <line
                        x1={pos}
                        y1={MAP_PAD}
                        x2={pos}
                        y2={MAP_SVG_SIZE - MAP_PAD}
                        stroke="#94a3b8"
                        strokeWidth={1}
                      />
                    </g>
                  )
                })}

                {/* Compass labels */}
                <text
                  x={MAP_SVG_SIZE / 2}
                  y={24}
                  textAnchor="middle"
                  fontSize={13}
                  fontWeight={700}
                  fill="#fbbf24"
                >
                  N (Norte)
                </text>
                <text
                  x={MAP_SVG_SIZE / 2}
                  y={MAP_SVG_SIZE - 14}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={600}
                  fill="#94a3b8"
                >
                  S (Sur)
                </text>
                <text
                  x={20}
                  y={MAP_SVG_SIZE / 2 + 4}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={600}
                  fill="#94a3b8"
                >
                  O
                </text>
                <text
                  x={MAP_SVG_SIZE - 20}
                  y={MAP_SVG_SIZE / 2 + 4}
                  textAnchor="middle"
                  fontSize={12}
                  fontWeight={600}
                  fill="#94a3b8"
                >
                  E
                </text>

                {/* Hover preview dashed line when hovering a non-selected building */}
                {hoveredNorm && (
                  <line
                    x1={playerSvgX}
                    y1={playerSvgY}
                    x2={toMapSvg(hoveredNorm.x)}
                    y2={toMapSvg(hoveredNorm.y)}
                    stroke="#38bdf8"
                    strokeWidth={1.6}
                    strokeDasharray="4 4"
                    opacity={0.48}
                  />
                )}

                {/* Active wayfinding dashed guide line + live distance label */}
                {destSvgX !== null && destSvgY !== null && destDistanceLabel && (
                  <g>
                    <line
                      x1={playerSvgX}
                      y1={playerSvgY}
                      x2={destSvgX}
                      y2={destSvgY}
                      stroke="#fbbf24"
                      strokeWidth={2.6}
                      strokeDasharray="7 5"
                      opacity={0.95}
                    />
                    {routeMidX !== null && routeMidY !== null && routeSvgDist >= 26 && (
                      <g transform={`translate(${routeMidX}, ${routeMidY})`}>
                        <rect
                          x={-34}
                          y={-10}
                          width={68}
                          height={20}
                          rx={999}
                          fill="rgba(11, 18, 32, 0.92)"
                          stroke="#fbbf24"
                          strokeWidth={1.2}
                        />
                        <text
                          x={0}
                          y={3.5}
                          textAnchor="middle"
                          fontSize={10.5}
                          fontWeight={700}
                          fill="#fef08a"
                        >
                          {destDistanceLabel}
                        </text>
                      </g>
                    )}
                  </g>
                )}

                {/* Building pins */}
                {CAMPUS_BUILDINGS.map((building) => {
                  const xz = anchorToXZ(building.anchor)
                  const norm = worldToMapNormalized(xz, BURJASSOT_MAP_BOUNDS)
                  const cx = toMapSvg(norm.x)
                  const cy = toMapSvg(norm.y)
                  const meta = BUILDING_CATEGORY_META[building.category]
                  const isDestination = building.id === selectedDestinationId
                  const isActive = building.id === activeBuildingId
                  const placement =
                    BUILDING_LABEL_PLACEMENTS[building.id] ?? DEFAULT_LABEL_PLACEMENT

                  return (
                    <g
                      key={building.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleToggleDestination(building.id)}
                      onMouseEnter={() => setHoveredBuildingId(building.id)}
                      onMouseLeave={() =>
                        setHoveredBuildingId((prev) =>
                          prev === building.id ? null : prev,
                        )
                      }
                    >
                      {isDestination && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={19}
                          fill="rgba(251, 191, 36, 0.14)"
                          stroke="#fbbf24"
                          strokeWidth={2}
                          strokeDasharray="4 3"
                        />
                      )}
                      {isActive && (
                        <circle
                          cx={cx}
                          cy={cy}
                          r={13.5}
                          fill="rgba(248, 250, 252, 0.14)"
                          stroke={isDestination ? '#fef08a' : '#f8fafc'}
                          strokeWidth={1.5}
                        />
                      )}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isActive || isDestination ? 9 : 7}
                        fill={meta.color}
                        stroke={isDestination ? '#fef08a' : '#f8fafc'}
                        strokeWidth={isActive || isDestination ? 2.2 : 1.5}
                      />
                      <text
                        x={cx + placement.dx}
                        y={cy + placement.dy}
                        textAnchor={placement.anchor}
                        fontSize={isActive || isDestination ? 12 : 11}
                        fontWeight={isActive || isDestination ? 700 : 600}
                        fill={
                          isDestination ? '#fef08a' : isActive ? '#f8fafc' : '#cbd5e1'
                        }
                        style={{
                          paintOrder: 'stroke',
                          stroke: '#0b1220',
                          strokeWidth: 4,
                          strokeLinejoin: 'round',
                        }}
                      >
                        {building.shortName}
                      </text>
                      <title>
                        {building.name} · {formatDistanceAndCompass(playerXZ, xz)}
                      </title>
                    </g>
                  )
                })}

                {/* Live directional player arrow */}
                <g>
                  <g
                    transform={`translate(${playerSvgX}, ${playerSvgY}) rotate(${playerRotDeg})`}
                  >
                    <circle cx={0} cy={0} r={14} fill="rgba(56, 189, 248, 0.24)" />
                    <polygon
                      points="0,-10.5 7.5,8 0,4 -7.5,8"
                      fill="#38bdf8"
                      stroke="#f8fafc"
                      strokeWidth={1.8}
                      strokeLinejoin="round"
                    />
                  </g>
                  <text
                    x={playerSvgX + 13}
                    y={playerSvgY + 4}
                    fontSize={12}
                    fontWeight={700}
                    fill="#38bdf8"
                    style={{
                      paintOrder: 'stroke',
                      stroke: '#0b1220',
                      strokeWidth: 4,
                    }}
                  >
                    Tú
                  </text>
                </g>

                {/* 100 m scale bar */}
                <g transform={`translate(${MAP_PAD + 10}, ${MAP_SVG_SIZE - MAP_PAD - 16})`}>
                  <line
                    x1={0}
                    y1={0}
                    x2={scale100mPx}
                    y2={0}
                    stroke="#cbd5e1"
                    strokeWidth={2}
                  />
                  <line x1={0} y1={-4} x2={0} y2={4} stroke="#cbd5e1" strokeWidth={2} />
                  <line
                    x1={scale100mPx}
                    y1={-4}
                    x2={scale100mPx}
                    y2={4}
                    stroke="#cbd5e1"
                    strokeWidth={2}
                  />
                  <text
                    x={scale100mPx / 2}
                    y={-6}
                    textAnchor="middle"
                    fontSize={10}
                    fill="#cbd5e1"
                  >
                    100 m
                  </text>
                </g>
              </svg>
            </div>

            {/* Legend */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '10px 16px',
                marginTop: 12,
                padding: '8px 12px',
                borderRadius: 10,
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                border: '1px solid rgba(148, 163, 184, 0.16)',
                fontSize: 12,
              }}
            >
              {Object.values(BUILDING_CATEGORY_META).map((meta) => (
                <span
                  key={meta.label}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      backgroundColor: meta.color,
                      border: '1px solid #f8fafc',
                      display: 'inline-block',
                    }}
                  />
                  <span>{meta.label}</span>
                </span>
              ))}
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    width: 10,
                    height: 10,
                    borderRadius: '50%',
                    backgroundColor: '#38bdf8',
                    border: '1.5px solid #f8fafc',
                    display: 'inline-block',
                  }}
                />
                <span>Tu posición</span>
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <span
                  style={{
                    width: 14,
                    height: 0,
                    borderTop: '2px dashed #fbbf24',
                    display: 'inline-block',
                  }}
                />
                <span>Ruta activa</span>
              </span>
            </div>
          </div>

          {/* Right: Building Cards */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              minHeight: 0,
              padding: 16,
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                fontSize: 13,
                fontWeight: 600,
                color: '#cbd5e1',
                marginBottom: 10,
              }}
            >
              <span>Edificios del campus ({CAMPUS_BUILDINGS.length})</span>
              {destBuilding && (
                <span style={{ fontSize: 11, color: '#fbbf24' }}>
                  Destino: {destBuilding.shortName}
                </span>
              )}
            </div>

            <div
              style={{
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                paddingRight: 4,
              }}
            >
              {CAMPUS_BUILDINGS.map((building) => {
                const xz = anchorToXZ(building.anchor)
                const meta = BUILDING_CATEGORY_META[building.category]
                const isDestination = building.id === selectedDestinationId
                const isActive = building.id === activeBuildingId

                return (
                  <div
                    key={building.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => handleToggleDestination(building.id)}
                    onKeyDown={(e) => {
                      if (
                        e.target === e.currentTarget &&
                        (e.key === 'Enter' || e.key === ' ')
                      ) {
                        e.preventDefault()
                        handleToggleDestination(building.id)
                      }
                    }}
                    onMouseEnter={() => setHoveredBuildingId(building.id)}
                    onMouseLeave={() =>
                      setHoveredBuildingId((prev) =>
                        prev === building.id ? null : prev,
                      )
                    }
                    aria-pressed={isDestination}
                    style={{
                      textAlign: 'left',
                      cursor: 'pointer',
                      padding: 12,
                      borderRadius: 10,
                      border: isDestination
                        ? '1px solid #fbbf24'
                        : isActive
                          ? `1px solid ${meta.color}`
                          : '1px solid rgba(148, 163, 184, 0.18)',
                      backgroundColor: isDestination
                        ? 'rgba(251, 191, 36, 0.1)'
                        : isActive
                          ? 'rgba(30, 41, 59, 0.95)'
                          : 'rgba(15, 23, 42, 0.72)',
                      color: '#f8fafc',
                      transition: 'border-color 120ms ease, background-color 120ms ease',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        marginBottom: 4,
                      }}
                    >
                      <span
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: 0.4,
                          padding: '2px 7px',
                          borderRadius: 999,
                          backgroundColor: `${meta.color}26`,
                          border: `1px solid ${meta.color}`,
                          color: '#f8fafc',
                        }}
                      >
                        {building.category}
                      </span>

                      <span style={{ fontSize: 11, color: '#38bdf8', fontWeight: 600 }}>
                        {formatDistanceAndCompass(playerXZ, xz)}
                      </span>
                    </div>

                    <div style={{ fontSize: 14, fontWeight: 700 }}>
                      {building.shortName}
                    </div>
                    <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 1 }}>
                      {building.name}
                    </div>
                    <p
                      style={{
                        margin: '6px 0 0',
                        fontSize: 12,
                        lineHeight: 1.45,
                        color: '#e2e8f0',
                      }}
                    >
                      {building.description}
                    </p>
                    <p
                      style={{
                        margin: '6px 0 0',
                        fontSize: 11,
                        lineHeight: 1.4,
                        fontStyle: 'italic',
                        color: '#fbbf24',
                      }}
                    >
                      “{building.lore}”
                    </p>

                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'flex-end',
                        marginTop: 8,
                      }}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedDestinationId(isDestination ? null : building.id)
                        }}
                        style={{
                          cursor: 'pointer',
                          padding: '4px 10px',
                          borderRadius: 6,
                          border: isDestination
                            ? '1px solid rgba(251, 191, 36, 0.7)'
                            : '1px solid rgba(56, 189, 248, 0.45)',
                          backgroundColor: isDestination
                            ? 'rgba(251, 191, 36, 0.2)'
                            : 'rgba(56, 189, 248, 0.16)',
                          color: isDestination ? '#fef08a' : '#e0f2fe',
                          fontSize: 11,
                          fontWeight: 700,
                        }}
                      >
                        {isDestination ? 'Cancelar ruta' : 'Marcar ruta'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
