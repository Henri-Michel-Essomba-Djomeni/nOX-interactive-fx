import './style.css'

const canvas = document.createElement('canvas')
document.body.appendChild(canvas)

const ctx = canvas.getContext('2d')

if (!ctx) {
  throw new Error('Impossible d’obtenir le contexte 2D du Canvas.')
}

interface Point {
  x: number
  y: number
}

interface Leg {
  hip: Point
  knee: Point
  foot: Point
  target: Point

  upperLength: number
  lowerLength: number

  side: number
  bodyIndex: number

  planted: boolean
  stepping: boolean
  progress: number

  startX: number
  startY: number

  targetX: number
  targetY: number
}

const mouse: Point = {
  x: window.innerWidth / 2,
  y: window.innerHeight / 2,
}

const gecko = {
  x: window.innerWidth / 2,
  y: window.innerHeight / 2,
  angle: 0,
  speed: 0,
}

const segments: Point[] = []

const segmentCount = 12
const segmentLength = 18

for (let i = 0; i < segmentCount; i++) {
  segments.push({
    x: gecko.x - i * segmentLength,
    y: gecko.y,
  })
}

/*
 * =========================
 * TÊTE
 * =========================
 *
 * L'angle de la tête est distinct de l'angle
 * du corps : il réagit plus vite au curseur,
 * ce qui donne l'impression que la tête
 * "anticipe" le mouvement avant le reste.
 */

let headAngle = 0

/*
 * =========================
 * QUEUE
 * =========================
 */

const tailCount = 10
const tailSegmentLength = 14

const tail: Point[] = []

for (let i = 0; i < tailCount; i++) {
  tail.push({
    x: segments[segments.length - 1].x - i * tailSegmentLength,
    y: segments[segments.length - 1].y,
  })
}

const legs: Leg[] = [
  {
    hip: { x: 0, y: 0 },
    knee: { x: 0, y: 0 },
    foot: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
    upperLength: 25,
    lowerLength: 25,
    side: 1,
    bodyIndex: 2,
    planted: false,
    stepping: false,
    progress: 1,
    startX: 0,
    startY: 0,
    targetX: 0,
    targetY: 0,
  },
  {
    hip: { x: 0, y: 0 },
    knee: { x: 0, y: 0 },
    foot: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
    upperLength: 25,
    lowerLength: 25,
    side: -1,
    bodyIndex: 2,
    planted: false,
    stepping: false,
    progress: 1,
    startX: 0,
    startY: 0,
    targetX: 0,
    targetY: 0,
  },
  {
    hip: { x: 0, y: 0 },
    knee: { x: 0, y: 0 },
    foot: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
    upperLength: 28,
    lowerLength: 28,
    side: 1,
    bodyIndex: 7,
    planted: false,
    stepping: false,
    progress: 1,
    startX: 0,
    startY: 0,
    targetX: 0,
    targetY: 0,
  },
  {
    hip: { x: 0, y: 0 },
    knee: { x: 0, y: 0 },
    foot: { x: 0, y: 0 },
    target: { x: 0, y: 0 },
    upperLength: 28,
    lowerLength: 28,
    side: -1,
    bodyIndex: 7,
    planted: false,
    stepping: false,
    progress: 1,
    startX: 0,
    startY: 0,
    targetX: 0,
    targetY: 0,
  },
]

function resizeCanvas() {
  canvas.width = window.innerWidth
  canvas.height = window.innerHeight
}

window.addEventListener('resize', resizeCanvas)

window.addEventListener('mousemove', (event) => {
  mouse.x = event.clientX
  mouse.y = event.clientY
})

function distance(a: Point, b: Point) {
  const dx = b.x - a.x
  const dy = b.y - a.y

  return Math.sqrt(dx * dx + dy * dy)
}

function normalizeAngle(angle: number) {
  let result = angle

  while (result > Math.PI) {
    result -= Math.PI * 2
  }

  while (result < -Math.PI) {
    result += Math.PI * 2
  }

  return result
}

function updateGecko() {
  const dx = mouse.x - gecko.x
  const dy = mouse.y - gecko.y

  const d = Math.sqrt(dx * dx + dy * dy)

  if (d > 10) {
    const nx = dx / d
    const ny = dy / d

    gecko.speed += 0.05
    gecko.speed = Math.min(gecko.speed, 2.5)

    gecko.x += nx * gecko.speed
    gecko.y += ny * gecko.speed

    const targetAngle = Math.atan2(dy, dx)

    const difference = normalizeAngle(targetAngle - gecko.angle)

    gecko.angle += difference * 0.08
  } else {
    gecko.speed *= 0.85
  }
}

function updateSkeleton() {
  segments[0].x += (gecko.x - segments[0].x) * 0.35
  segments[0].y += (gecko.y - segments[0].y) * 0.35

  for (let i = 1; i < segments.length; i++) {
    const previous = segments[i - 1]
    const current = segments[i]

    const dx = current.x - previous.x
    const dy = current.y - previous.y

    const d = Math.sqrt(dx * dx + dy * dy)

    if (d === 0) {
      current.x = previous.x - segmentLength
      current.y = previous.y
      continue
    }

    current.x = previous.x + (dx / d) * segmentLength
    current.y = previous.y + (dy / d) * segmentLength
  }
}

