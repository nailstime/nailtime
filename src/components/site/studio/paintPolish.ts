import type { FINISH_OPTIONS } from '../data'

// Local coordinates on the 800 x 940 hand crop of the 2560 x 1440 reference.
// Each axis runs from the cuticle to the tip. Only a sliver of the thumb faces us.
const classic = [
  { path: 'M192 156 C182 145 223 98 258 72 C280 56 302 32 316 38 C331 49 296 92 277 106 C253 126 199 165 192 156Z',
    axis: [318, 37, 190, 157], radius: 18, blur: 4.2, opacity: .61 },
  { path: 'M62 684 C47 654 78 569 125 525 C149 502 207 521 201 565 C195 600 148 674 119 694 C101 706 71 703 62 684Z',
    axis: [175, 518, 79, 696], radius: 53 },
  { path: 'M129 843 C122 806 171 725 213 692 C244 668 304 707 290 749 C277 787 233 845 207 864 C184 883 134 875 129 843Z',
    axis: [266, 696, 155, 867], radius: 56 },
  { path: 'M311 837 C320 806 378 732 410 711 C445 689 499 738 474 783 C446 828 399 879 369 887 C337 894 299 869 311 837Z M448 755 a24 24 0 1 0 -48 0 a24 24 0 1 0 48 0',
    axis: [456, 715, 328, 877], radius: 56 },
  { path: 'M599 756 C605 727 661 659 692 648 C721 639 763 680 742 709 C724 736 663 799 632 796 C609 794 595 778 599 756Z',
    axis: [728, 657, 609, 786], radius: 44 },
]

// Ritual contours in the same 800 × 940 buffer, traced from the 1752 × 1314 still.
const ritualNails = [
  { path: 'M119 109 C119 91 181 39 247 33 C231 44 205 63 165 80 C147 87 141 101 155 125 Q119 125 119 109Z',
    axis: [231, 40, 120, 109], radius: 15, blur: 3, opacity: .68 },
  { path: 'M28 403 C28 373 75 305 108 289 C139 273 169 309 155 345 C137 376 85 423 52 424 Q28 427 28 403Z',
    axis: [143, 292, 33, 420], radius: 37 },
  { path: 'M93 559 C95 516 141 457 180 439 C207 425 248 473 225 507 C204 536 153 579 117 581 Q93 583 93 559Z',
    axis: [208, 441, 100, 575], radius: 40 },
  { path: 'M243 621 C244 587 308 520 345 512 C373 505 408 552 379 581 C344 616 293 647 264 644 Q243 643 243 621Z',
    axis: [372, 519, 248, 639], radius: 39 },
  { path: 'M509 639 C508 609 568 561 605 553 C633 547 657 584 633 608 C609 631 555 660 531 659 Q509 659 509 639Z',
    axis: [629, 559, 512, 653], radius: 31 },
]

export const ritualCrop = [600,480,600,705] as const
export const classicCrop = [1050,195,600,705] as const

const bell = (x: number) => Math.exp(-x * x)
type Finish = (typeof FINISH_OPTIONS)[number]['id']

