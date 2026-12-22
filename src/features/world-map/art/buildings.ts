import type { Pen } from '../../../core/ink.ts'
import { brass, cream, ink } from '../../../core/ink.ts'

// Keep the side edges flush with the solid block on the street.
function block({ box, line, gradient }: Pen, w: number, h: number, paint: string) {
  box(0, -h - 22, w, 22, gradient(-h - 22, -h, '#443e4b', '#83757b'), ink, 1.5)
  line(`M2 -${h + 20}h${w - 4}`, cream, 1.2)
  for (const x of [w * 0.19, w * 0.76]) {
    box(x - 6, -h - 17, 12, 10, '#918887', ink, 0.8, 1)
    for (const dy of [10, 12, 14]) {
      line(`M${x - 4} -${h + dy}h8`, ink, 0.75)
    }
  }
  box(0, -h, w, h, paint, ink, 1.5)
  box(-3, -h - 3, w + 6, 7, cream, ink, 1.25)
  box(0, -7, w, 7, '#705251')
}

function arch({ path, line, gradient }: Pen, x: number, bottom: number, w: number, h: number) {
  const r = w / 2
  const d = `M${x - r} ${bottom}v${r - h}a${r} ${r} 0 0 1 ${w} 0v${h - r}z`
  path(d, gradient(bottom - h, bottom, '#fff8a5', '#ffae28', '#ffdf69'), ink, 2)
  line(`M${x - r} ${bottom - h + r}h${w}M${x} ${bottom}v${-h}M${x - r} ${bottom - 10}h${w}`, ink, 1.3)
}

function brick({ line }: Pen, w: number, h: number) {
  for (let y = -h; y < -7; y += 5) {
    line(`M1 ${y}h${w - 2}`, '#4e223840', 0.5)
    for (let x = 3 + (y % 2) * 6; x < w; x += 12) {
      line(`M${x} ${y}v5`, '#4e223840', 0.5)
    }
  }
}
export function station(p: Pen) {
  const { box, oval, line, local, text, path, gradient, metal } = p
  block(p, 270, 111, '#ce5034')
  brick(p, 270, 106)
  path('M-3 -114L14 -140H246L273 -114Z', gradient(-140, -114, '#a8daa0', '#258277'))
  for (let x = 10; x < 267; x += 12) {
    line(`M${x} -115l${(130 - x) * 0.12} -24`, '#164840', 1.2)
  }
  for (const x of [22, 58, 94, 176, 212, 248]) {
    for (const y of [-7, -61]) {
      arch(p, x, y, 23, 41)
    }
  }
  for (const y of [-57, -110]) {
    box(-3, y, 276, 5, cream)
  }
  for (const x of [0, 73, 192, 264]) {
    box(x, -108, 6, 108, '#bc5833')
    for (const y of [-106, -57, -12]) {
      box(x - 2, y, 10, 9, cream)
    }
  }
  local(135, 0, () => {
    box(-34, -157, 68, 157, '#b23324', ink, 1.5)
    for (const x of [-34, 27]) {
      box(x, -156, 7, 156, cream)
    }
    path('M-42 -156Q-41 -189 0 -208Q40 -189 42 -156Z', gradient(-202, -156, '#bbe1a3', '#21756a'), ink, 1.8)
    line('M-21 -156Q-22 -189 0 -207Q22 -189 21 -156M0 -155V-222', '#203e30', 2)
    metal(0, -219, 5)
    box(-39, -159, 78, 6, cream)
    oval(0, -123, 26, 26, brass, ink, 1.8)
    oval(0, -123, 23, 23, cream)
    for (let i = 0; i < 12; i += 1) {
      const a = (i * Math.PI) / 6
      line(`M${Math.cos(a) * 18} ${Math.sin(a) * 18 - 123}l${Math.cos(a) * 3} ${Math.sin(a) * 3}`, ink, 1.5)
    }
    line('M-11 -131L0 -123L11 -137', ink, 2.4)
    metal(0, -123, 2)
    arch(p, 0, -1, 49, 88)
    box(-66, -55, 132, 19, '#123734', brass, 2, 3)
    text('CENTRAL STATION', 0, -42, 11, cream)
    for (const x of [-34, 34]) {
      box(x, -34, 3, 34, '#1f473e')
      box(x - 1, -9, 5, 9, brass)
    }
  })
}

