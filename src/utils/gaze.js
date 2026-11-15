// Eye feature extraction and calibration model fitting (pure functions).
export function eyeFeatures(lm) {
  if (!lm || lm.length < 478) return null
  const lx = (lm[468].x - lm[33].x) / (lm[133].x - lm[33].x)
  const rx = (lm[473].x - lm[362].x) / (lm[263].x - lm[362].x)
  const ly = (lm[468].y - lm[159].y) / (lm[145].y - lm[159].y)
  const ry = (lm[473].y - lm[386].y) / (lm[374].y - lm[386].y)
  const fx = (lx + rx) / 2, fy = (ly + ry) / 2
  return Number.isFinite(fx) && Number.isFinite(fy) ? { fx, fy } : null
}

// Uncalibrated approximation; calibration replaces it.
export function defaultModel(sensitivity = 1) {
  const gx = 3.5 * sensitivity, gy = 3 * sensitivity
  return { x: [0.5 + 0.5 * gx, -gx, 0], y: [0.5 - 0.5 * gy, 0, gy] }
}

export function applyModel(m, f) {
  return { x: m.x[0] + m.x[1] * f.fx + m.x[2] * f.fy, y: m.y[0] + m.y[1] * f.fx + m.y[2] * f.fy }
}

function solve3(A, b) {
  const M = A.map((r, i) => [...r, b[i]])
  for (let c = 0; c < 3; c++) {
    let p = c
    for (let r = c + 1; r < 3; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    ;[M[c], M[p]] = [M[p], M[c]]
    if (Math.abs(M[c][c]) < 1e-12) return null
    for (let r = 0; r < 3; r++) {
      if (r === c) continue
      const k = M[r][c] / M[c][c]
      for (let j = c; j < 4; j++) M[r][j] -= k * M[c][j]
    }
  }
  return [M[0][3] / M[0][0], M[1][3] / M[1][1], M[2][3] / M[2][2]]
}

// samples: [{fx, fy, sx, sy}] where sx/sy are target positions in 0..1
export function fitModel(samples) {
  if (samples.length < 4) return null
  const fit = (key) => {
    const A = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], b = [0, 0, 0]
    for (const s of samples) {
      const v = [1, s.fx, s.fy]
      for (let r = 0; r < 3; r++) { b[r] += v[r] * s[key]; for (let c = 0; c < 3; c++) A[r][c] += v[r] * v[c] }
    }
    for (let r = 0; r < 3; r++) A[r][r] += 1e-6
    return solve3(A, b)
  }
  const x = fit('sx'), y = fit('sy')
  if (!x || !y) return null
  const model = { x, y }
  const err = samples.reduce((a, s) => {
    const p = applyModel(model, s)
    return a + Math.hypot(p.x - s.sx, p.y - s.sy)
  }, 0) / samples.length
  return { model, error: err }
}

export const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)] }