export function paintPolish(ctx: CanvasRenderingContext2D, photo: HTMLImageElement, hex: string, finish: Finish, ritual = false) {
  const nails = ritual ? ritualNails : classic
  const tint = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
  const layer = document.createElement('canvas')
  layer.width = 800
  layer.height = 940
  const paint = layer.getContext('2d', { willReadFrequently: true })
  if (!paint) return
  if (ritual) paint.drawImage(photo, -800, -640, 2336, 1752)
  else paint.drawImage(photo, -1400, -260, 2560, 1440)
  const original = paint.getImageData(0, 0, 800, 940).data
  paint.clearRect(0, 0, 800, 940)
  // Feather the enamel into the cuticle. A softer edge matches the out-of-focus thumb.
  for (const [index, nail] of nails.entries()) {
    // Encode the finger index in red so lighting follows the contour, including overlaps.
    paint.fillStyle = `rgb(${index * 50},0,0)`
    paint.filter = 'blur(' + (nail.blur ?? 1.45) + 'px)'
    paint.globalAlpha = nail.opacity ?? .97
    paint.fill(new Path2D(nail.path), 'evenodd')
  }
  const image = paint.getImageData(0, 0, 800, 940)
  const pixels = image.data
  const pale = Math.min(...tint) / 255
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue
    const x = (i / 4) % 800, y = Math.floor(i / 3200)
    const nail = nails[Math.round(pixels[i] / 50)] ?? nails[0]
    const [ax, ay, bx, by] = nail.axis
    const dx = bx - ax, dy = by - ay
    const length = Math.hypot(dx, dy)
    const u = ((x - ax) * dy - (y - ay) * dx) / (length * nail.radius)
    const v = ((x - ax) * dx + (y - ay) * dy) / (length * length)
    const light = (original[i] + 2 * original[i+1] + original[i+2]) / 4
    const rim = Math.min(1, u*u + 2.4*(v-.5)**2)
    const depth = 1 + (1 - .74*pale) * (.08 - .32*rim + .11*bell((u+.25)*2) + (Math.min(light, 225)-216)/270)
    // Keep real window reflections and add a broad curved softbox reflection.
    const windowLight = Math.max(0, (light-231)/24) ** 1.6
    const band = u + .5 - .7*(v-.5)**2
    const sheen = bell(band*3.8)*bell((v-.42)*2.3)
    const reflection = finish === 'matte' ? .055*sheen :
      Math.min(.96, .74*windowLight + .19*sheen + .13*bell((u-.74)*10)*bell((v-.5)*4))
    // Fixed seed keeps the same mica flakes when changing shades.
    const seed = Math.imul(i/4, 1597334677) ^ Math.imul(x*y, 3812015801)
    const grain = (Math.imul(seed ^ (seed >>> 16), 2246822519) >>> 0) / 4294967296
    const mica = finish === 'glitter' ? (grain**15*.62 + grain**96*.86)*(.4+.6*bell((u+.2)*1.7)) : 0
    for (let c=0; c<3; c++) {
      const pearl = finish === 'chrome' ? (12 + 27*Math.cos(4*u+2*v+2*c)) * bell((u+.12)*1.2) : 0
      const color = tint[c]*depth + pearl
      pixels[i+c] = color + (255-color)*reflection + mica*(255-c*33)
    }
  }
  paint.putImageData(image, 0, 0)
  const [x,y,w,h] = ritual ? ritualCrop : classicCrop
  ctx.drawImage(layer, x,y,w,h)
}

// Render only the small polish crop on pointer movement, keeping the baked texture intact.
export function reflectPolish(ctx: CanvasRenderingContext2D, finish: Finish, tilt: number, ritual = false) {
  const nails = ritual ? ritualNails : classic
  if (finish === 'matte') return
  ctx.save()
  const [x,y] = ritual ? ritualCrop : classicCrop
  ctx.translate(x,y)
  ctx.scale(.75, .75)
  ctx.globalCompositeOperation = 'screen'
  for (const nail of nails) {
    const [ax, ay, bx, by] = nail.axis
    ctx.save()
    ctx.clip(new Path2D(nail.path), 'evenodd')
    ctx.translate(ax, ay)
    ctx.rotate(Math.atan2(ay - by, ax - bx) + Math.PI / 2)
    ctx.scale(nail.radius, Math.hypot(bx - ax, by - ay))
    const center = -.28 + tilt * .55
    const light = ctx.createLinearGradient(center - .55, 0, center + .55, 0)
    light.addColorStop(0, 'transparent')
    light.addColorStop(.32, finish === 'chrome' ? '#a4d5ff77' : '#fff9f319')
    light.addColorStop(.5, '#fff8ed52')
    light.addColorStop(.72, finish === 'chrome' ? '#ffc2e884' : '#fff7e818')
    light.addColorStop(1, 'transparent')
    ctx.fillStyle = light
    ctx.globalAlpha = nail.opacity ?? .88
    ctx.fillRect(-2, -.2, 4, 1.4)
    if (finish === 'glitter') {
      ctx.fillStyle = '#fff5dd'
      for (let j=1; j<=95; j++) {
        const x = Math.sin(j*327) * .9
        ctx.globalAlpha = bell((x-center)*4) * (.5 + .5*Math.sin(j+tilt*14))
        ctx.fillRect(x, (j*.618)%1, .045, .013)
      }
    }
    ctx.restore()
  }
  ctx.restore()
}