function fan({ path, gradient }: Pen) {
  for (let i = -4; i <= 4; i += 1) {
    const a = i * 0.29
    const x = 66 * Math.sin(a)
    const y = -94 - 66 * Math.cos(a)
    path(
      `M0 -90L${x - 10} ${y + 4}l10 -6 10 6Z`,
      gradient(y, -92, '#043f32', '#189268', '#fcd434'),
      brass,
      1.7
    )
  }
}
export function casino(p: Pen) {
  const { box, oval, line, local, text, path, gradient } = p
  box(0, -164, 298, 48, '#493847', ink, 1.5)
  box(3, -161, 292, 40, '#675763', '#91736c', 1)
  for (const x of [18, 244]) {
    box(x, -155, 36, 19, '#9b9091', ink, 1, 2)
    for (let i = 0; i < 6; i += 1) {
      line(`M${x + 4 + i * 5} -151v10`, ink, 1.8)
    }
  }
  block(p, 298, 114, '#084338')
  local(149, 0, () => {
    fan(p)
    box(-38, -60, 76, 60, '#4d2325', brass, 2)
    for (const x of [-135, -88, 44, 91]) {
      box(x, -61, 44, 57, gradient(-61, -4, '#612022', '#f88b32', '#331933'), brass, 1.6)
      for (const side of [0, 1]) {
        local(x + 44 * side, 0, () => {
          p.c.scale(side ? -1 : 1, 1)
          path('M0 -59H23Q20 -34 7 -26L12 -5H0Z', '#b50e32', '#650d24')
          line('M6 -28Q14 -42 15 -58', '#ff5760', 2)
          line('M1 -26H9', brass, 2)
        })
      }
      line(`M${x + 22} -60v21`, brass, 1)
      oval(x + 22, -37, 4, 5, cream, brass, 1.4)
    }
    // The glass slides over this recessed lobby, behind the brass jambs.
    box(-34, -56, 68, 56, gradient(-56, 0, '#211324', '#653027', '#f69535'), brass, 1.2)
    path('M-34 0L-13 -21H13L34 0Z', gradient(-21, 0, '#69112d', '#c3112d'), brass, 1)
    for (const side of [-1, 1]) {
      local(0, 0, () => {
        p.c.scale(side, 1)
        path('M34 -56L15 -47V-21L34 0Z', gradient(-56, 0, '#07332f', '#176252', '#082b2a'), brass, 1)
        line('M24 -51V-12', brass, 1)
        box(21, -41, 6, 14, cream, brass, 1, 3)
        for (const x of [6, 12, 18, 24]) {
          oval(x, -49 - (x - 6) / 4, 1.2, 1.2, cream, brass, 0.6)
        }
      })
    }
    for (const x of [-142, -41, 41, 142]) {
      box(x - 5, -105, 10, 105, '#074737', brass, 1.2)
      box(x - 7, -11, 14, 11, '#193b32')
      box(x - 6, -52, 12, 23, cream, brass, 2, 4)
    }
    box(-151, -95, 302, 26, '#ba4c17', ink, 1.5, 4)
    box(-116, -108, 232, 52, '#d77518', ink, 1.6, 12)
    box(-110, -102, 220, 40, gradient(-102, -62, '#422a1b', '#1f161e'), brass, 2, 9)
    for (let x = -144; x <= 144; x += 8) {
      const h = Math.abs(x) > 106 ? 10 : 23
      for (const side of [-1, 1]) {
        oval(x, -82 + side * h, 1.75, 1.75, '#fffac0', '#ffbe22', 0.5)
      }
    }
    text('CASINO', 0, -70, 35, cream, 'Georgia,serif')
    for (const x of [-89, 89]) {
      local(x, -82, () => {
        path('M0 -14L10 0L0 14L-10 0Z', '#f32728', '#ffb737', 1.4)
        line('M-7 0H7M0 -11V11', '#ff9880', 1.4)
      })
    }
    path('M-35 0H35L38 15H-38Z', '#c3112d', brass, 1.4)
  })
}

export function diner(p: Pen) {
  const { box, line, text, path, oval, gradient } = p
  block(p, 166, 81, '#feebbb')
  for (const x of [6, 59, 112]) {
    box(x, -51, 47, 45, gradient(-51, -6, '#ffb026', '#fffdc2'), ink, 2, 2)
    box(x + 3, -22, 41, 14, '#de3231', ink, 1, 3)
    line(`M${x + 23} -51v44M${x} -30h47`, ink, 1.5)
  }
  for (let i = 0; i < 16; i += 1) {
    path(`M${i * 11 - 6} -63h11l6 13h-11Z`, i % 2 ? '#fb392a' : '#fff4dc', ink, 0.5)
  }
  box(-5, -87, 176, 24, '#c81c2b', cream, 2, 6)
  text('CORNER DINER', 83, -69, 17, cream)
  for (const x of [45, 124]) {
    box(x, -16, 3, 21, '#647786')
    oval(x, 4, 8, 2, '#262838')
    oval(x, -15, 14, 6, cream, ink, 1.3)
  }
}

