import { useRef, useEffect, useState, useCallback } from 'react'
import './TreeCanvas.css'

// Tree node configuration
const NODE_RADIUS = 20
const HORIZONTAL_SPACING = 80
const VERTICAL_SPACING = 70
const COLORS = {
  object: '#7b2ff7',
  array: '#00d4ff',
  string: '#a8e6cf',
  number: '#ffd93d',
  boolean: '#ff6b6b',
  null: '#888888',
}

function getValueType(value) {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  return typeof value
}

function getTypeSymbol(type) {
  switch (type) {
    case 'object': return '{}'
    case 'array': return '[]'
    case 'string': return '"'
    case 'number': return '#'
    case 'boolean': return '?'
    case 'null': return '∅'
    default: return '·'
  }
}

// Build tree structure from JSON
function buildTree(data, key = 'root', depth = 0) {
  const type = getValueType(data)
  const node = {
    key,
    type,
    value: data,
    children: [],
    depth,
    x: 0,
    y: 0,
    width: 0,
  }

  if (type === 'object' && data !== null) {
    const entries = Object.entries(data)
    node.children = entries.map(([k, v]) => buildTree(v, k, depth + 1))
  } else if (type === 'array') {
    node.children = data.map((item, index) => buildTree(item, `[${index}]`, depth + 1))
  }

  return node
}

// Calculate tree layout
function calculateLayout(node, offsetX = 0) {
  if (node.children.length === 0) {
    node.width = NODE_RADIUS * 2 + 20
    node.x = offsetX + node.width / 2
    node.y = node.depth * VERTICAL_SPACING + NODE_RADIUS + 30
    return node.width
  }

  let totalWidth = 0
  const childWidths = []

  // Calculate widths of all children first
  for (const child of node.children) {
    const width = calculateLayout(child, offsetX + totalWidth)
    childWidths.push(width)
    totalWidth += width + HORIZONTAL_SPACING
  }

  // Remove last spacing
  totalWidth -= HORIZONTAL_SPACING

  node.width = Math.max(totalWidth, NODE_RADIUS * 2 + 20)
  node.x = offsetX + totalWidth / 2
  node.y = node.depth * VERTICAL_SPACING + NODE_RADIUS + 30

  return node.width
}

// Get all nodes in flat list
function flattenTree(node, nodes = []) {
  nodes.push(node)
  for (const child of node.children) {
    flattenTree(child, nodes)
  }
  return nodes
}

