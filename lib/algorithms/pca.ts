export interface PCAResult {
  projections: [number, number][]
  explainedVariance: [number, number]
  eigenvalues: number[]
  eigenvectors: number[][]
  mean: number[]
}

export interface PCA3DResult {
  projections: [number, number][]
  eigenvectors: [number, number, number][]
  mean: [number, number, number]
  explainedVariance: [number, number]
}

export function runPCA(points: [number, number][]): PCAResult {
  const n = points.length
  if (n === 0) return { projections: [], explainedVariance: [1, 0], eigenvalues: [1, 0], eigenvectors: [[1, 0], [0, 1]], mean: [0, 0] }

  const meanX = points.reduce((s, p) => s + p[0], 0) / n
  const meanY = points.reduce((s, p) => s + p[1], 0) / n
  const mean = [meanX, meanY]

  const centered = points.map(p => [p[0] - meanX, p[1] - meanY] as [number, number])

  let cxx = 0, cxy = 0, cyy = 0
  for (const [x, y] of centered) {
    cxx += x * x
    cxy += x * y
    cyy += y * y
  }
  cxx /= n; cxy /= n; cyy /= n

  // Analytical eigendecomposition for 2x2 symmetric matrix
  const trace = cxx + cyy
  const det = cxx * cyy - cxy * cxy
  const disc = Math.sqrt(Math.max(0, (trace / 2) * (trace / 2) - det))
  const lambda1 = trace / 2 + disc
  const lambda2 = trace / 2 - disc

  let v1: [number, number], v2: [number, number]
  if (Math.abs(cxy) > 1e-10) {
    const norm1 = Math.sqrt((lambda1 - cyy) ** 2 + cxy ** 2)
    v1 = norm1 > 1e-12 ? [(lambda1 - cyy) / norm1, cxy / norm1] : [1, 0]
    const norm2 = Math.sqrt((lambda2 - cyy) ** 2 + cxy ** 2)
    v2 = norm2 > 1e-12 ? [(lambda2 - cyy) / norm2, cxy / norm2] : [0, 1]
  } else {
    v1 = cxx >= cyy ? [1, 0] : [0, 1]
    v2 = cxx >= cyy ? [0, 1] : [1, 0]
  }

  const sumEig = lambda1 + lambda2
  const ev1 = sumEig > 1e-12 ? lambda1 / sumEig : 1
  const ev2 = sumEig > 1e-12 ? lambda2 / sumEig : 0

  const projections: [number, number][] = centered.map(([x, y]) => [
    x * v1[0] + y * v1[1],
    x * v2[0] + y * v2[1],
  ])

  return {
    projections,
    explainedVariance: [ev1, ev2],
    eigenvalues: [lambda1, lambda2],
    eigenvectors: [v1, v2],
    mean,
  }
}

// PCA on 3D points — returns projections onto first 2 principal components
// Uses power-iteration style: compute 3x3 covariance, find top-2 eigenvectors via
// analytical / iterative approach.
export function runPCA3D(points: [number, number, number][]): PCA3DResult {
  const n = points.length
  if (n === 0) {
    return {
      projections: [],
      eigenvectors: [[1, 0, 0], [0, 1, 0]],
      mean: [0, 0, 0],
      explainedVariance: [1, 0],
    }
  }

  const mx = points.reduce((s, p) => s + p[0], 0) / n
  const my = points.reduce((s, p) => s + p[1], 0) / n
  const mz = points.reduce((s, p) => s + p[2], 0) / n
  const mean: [number, number, number] = [mx, my, mz]

  const centered = points.map(p => [p[0] - mx, p[1] - my, p[2] - mz] as [number, number, number])

  // 3x3 covariance matrix (symmetric)
  let c00 = 0, c01 = 0, c02 = 0, c11 = 0, c12 = 0, c22 = 0
  for (const [x, y, z] of centered) {
    c00 += x * x; c01 += x * y; c02 += x * z
    c11 += y * y; c12 += y * z
    c22 += z * z
  }
  c00 /= n; c01 /= n; c02 /= n; c11 /= n; c12 /= n; c22 /= n

  // Power iteration to find top eigenvectors
  function normalize(v: [number, number, number]): [number, number, number] {
    const len = Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2)
    if (len < 1e-12) return [1, 0, 0]
    return [v[0] / len, v[1] / len, v[2] / len]
  }

  function matVec(v: [number, number, number]): [number, number, number] {
    return [
      c00 * v[0] + c01 * v[1] + c02 * v[2],
      c01 * v[0] + c11 * v[1] + c12 * v[2],
      c02 * v[0] + c12 * v[1] + c22 * v[2],
    ]
  }

  function dot(a: [number, number, number], b: [number, number, number]): number {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  }

  // Find first eigenvector (largest eigenvalue)
  let v1: [number, number, number] = [1, 0.1, 0.1]
  v1 = normalize(v1)
  for (let i = 0; i < 100; i++) {
    v1 = normalize(matVec(v1))
  }
  const lambda1 = dot(v1, matVec(v1))

  // Deflate: C2 = C - lambda1 * v1 * v1^T, then power iterate
  function matVecDeflated(v: [number, number, number]): [number, number, number] {
    const mv = matVec(v)
    const proj = dot(v1, v) * lambda1
    return [mv[0] - proj * v1[0], mv[1] - proj * v1[1], mv[2] - proj * v1[2]]
  }

  let v2: [number, number, number] = [0.1, 1, 0.1]
  // Orthogonalize against v1
  const dv2 = dot(v2, v1)
  v2 = normalize([v2[0] - dv2 * v1[0], v2[1] - dv2 * v1[1], v2[2] - dv2 * v1[2]])
  for (let i = 0; i < 100; i++) {
    v2 = normalize(matVecDeflated(v2))
    const d = dot(v2, v1)
    v2 = normalize([v2[0] - d * v1[0], v2[1] - d * v1[1], v2[2] - d * v1[2]])
  }
  const lambda2 = dot(v2, matVec(v2))

  const totalVar = c00 + c11 + c22
  const ev1 = totalVar > 1e-12 ? lambda1 / totalVar : 1
  const ev2 = totalVar > 1e-12 ? lambda2 / totalVar : 0

  const projections: [number, number][] = centered.map(p => [
    dot(p, v1),
    dot(p, v2),
  ])

  return { projections, eigenvectors: [v1, v2], mean, explainedVariance: [ev1, ev2] }
}
