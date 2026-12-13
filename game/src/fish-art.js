// Every fish is drawn from its body plan and pattern — no sprites, no files.
// drawFish(ctx, species, x, y, length, facing, swimPhase, opts)

const BODY = {
  round: { height: 0.52, nose: 0.5, tail: 0.34 },
  sleek: { height: 0.34, nose: 0.54, tail: 0.3 },
  deep: { height: 0.58, nose: 0.46, tail: 0.3 },
  pike: { height: 0.26, nose: 0.62, tail: 0.26 },
  eel: { height: 0.16, nose: 0.5, tail: 0.12 },
};

export function drawFish(ctx, species, x, y, length, facing = 1, phase = 0, opts = {}) {
  const plan = BODY[species.shape] || BODY.sleek;
  const h = length * plan.height;
  const wag = Math.sin(phase) * length * 0.06;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  if (opts.silhouette) {
    paintBody(ctx, length, h, plan, wag, opts.silhouette, opts.silhouette, opts.silhouette);
    ctx.restore();
    return;
  }
  // tail fin, sweeping with the swim
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-length * 0.34, 0);
  ctx.quadraticCurveTo(-length * (0.34 + plan.tail), -h * 0.85 + wag, -length * (0.4 + plan.tail), wag);
  ctx.quadraticCurveTo(-length * (0.34 + plan.tail), h * 0.85 + wag, -length * 0.34, 0);
  ctx.fill();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-length * 0.16, -h * 0.42);
  ctx.quadraticCurveTo(length * 0.02, -h * 0.95, length * 0.2, -h * 0.4);
  ctx.quadraticCurveTo(0, -h * 0.28, -length * 0.16, -h * 0.42);
  ctx.fill();
  paintBody(ctx, length, h, plan, wag, species.body, species.belly, species.fin);
  paintPattern(ctx, species, length, h);
  // pectoral fin, eye, gill, mouth
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.ellipse(length * 0.14, h * 0.22, length * 0.11, h * 0.16, 0.7 + Math.sin(phase * 1.4) * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.35)';
  ctx.lineWidth = Math.max(1, length * 0.012);
  ctx.beginPath();
  ctx.arc(length * 0.24, 0, h * 0.42, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(length * 0.36, -h * 0.14, Math.max(2, length * 0.045), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#14202b';
  ctx.beginPath();
  ctx.arc(length * 0.375, -h * 0.14, Math.max(1.2, length * 0.026), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,40,0.55)';
  ctx.beginPath();
  ctx.arc(length * (plan.nose - 0.02), h * 0.08, length * 0.05, 0.4, 2.4);
  ctx.stroke();
  ctx.restore();
}

function paintBody(ctx, length, h, plan, wag, body, belly, fin) {
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.62, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(length * plan.nose, 0);
  ctx.quadraticCurveTo(length * 0.28, -h * 0.58, -length * 0.1, -h * 0.46);
  ctx.quadraticCurveTo(-length * 0.36, -h * 0.3, -length * 0.38, wag * 0.4);
  ctx.quadraticCurveTo(-length * 0.36, h * 0.3, -length * 0.1, h * 0.46);
  ctx.quadraticCurveTo(length * 0.28, h * 0.58, length * plan.nose, 0);
  ctx.fill();
  void fin; // fins are painted by the caller, before and after the body
}

function clipBody(ctx, length, h, plan) {
  ctx.beginPath();
  ctx.moveTo(length * plan.nose, 0);
  ctx.quadraticCurveTo(length * 0.28, -h * 0.58, -length * 0.1, -h * 0.46);
  ctx.quadraticCurveTo(-length * 0.36, -h * 0.3, -length * 0.38, 0);
  ctx.quadraticCurveTo(-length * 0.36, h * 0.3, -length * 0.1, h * 0.46);
  ctx.quadraticCurveTo(length * 0.28, h * 0.58, length * plan.nose, 0);
  ctx.clip();
}

function paintPattern(ctx, species, length, h) {
  const plan = BODY[species.shape] || BODY.sleek;
  ctx.save();
  clipBody(ctx, length, h, plan);
  ctx.fillStyle = species.stripe;
  ctx.strokeStyle = species.stripe;
  if (species.pattern === 'band') {
    ctx.globalAlpha = 0.75;
    for (const fx of [-0.22, -0.02, 0.18]) {
      ctx.beginPath();
      ctx.ellipse(length * fx, 0, length * 0.045, h * 0.52, 0.18, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'spots' || species.pattern === 'speckle') {
    ctx.globalAlpha = species.pattern === 'spots' ? 0.8 : 0.45;
    const dots = species.pattern === 'spots' ? 9 : 22;
    for (let i = 0; i < dots; i++) {
      const fx = -0.3 + ((i * 37) % 70) / 100;
      const fy = (((i * 53) % 60) / 100 - 0.3) * h;
      ctx.beginPath();
      ctx.arc(length * fx, fy, length * (species.pattern === 'spots' ? 0.035 : 0.016), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'glowdots') {
    ctx.globalAlpha = 0.95;
    ctx.shadowColor = species.stripe;
    ctx.shadowBlur = length * 0.08;
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(length * (-0.28 + i * 0.1), h * 0.08 * Math.sin(i * 1.7), length * 0.022, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'scales') {
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = Math.max(1, length * 0.01);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        ctx.beginPath();
        ctx.arc(length * (-0.28 + col * 0.11), -h * 0.3 + row * h * 0.2, length * 0.055, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'crescent') {
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(length * 0.02, 0, h * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = species.body;
    ctx.beginPath();
    ctx.arc(length * 0.1, -h * 0.06, h * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (species.pattern === 'aurora') {
    const bands = ['#7bf1c8', '#6ec3ff', '#c792ff', '#ffd166'];
    bands.forEach((color, i) => {
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.ellipse(length * (-0.2 + i * 0.14), Math.sin(i * 2.1) * h * 0.12, length * 0.05, h * 0.55, 0.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }
  ctx.restore();
}