function TreeCanvas({ jsonData }) {
  const canvasRef = useRef(null)
  const containerRef = useRef(null)
  const [tooltip, setTooltip] = useState(null)
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 })
  const [offset, setOffset] = useState({ x: 50, y: 20 })
  const [scale, setScale] = useState(1)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const nodesRef = useRef([])

  // Build and layout tree
  useEffect(() => {
    if (!jsonData) return

    const tree = buildTree(jsonData)
    calculateLayout(tree)
    nodesRef.current = flattenTree(tree)

    // Calculate required canvas size
    let maxX = 0
    let maxY = 0
    for (const node of nodesRef.current) {
      maxX = Math.max(maxX, node.x + NODE_RADIUS + 50)
      maxY = Math.max(maxY, node.y + NODE_RADIUS + 50)
    }

    setDimensions({
      width: Math.max(maxX + 100, containerRef.current?.clientWidth || 800),
      height: Math.max(maxY + 100, containerRef.current?.clientHeight || 600)
    })
  }, [jsonData])

  // Draw the tree
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    const dpr = window.devicePixelRatio || 1

    // Set canvas size with device pixel ratio
    canvas.width = dimensions.width * dpr
    canvas.height = dimensions.height * dpr
    canvas.style.width = dimensions.width + 'px'
    canvas.style.height = dimensions.height + 'px'
    ctx.scale(dpr, dpr)

    // Clear canvas
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)'
    ctx.fillRect(0, 0, dimensions.width, dimensions.height)

    // Apply transformations
    ctx.save()
    ctx.translate(offset.x, offset.y)
    ctx.scale(scale, scale)

    const nodes = nodesRef.current

    // Draw connections first
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)'
    ctx.lineWidth = 2

    for (const node of nodes) {
      for (const child of node.children) {
        ctx.beginPath()
        ctx.moveTo(node.x, node.y + NODE_RADIUS)

        // Draw curved line
        const midY = (node.y + child.y) / 2
        ctx.bezierCurveTo(
          node.x, midY,
          child.x, midY,
          child.x, child.y - NODE_RADIUS
        )
        ctx.stroke()
      }
    }

    // Draw nodes
    for (const node of nodes) {
      const color = COLORS[node.type] || COLORS.object

      // Node glow
      const gradient = ctx.createRadialGradient(
        node.x, node.y, 0,
        node.x, node.y, NODE_RADIUS * 1.5
      )
      gradient.addColorStop(0, color + '40')
      gradient.addColorStop(1, 'transparent')
      ctx.fillStyle = gradient
      ctx.beginPath()
      ctx.arc(node.x, node.y, NODE_RADIUS * 1.5, 0, Math.PI * 2)
      ctx.fill()

      // Node circle
      ctx.beginPath()
      ctx.arc(node.x, node.y, NODE_RADIUS, 0, Math.PI * 2)
      ctx.fillStyle = color
      ctx.fill()

      // Node border
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)'
      ctx.lineWidth = 2
      ctx.stroke()

      // Type symbol
      ctx.fillStyle = 'white'
      ctx.font = 'bold 14px Monaco, monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(getTypeSymbol(node.type), node.x, node.y)
    }

    ctx.restore()
  }, [jsonData, dimensions, offset, scale])

  // Handle mouse move for tooltips
  const handleMouseMove = useCallback((e) => {
    const canvas = canvasRef.current
    if (!canvas) return

    const rect = canvas.getBoundingClientRect()
    const x = (e.clientX - rect.left - offset.x) / scale
    const y = (e.clientY - rect.top - offset.y) / scale

    let hoveredNode = null
    for (const node of nodesRef.current) {
      const dist = Math.sqrt((x - node.x) ** 2 + (y - node.y) ** 2)
      if (dist <= NODE_RADIUS) {
        hoveredNode = node
        break
      }
    }

    if (hoveredNode) {
      let valueDisplay = ''
      if (hoveredNode.type === 'object') {
        valueDisplay = `{ ${Object.keys(hoveredNode.value).length} keys }`
      } else if (hoveredNode.type === 'array') {
        valueDisplay = `[ ${hoveredNode.value.length} items ]`
      } else if (hoveredNode.type === 'string') {
        valueDisplay = `"${hoveredNode.value.length > 20 ? hoveredNode.value.slice(0, 20) + '...' : hoveredNode.value}"`
      } else {
        valueDisplay = String(hoveredNode.value)
      }

      setTooltip({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top - 45,
        key: hoveredNode.key,
        type: hoveredNode.type,
        value: valueDisplay
      })
      canvas.style.cursor = 'pointer'
    } else {
      setTooltip(null)
      canvas.style.cursor = isDragging ? 'grabbing' : 'grab'
    }
  }, [offset, scale, isDragging])

  // Handle mouse down for dragging
  const handleMouseDown = (e) => {
    setIsDragging(true)
    setDragStart({ x: e.clientX - offset.x, y: e.clientY - offset.y })
    canvasRef.current.style.cursor = 'grabbing'
  }

  // Handle mouse up
  const handleMouseUp = () => {
    setIsDragging(false)
    canvasRef.current.style.cursor = 'grab'
  }

  // Handle dragging
  const handleDrag = (e) => {
    if (!isDragging) return
    setOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y
    })
  }

  // Handle zoom
  const handleWheel = (e) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? 0.9 : 1.1
    setScale(prev => Math.min(Math.max(prev * delta, 0.3), 3))
  }

  // Reset view
  const handleReset = () => {
    setOffset({ x: 50, y: 20 })
    setScale(1)
  }

  return (
    <div className="tree-canvas-container" ref={containerRef}>
      <div className="canvas-controls">
        <button onClick={() => setScale(s => Math.min(s * 1.2, 3))} title="Zoom In">
          🔍+
        </button>
        <button onClick={() => setScale(s => Math.max(s * 0.8, 0.3))} title="Zoom Out">
          🔍-
        </button>
        <button onClick={handleReset} title="Reset View">
          🎯
        </button>
        <span className="zoom-level">{Math.round(scale * 100)}%</span>
      </div>
      <div className="canvas-wrapper">
        <canvas
          ref={canvasRef}
          onMouseMove={(e) => { handleMouseMove(e); handleDrag(e); }}
          onMouseDown={handleMouseDown}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => { handleMouseUp(); setTooltip(null); }}
          onWheel={handleWheel}
        />
        {tooltip && (
          <div
            className="tooltip"
            style={{
              left: tooltip.x,
              top: tooltip.y,
            }}
          >
            <div className="tooltip-key">{tooltip.key}</div>
            <div className="tooltip-type" style={{ color: COLORS[tooltip.type] }}>
              {tooltip.type}
            </div>
            <div className="tooltip-value">{tooltip.value}</div>
          </div>
        )}
      </div>
      <div className="canvas-legend">
        {Object.entries(COLORS).map(([type, color]) => (
          <div key={type} className="legend-item">
            <span className="legend-color" style={{ backgroundColor: color }}></span>
            <span>{type}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

export default TreeCanvas
