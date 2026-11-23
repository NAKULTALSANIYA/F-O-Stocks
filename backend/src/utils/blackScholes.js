// Black-Scholes Option Pricing & Greeks Calculator for European Stock Options
function normalCDF(x) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp(-x * x / 2);
  const prob = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - prob : prob;
}

function normalPDF(x) {
  return (1 / Math.sqrt(2 * Math.PI)) * Math.exp(-0.5 * x * x);
}

function calculateD1(S, K, T, r, sigma) {
  if (T <= 0 || sigma <= 0) return 0;
  return (Math.log(S / K) + (r + (sigma * sigma) / 2) * T) / (sigma * Math.sqrt(T));
}

function calculateD2(d1, T, sigma) {
  return d1 - sigma * Math.sqrt(T);
}

function calculateOptionPrice(type, S, K, T, r, sigma) {
  if (T <= 0) {
    return type === 'CE' ? Math.max(0, S - K) : Math.max(0, K - S);
  }
  const d1 = calculateD1(S, K, T, r, sigma);
  const d2 = calculateD2(d1, T, sigma);

  if (type === 'CE') {
    return S * normalCDF(d1) - K * Math.exp(-r * T) * normalCDF(d2);
  } else {
    return K * Math.exp(-r * T) * normalCDF(-d2) - S * normalCDF(-d1);
  }
}

function calculateGreeks(type, S, K, T, r, sigma) {
  if (T <= 0 || sigma <= 0) {
    return {
      delta: type === 'CE' ? (S >= K ? 1 : 0) : (S <= K ? -1 : 0),
      theta: 0,
      gamma: 0,
      vega: 0,
    };
  }

  const d1 = calculateD1(S, K, T, r, sigma);
  const d2 = calculateD2(d1, T, sigma);
  const sqrtT = Math.sqrt(T);
  const pdfD1 = normalPDF(d1);

  // Delta
  const delta = type === 'CE' ? normalCDF(d1) : normalCDF(d1) - 1;

  // Gamma (identical for Call and Put)
  const gamma = pdfD1 / (S * sigma * sqrtT);

  // Vega (1% change in volatility)
  const vega = (S * sqrtT * pdfD1) / 100;

  // Theta (per calendar day)
  let theta = 0;
  if (type === 'CE') {
    theta = (-(S * pdfD1 * sigma) / (2 * sqrtT) - r * K * Math.exp(-r * T) * normalCDF(d2)) / 365;
  } else {
    theta = (-(S * pdfD1 * sigma) / (2 * sqrtT) + r * K * Math.exp(-r * T) * normalCDF(-d2)) / 365;
  }

  return {
    delta: Number(delta.toFixed(3)),
    theta: Number(theta.toFixed(2)),
    gamma: Number(gamma.toFixed(5)),
    vega: Number(vega.toFixed(2)),
  };
}

module.exports = {
  calculateOptionPrice,
  calculateGreeks,
  calculateD1,
  calculateD2,
};
