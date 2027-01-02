import { shortName } from './lineup.js';

// Render at a fixed resolution so the exported lineup is independent of screen size.
export function lineupImage(rows, lineup, shape, season) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  const fill = (color, x, y, w, h) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  function text(value, x, y, size, width, color = 'white', align = 'center') {
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.font = 'bold ' + size + 'px "Noto Sans JP", sans-serif';
    ctx.fillText(value, x, y, width);
  }

  fill('#171315', 0, 0, 1080, 1350);
  fill('#ca3725', 0, 0, 1080, 13);
  text('MY STARTING XI', 48, 74, 56, 600, 'white', 'left');
  text(shape, 1032, 74, 54, 360, '#ff8e7e', 'right');
  for (let i = 0; i < 10; i++) fill(i % 2 ? '#164638' : '#1c503e', 0, 140 + i * 111, 1080, 111);
  ctx.strokeStyle = 'rgba(255,255,255,.46)';
  ctx.lineWidth = 3;
  ctx.strokeRect(36, 176, 1008, 1038);
  ctx.beginPath();
  ctx.moveTo(36, 695);
  ctx.lineTo(1044, 695);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(540, 695, 130, 0, Math.PI * 2);
  ctx.stroke();
  for (const [y, direction] of [[176,1],[1214,-1]]) {
    ctx.strokeRect(260, y, 560, direction * 153);
    ctx.strokeRect(410, y, 260, direction * 54);
  }

  let index = 0;
  rows.forEach((row, r) => row.forEach((role, col) => {
    const player = lineup[index++];
    const keeper = role === 'GK';
    const x = 540 + (col - (row.length - 1) / 2) * Math.min(380, 984 / row.length);
    const y = 290 + r * 810 / (rows.length - 1);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = keeper ? '#ffc64e' : '#ca3725';
    ctx.beginPath();
    ctx.moveTo(-18, -58);
    ctx.quadraticCurveTo(0, -37, 18, -58);
    for (const [dx, dy] of [[54,-47],[72,-12],[46,2],[38,-10],[38,53],[-38,53],[-38,-10],[-46,2],[-72,-12],[-54,-47]]) {
      ctx.lineTo(dx, dy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff9c';
    ctx.lineWidth = 2;
    ctx.stroke();
    text(player.number, 0, 3, 46, 67, keeper ? '#171315' : 'white');
    const label = shortName(player);
    const w = Math.min(228, 42 + label.length * 30);
    fill('#0f211e', -w / 2, 62, w, 52);
    text(label, 0, 87, 30, w - 16);
    ctx.restore();
  }));
  text('UNITED FOOTBALL TIMES', 48, 1300, 30, 590, 'white', 'left');
  text(season, 1032, 1300, 28, 300, '#ff8e7e', 'right');
  return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
}