/*
 * =========================
 * MOUVEMENT DE LA TÊTE
 * =========================
 *
 * On vise directement le curseur, avec un
 * lissage plus rapide (0.18) que celui du
 * corps (0.08). La tête "arrive" donc avant
 * le reste du squelette.
 */

function updateHead() {
  const dx = mouse.x - segments[0].x
  const dy = mouse.y - segments[0].y

  const targetAngle = Math.atan2(dy, dx)

  const difference = normalizeAngle(targetAngle - headAngle)

  headAngle += difference * 0.18
}

/*
 * =========================
 * MOUVEMENT DE LA QUEUE
 * =========================
 */

function updateTail() {
  const anchor = segments[segments.length - 1]

  for (let i = 0; i < tail.length; i++) {
    const previous = i === 0 ? anchor : tail[i - 1]
    const current = tail[i]

    const dx = previous.x - current.x
    const dy = previous.y - current.y

    const d = Math.sqrt(dx * dx + dy * dy)

    if (d === 0) continue

    const diff = d - tailSegmentLength

    const ease = 0.55 - i * 0.02

    current.x += (dx / d) * diff * ease
    current.y += (dy / d) * diff * ease
  }
}

function solveIK(leg: Leg) {
  const dx = leg.target.x - leg.hip.x
  const dy = leg.target.y - leg.hip.y

  const d = Math.sqrt(dx * dx + dy * dy)

  const maxDistance = leg.upperLength + leg.lowerLength - 0.01
  const actualDistance = Math.min(d, maxDistance)

  const direction = Math.atan2(dy, dx)

  const cosAngle =
    (leg.upperLength ** 2 + actualDistance ** 2 - leg.lowerLength ** 2) /
    (2 * leg.upperLength * Math.max(actualDistance, 0.01))

  const angle = Math.acos(Math.max(-1, Math.min(1, cosAngle)))

  const kneeAngle = direction + leg.side * angle

  leg.knee.x = leg.hip.x + Math.cos(kneeAngle) * leg.upperLength
  leg.knee.y = leg.hip.y + Math.sin(kneeAngle) * leg.upperLength

  leg.foot.x = leg.target.x
  leg.foot.y = leg.target.y
}

function getFootPosition(leg: Leg): Point {
  const body = segments[leg.bodyIndex]
  const next = segments[leg.bodyIndex + 1]

  const dx = next.x - body.x
  const dy = next.y - body.y

  const bodyAngle = Math.atan2(dy, dx)

  const forwardX = Math.cos(bodyAngle)
  const forwardY = Math.sin(bodyAngle)

  const sideX = Math.cos(bodyAngle + Math.PI / 2)
  const sideY = Math.sin(bodyAngle + Math.PI / 2)

  const bodyOffset = leg.bodyIndex < 5 ? 5 : -8
  const sideOffset = 20
  const footDistance = leg.bodyIndex < 5 ? 30 : 34

  const hipX = body.x + forwardX * bodyOffset + sideX * sideOffset * leg.side
  const hipY = body.y + forwardY * bodyOffset + sideY * sideOffset * leg.side

  leg.hip.x = hipX
  leg.hip.y = hipY

  return {
    x: hipX + sideX * footDistance * leg.side,
    y: hipY + sideY * footDistance * leg.side,
  }
}

function updateLeg(leg: Leg) {
  const desired = getFootPosition(leg)

  if (!leg.planted) {
    leg.planted = true

    leg.targetX = desired.x
    leg.targetY = desired.y

    leg.foot.x = desired.x
    leg.foot.y = desired.y

    leg.target.x = desired.x
    leg.target.y = desired.y

    solveIK(leg)

    return
  }

  const plantedPoint = {
    x: leg.targetX,
    y: leg.targetY,
  }

  const d = distance(plantedPoint, desired)

  if (!leg.stepping && d > 20 && gecko.speed > 0.1) {
    leg.stepping = true
    leg.progress = 0

    leg.startX = leg.targetX
    leg.startY = leg.targetY
  }

  if (leg.stepping) {
    leg.targetX = desired.x
    leg.targetY = desired.y

    leg.progress += 0.18

    const t = Math.min(leg.progress, 1)
    const smooth = t * t * (3 - 2 * t)

    leg.foot.x = leg.startX + (leg.targetX - leg.startX) * smooth
    leg.foot.y = leg.startY + (leg.targetY - leg.startY) * smooth

    leg.foot.y -= Math.sin(t * Math.PI) * 10

    if (t >= 1) {
      leg.stepping = false
      leg.foot.x = leg.targetX
      leg.foot.y = leg.targetY
    }
  } else {
    leg.foot.x = leg.targetX
    leg.foot.y = leg.targetY
  }

  leg.target.x = leg.foot.x
  leg.target.y = leg.foot.y

  solveIK(leg)
}