function row(p: Pen, colors: string[], width: number, height: number) {
  const { box, line, local, gradient, path, oval } = p
  const w = width / colors.length
  for (const [i, tint] of colors.entries()) {
    local(i * w, 0, () => {
      const h = height + (i % 2) * 18
      block(p, w, h, tint)
      path(`M0 -${h}h10v-10h10v-12h${w - 40}v12h10v10h10`, tint, cream, 3)
      oval(w / 2, -h - 9, 4, 4, cream)
      for (const x of [w * 0.27, w * 0.73]) {
        for (let y = -55; y > -h + 25; y -= 34) {
          box(x - 8, y - 23, 16, 23, gradient(y - 23, y, '#355579', '#fcd56f'), ink, 1.6)
          line(`M${x} ${y}v-23M${x - 8} ${y - 15}h16`, cream)
          box(x - 10, y, 20, 3, cream)
        }
      }
      box(6, -41, w - 12, 41, '#533438')
      box(9, -36, w * 0.4, 33, gradient(-36, -3, '#ec8024', '#fff3ac'))
      box(w * 0.61, -36, w * 0.24, 36, '#653928', ink, 1.2)
      box(w * 0.61 + 2, -30, w * 0.24 - 4, 17, '#9ddced')
      oval(w * 0.61 + 3, -9, 1.4, 1.4, brass, ink, 0.5)
      line('M12 -16l12 -15M18 -14l10 -12', '#ffffff85', 1.8)
      for (let j = 0; j < 8; j += 1) {
        box((j * w) / 8, -47, w / 8, 12, j % 2 ? cream : tint, ink, 0.5, 1.4)
      }
    })
  }
}
export function shops(p: Pen) {
  p.box(0, -166, 255, 25, '#4e4753')
  row(p, ['#286a51', '#ef6441', '#ffa619', '#358eb5'], 255, 126)
}
export function mill(p: Pen) {
  p.box(0, -195, 238, 25, '#4e4753')
  row(p, ['#8b5151', '#998875', '#607182'], 238, 155)
}

export function arena(p: Pen) {
  const { oval, box, text, line, gradient } = p
  oval(157, -49, 157, 49, '#842d21', ink, 2)
  box(0, -137, 314, 90, '#ab432a')
  brick(p, 314, 92)
  for (let x = 17; x < 310; x += 35) {
    arch(p, x, -16, 21, 57)
  }
  for (const x of [5, 279]) {
    line(`M${x + 15} -144v-90`, ink, 5)
    box(x, -238, 30, 18, '#2c313c')
    for (let i = 0; i < 8; i += 1) {
      oval(x + 5 + (i % 4) * 7, -233 + Math.floor(i / 4) * 8, 3, 3, cream)
    }
  }
  oval(157, -143, 157, 52, cream, ink, 1.6)
  for (let i = 1; i < 7; i += 1) {
    oval(157, -143 + i * 5, 157 - i * 8, 52 - i * 2, gradient(-157, -131, '#fb5932', '#242a58'), ink, 1.6)
  }
  box(88, -62, 138, 63, '#30202d', ink, 2)
  for (let i = 0; i < 6; i += 1) {
    box(83 - i * 3, -24 + i * 4, 148 + i * 6, 5, '#aa8781')
  }
  box(53, -99, 208, 39, '#202536', brass, 2, 4)
  text('THE FOUNDRY', 157, -72, 23, cream)
}

export function fire(p: Pen) {
  const { box, oval, text, line } = p
  block(p, 196, 104, '#b94025')
  brick(p, 196, 101)
  box(12, -96, 172, 26, '#773227', cream, 1.4)
  text('FIRE STATION', 98, -77, 17, cream)
  for (const x of [18, 116]) {
    box(x, -60, 62, 60, '#211d28')
    box(x + 5, -46, 52, 43, '#e82c24', ink, 1.4, 4)
    box(x + 9, -43, 44, 21, '#5e8ca6', ink, 1.3, 2)
    box(x + 14, -50, 34, 4, '#ff664d')
    box(x + 3, -10, 56, 7, '#a5bac6')
    for (const offset of [13, 49]) {
      oval(x + offset, -16, 4, 4, cream)
    }
    line(`M${x + 23} -18h16m-16 4h16`, ink, 2)
  }
}
export function yard(p: Pen) {
  const { box, line, text } = p
  line('M18 -38V-182H142M18 -116L104 -182M141 -182V-99', ink, 4)
  for (let i = 0; i < 10; i += 1) {
    box(12 + i * 14, -190, 14, 12, brass)
  }
  for (let i = 0; i < 10; i += 1) {
    box(10, i * 14 - 178, 16, 14, brass)
  }
  box(125, -107, 32, 34, '#ac6638')
  line('M125 -107l32 34m-32 0l32 -34', cream, 2)
  for (let i = 0; i < 3; i += 1) {
    const x = i === 2 ? 39 : i * 79
    const y = i === 2 ? -86 : -43
    box(x, y, 79, 43, ['#dd462a', '#2581ad', '#efa822'][i])
    for (let j = 0; j < 9; j += 1) {
      line(`M${x + j * 8 + 8} ${y + 3}v37`, '#0004', 2)
    }
  }
  box(26, -42, 113, 24, '#382d31', brass, 1.5)
  text('SCRAPYARD', 82, -25, 14, cream)
}
