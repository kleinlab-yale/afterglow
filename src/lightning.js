function lightningPoints(from, to, seed, spread) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.hypot(dx, dy);
  const segmentCount = Math.max(4, Math.ceil(length / 13));
  const amplitude = Math.min(8, length * .12) * spread;
  const points = [from];
  for (let index = 1; index < segmentCount; index++) {
    const fraction = index / segmentCount;
    const offset = Math.sin(index * 17.29 + seed * 2.83) * amplitude;
    points.push({
      x: from.x + dx * fraction - dy / length * offset,
      y: from.y + dy * fraction + dx / length * offset,
    });
  }
  return [...points, to];
}

function strokeArc(context, points, end) {
  context.beginPath();
  context.moveTo(points[0].x, points[0].y);
  for (let index = 1; index <= end; index++) context.lineTo(points[index].x, points[index].y);
  context.stroke();
}

export function showLightning(container, edges, strong) {
  const width = container.clientWidth;
  const height = container.clientHeight;
  if (!edges.length || !width || !height) return;

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return;
  const scale = Math.min(devicePixelRatio || 1, 2);
  canvas.className = 'lightning-overlay';
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.scale(scale, scale);
  context.lineJoin = 'round';
  context.lineCap = 'round';
  container.append(canvas);

  const duration = strong ? 455 : 290;
  const lastFrame = Math.max(...edges.map(edge => edge.delay)) + duration;
  const arcs = edges.map((edge, index) => ({
    ...edge,
    points: lightningPoints(edge.from, edge.to, index + 1, strong ? 1.2 : .85),
  }));
  const started = performance.now();
  const draw = (timestamp) => {
    if (!canvas.isConnected) return;
    const elapsed = timestamp - started;
    if (elapsed > lastFrame) {
      canvas.remove();
      return;
    }
    context.clearRect(0, 0, width, height);
    for (const { delay, points } of arcs) {
      const age = elapsed - delay;
      if (age < 0 || age >= duration) continue;
      const end = Math.min(points.length - 1, 1 + Math.floor(age / 15));
      const strength = Math.min(1, age / 21) * (1 - (age / duration) ** 2);
      context.shadowBlur = strong ? 9 : 5;
      context.shadowColor = '#a49dff';
      context.strokeStyle = `rgba(173, 156, 255, ${strength * .54})`;
      context.lineWidth = strong ? 5.5 : 3.5;
      strokeArc(context, points, end);
      context.shadowBlur = 0;
      context.strokeStyle = `rgba(255, 247, 222, ${strength})`;
      context.lineWidth = strong ? 1.9 : 1.35;
      strokeArc(context, points, end);
    }
    requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
}