function drawTail() {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  const anchor = segments[segments.length - 1]

  for (let i = 0; i < tail.length; i++) {
    const previous = i === 0 ? anchor : tail[i - 1]
    const current = tail[i]

    ctx.beginPath()
    ctx.moveTo(previous.x, previous.y)
    ctx.lineTo(current.x, current.y)

    const width = 7 - i * 0.55

    ctx.strokeStyle = '#c8c8c8'
    ctx.lineWidth = Math.max(width, 1)
    ctx.stroke()
  }
}

function drawSkeleton() {
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'

  ctx.beginPath()
  ctx.moveTo(segments[0].x, segments[0].y)

  for (let i = 1; i < segments.length; i++) {
    ctx.lineTo(segments[i].x, segments[i].y)
  }

  ctx.strokeStyle = '#d8d8d8'
  ctx.lineWidth = 7
  ctx.stroke()

  for (const segment of segments) {
    ctx.beginPath()
    ctx.arc(segment.x, segment.y, 4, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
  }
}

function drawLeg(leg: Leg) {
  ctx.lineCap = 'round'

  ctx.beginPath()
  ctx.moveTo(leg.hip.x, leg.hip.y)
  ctx.lineTo(leg.knee.x, leg.knee.y)
  ctx.strokeStyle = '#aaaaaa'
  ctx.lineWidth = 5
  ctx.stroke()

  ctx.beginPath()
  ctx.moveTo(leg.knee.x, leg.knee.y)
  ctx.lineTo(leg.foot.x, leg.foot.y)
  ctx.strokeStyle = '#888888'
  ctx.lineWidth = 5
  ctx.stroke()

  ctx.beginPath()
  ctx.arc(leg.knee.x, leg.knee.y, 4, 0, Math.PI * 2)
  ctx.fillStyle = '#ffffff'
  ctx.fill()

  ctx.beginPath()
  ctx.arc(leg.foot.x, leg.foot.y, 5, 0, Math.PI * 2)
  ctx.fillStyle = '#ffffff'
  ctx.fill()
}

/*
 * =========================
 * DESSIN DE LA TÊTE ET DES YEUX
 * =========================
 */

function drawHead() {
  const head = segments[0]

  const forwardX = Math.cos(headAngle)
  const forwardY = Math.sin(headAngle)

  const sideX = Math.cos(headAngle + Math.PI / 2)
  const sideY = Math.sin(headAngle + Math.PI / 2)

  /*
   * Forme simple de la tête : un petit
   * museau triangulaire dans l'axe du regard.
   */

  const noseX = head.x + forwardX * 16
  const noseY = head.y + forwardY * 16

  const backLeftX = head.x - forwardX * 6 + sideX * 9
  const backLeftY = head.y - forwardY * 6 + sideY * 9

  const backRightX = head.x - forwardX * 6 - sideX * 9
  const backRightY = head.y - forwardY * 6 - sideY * 9

  ctx.beginPath()
  ctx.moveTo(noseX, noseY)
  ctx.lineTo(backLeftX, backLeftY)
  ctx.lineTo(backRightX, backRightY)
  ctx.closePath()

  ctx.fillStyle = '#e0e0e0'
  ctx.fill()

  /*
   * Position des orbites, de part et
   * d'autre du museau.
   */

  const eyeForward = 6
  const eyeSide = 6
  const eyeRadius = 4
  const pupilRadius = 2
  const pupilRange = 1.6

  const eyeCenters = [
    {
      x: head.x + forwardX * eyeForward + sideX * eyeSide,
      y: head.y + forwardY * eyeForward + sideY * eyeSide,
    },
    {
      x: head.x + forwardX * eyeForward - sideX * eyeSide,
      y: head.y + forwardY * eyeForward - sideY * eyeSide,
    },
  ]

  for (const eye of eyeCenters) {
    /*
     * L'œil (globe) suit la tête.
     */
    ctx.beginPath()
    ctx.arc(eye.x, eye.y, eyeRadius, 0, Math.PI * 2)
    ctx.fillStyle = '#050505'
    ctx.fill()

    /*
     * La pupille, elle, vise directement le
     * curseur, indépendamment de la tête —
     * c'est ce qui donne l'impression d'un
     * regard vivant.
     */
    const dx = mouse.x - eye.x
    const dy = mouse.y - eye.y

    const d = Math.sqrt(dx * dx + dy * dy)

    const pupilX =
      d === 0 ? eye.x : eye.x + (dx / d) * pupilRange
    const pupilY =
      d === 0 ? eye.y : eye.y + (dy / d) * pupilRange

    ctx.beginPath()
    ctx.arc(pupilX, pupilY, pupilRadius, 0, Math.PI * 2)
    ctx.fillStyle = '#ffffff'
    ctx.fill()
  }
}

function animate() {
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  updateGecko()
  updateSkeleton()
  updateHead()
  updateTail()

  for (const leg of legs) {
    updateLeg(leg)
  }

  drawTail()
  drawSkeleton()

  for (const leg of legs) {
    drawLeg(leg)
  }

  drawHead()

  requestAnimationFrame(animate)
}

resizeCanvas()
animate()