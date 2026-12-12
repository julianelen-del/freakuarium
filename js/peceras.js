window.Pecera = window.Pecera || {};

(function() {
  const THEMES = [
    { id: 'clasica', es: 'Clásica', en: 'Classic', water: 0x568278 },
    { id: 'futbol', es: 'Fútbol', en: 'Soccer', water: 0x3b7a57 },
    { id: 'rock', es: 'Rock', en: 'Rock', water: 0x4b355c },
    { id: 'nuclear', es: 'Post-Nuclear', en: 'Post-Nuclear', water: 0x4a6b28 },
    { id: 'carcel', es: 'Cárcel', en: 'Prison', water: 0x4b5c5e },
    { id: 'cabaret', es: 'Cabaret Picante', en: 'Spicy Cabaret', water: 0x6b2847 },
    { id: 'espacio', es: 'Espacio Mutante', en: 'Mutant Space', water: 0x1b2b4d },
    { id: 'oficina', es: 'Oficina', en: 'Office', water: 0x526b6e }
  ];

  const cache = {};

  function inkPath(cx, pts, fill, stroke = '#0b0d0a', lw = 3.2, close = true) {
    cx.beginPath();
    cx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) cx.lineTo(pts[i][0], pts[i][1]);
    if (close) cx.closePath();
    if (fill) { cx.fillStyle = fill; cx.fill(); }
    if (lw > 0) { cx.strokeStyle = stroke; cx.lineWidth = lw; cx.lineJoin = 'round'; cx.lineCap = 'round'; cx.stroke(); }
  }

  function splat(cx, x, y, w, h, col, n, seed) {
    cx.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const a = Math.sin(seed + i * 12.7) * 0.5 + 0.5, b = Math.cos(seed + i * 7.3) * 0.5 + 0.5;
      const r = 3 + ((i * 17 + seed) % 14);
      cx.beginPath(); cx.arc(x + a * w, y + b * h, r, 0, 7); cx.fill();
    }
  }

  function drawTankShell(cx, waterTop, waterBot, rimCol, floorCol, themeDrawFn) {
    const W = 960, H = 540;
    // Outer wall watercolor wash
    const wg = cx.createLinearGradient(0, 0, 0, H);
    wg.addColorStop(0, '#3e423a'); wg.addColorStop(1, '#222620');
    cx.fillStyle = wg; cx.fillRect(0, 0, W, H);
    // Floor tiles
    inkPath(cx, [[0, 445], [W, 445], [W, H], [0, H]], floorCol, '#0b0d0a', 3);
    for (let x = 40; x < W; x += 110) inkPath(cx, [[x, 445], [x - 35, H]], null, 'rgba(10,12,10,0.45)', 2.5, false);

    // Tank glass back wall & water gradient
    cx.save();
    cx.beginPath(); cx.moveTo(106, 70); cx.lineTo(858, 64); cx.lineTo(814, 458); cx.lineTo(150, 464); cx.closePath(); cx.clip();
    const g = cx.createLinearGradient(0, 70, 0, 460);
    g.addColorStop(0, waterTop); g.addColorStop(1, waterBot);
    cx.fillStyle = g; cx.fillRect(90, 50, 790, 430);
    splat(cx, 120, 90, 710, 340, 'rgba(255,255,230,0.06)', 26, 5);
    splat(cx, 120, 140, 710, 300, 'rgba(10,18,12,0.10)', 24, 19);

    // Gravel bed
    inkPath(cx, [[140, 418], [320, 405], [520, 416], [700, 404], [830, 420], [830, 470], [140, 470]], '#5c5540', '#0b0d0a', 3);
    const cols = ['#8c7d5b', '#6d7a52', '#a68d60', '#4f4a3d', '#9e6c47'];
    for (let i = 0; i < 42; i++) {
      const px = 155 + ((i * 73) % 645), py = 422 + ((i * 29) % 30), rx = 7 + (i % 7) * 2, ry = 4 + (i % 4) * 1.6;
      cx.beginPath(); cx.ellipse(px, py, rx, ry, (i % 5) * 0.2, 0, 7);
      cx.fillStyle = cols[i % cols.length]; cx.fill(); cx.lineWidth = 2; cx.strokeStyle = '#0b0d0a'; cx.stroke();
    }

    themeDrawFn(cx);
    cx.restore();

    // Thick comic glass frame
    inkPath(cx, [[106, 70], [858, 64], [852, 82], [112, 86]], rimCol, '#0b0d0a', 3.5);
    inkPath(cx, [[106, 70], [114, 70], [156, 462], [144, 464]], rimCol, '#0b0d0a', 3.5);
    inkPath(cx, [[850, 64], [858, 64], [818, 458], [806, 458]], rimCol, '#0b0d0a', 3.5);
    inkPath(cx, [[144, 456], [818, 452], [814, 468], [150, 470]], rimCol, '#0b0d0a', 3.5);
  }

  function renderTheme(id) {
    if (cache[id]) return cache[id];
    const c = document.createElement('canvas'); c.width = 960; c.height = 540;
    const cx = c.getContext('2d');

    if (id === 'futbol') {
      drawTankShell(cx, '#4b9e6d', '#245238', '#8aa38c', '#3d4f3d', ctx => {
        // Stadium seats silhouette behind glass
        ctx.fillStyle = 'rgba(20, 45, 30, 0.35)';
        ctx.fillRect(110, 80, 750, 120);
        // Pitch turf & chalk lines
        inkPath(ctx, [[145, 398], [820, 396], [820, 465], [145, 465]], '#3c8f47', '#0b0d0a', 3);
        inkPath(ctx, [[165, 424], [800, 422]], null, '#f3f7e8', 4, false);
        ctx.beginPath(); ctx.ellipse(480, 423, 85, 16, 0, 0, 7); ctx.strokeStyle = '#f3f7e8'; ctx.lineWidth = 3.5; ctx.stroke();
        // Goalpost & torn net on left
        inkPath(ctx, [[175, 405], [175, 255], [275, 250], [275, 402]], null, '#f5f7f0', 6, false);
        inkPath(ctx, [[175, 255], [135, 280], [142, 412], [175, 405]], 'rgba(255,255,255,0.16)', '#0b0d0a', 2.5);
        for (let y = 270; y < 400; y += 22) inkPath(ctx, [[140, y], [272, y - 5]], null, 'rgba(240,245,235,0.45)', 1.5, false);
        // Corner flag & deflated mutant ball
        inkPath(ctx, [[760, 410], [768, 305]], null, '#f5f7f0', 4, false);
        inkPath(ctx, [[768, 305], [808, 318], [766, 334]], '#ff4a38', '#0b0d0a', 2.5);
        ctx.beginPath(); ctx.arc(620, 406, 26, 0, 7); ctx.fillStyle = '#f7f5e6'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#0b0d0a'; ctx.stroke();
        inkPath(ctx, [[612, 396], [628, 396], [632, 410], [620, 418], [608, 410]], '#1a1c18', '#0b0d0a', 1.5);
      });
    } else if (id === 'rock') {
      drawTankShell(cx, '#6b3a78', '#251430', '#5a5063', '#27222b', ctx => {
        // Stage spotlights
        [[260, '#ff4d94'], [690, '#7a5cff']].forEach(([sx, col]) => {
          const lg = ctx.createLinearGradient(sx, 75, sx, 410);
          lg.addColorStop(0, col + '66'); lg.addColorStop(1, 'transparent');
          ctx.fillStyle = lg; inkPath(ctx, [[sx - 20, 75], [sx + 20, 75], [sx + 130, 420], [sx - 130, 420]], lg, null, 0);
        });
        // Giant speaker amp
        inkPath(ctx, [[175, 250], [295, 245], [300, 412], [180, 418]], '#262429', '#0b0d0a', 3.5);
        [295, 368].forEach(cy => {
          ctx.beginPath(); ctx.arc(238, cy, 29, 0, 7); ctx.fillStyle = '#4f4a57'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#0b0d0a'; ctx.stroke();
          ctx.beginPath(); ctx.arc(238, cy, 10, 0, 7); ctx.fillStyle = '#141317'; ctx.fill();
        });
        // Broken electric guitar stuck in gravel
        ctx.save(); ctx.translate(710, 355); ctx.rotate(0.28);
        inkPath(ctx, [[-8, -115], [8, -115], [10, 10], [-10, 10]], '#c9975b', '#0b0d0a', 2.8);
        inkPath(ctx, [[-34, 6], [32, -8], [40, 56], [-4, 66], [-42, 46]], '#e62e3d', '#0b0d0a', 3.2);
        ctx.restore();
        // Torn rock poster
        inkPath(ctx, [[430, 145], [535, 138], [530, 235], [425, 240]], '#e8d77d', '#0b0d0a', 2.8);
        ctx.fillStyle = '#141414'; ctx.font = 'bold 20px Bangers, sans-serif'; ctx.fillText('MUTANT', 448, 178); ctx.fillText('ROCK!!', 452, 206);
      });
    } else if (id === 'nuclear') {
      drawTankShell(cx, '#749635', '#2a3d14', '#6d755a', '#292e22', ctx => {
        // Ruined city silhouette
        [[140, 190, 75], [225, 140, 65], [315, 210, 80], [640, 160, 70], [720, 200, 85]].forEach(([bx, by, bw]) => {
          inkPath(ctx, [[bx, 415], [bx, by], [bx + bw * 0.4, by + 18], [bx + bw, by - 8], [bx + bw, 415]], 'rgba(28,36,20,0.65)', '#0b0d0a', 2.5);
        });
        // Yellow toxic barrel dripping green slime
        inkPath(ctx, [[215, 315], [295, 310], [302, 415], [222, 420]], '#f0c428', '#0b0d0a', 3.5);
        inkPath(ctx, [[218, 345], [297, 340]], null, '#0b0d0a', 3, false);
        ctx.beginPath(); ctx.arc(260, 368, 16, 0, 7); ctx.fillStyle = '#141412'; ctx.fill();
        inkPath(ctx, [[228, 315], [248, 348], [262, 326], [278, 354], [292, 312]], '#9eff2e', '#0b0d0a', 2);
        // Broken pipe on right
        inkPath(ctx, [[715, 260], [835, 245], [835, 295], [722, 305]], '#5e6b5b', '#0b0d0a', 3.2);
        inkPath(ctx, [[718, 304], [734, 365], [752, 302]], '#9eff2e', '#0b0d0a', 2.2);
      });
    } else if (id === 'carcel') {
      drawTankShell(cx, '#63787a', '#283436', '#697073', '#323638', ctx => {
        // Brick cell wall lines & tally marks
        ctx.strokeStyle = 'rgba(15,20,22,0.35)'; ctx.lineWidth = 2;
        for (let y = 110; y < 400; y += 36) { ctx.beginPath(); ctx.moveTo(110, y); ctx.lineTo(850, y); ctx.stroke(); }
        ctx.strokeStyle = '#e8e4cc'; ctx.lineWidth = 2.5;
        for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(220 + k * 9, 175); ctx.lineTo(220 + k * 9, 202); ctx.stroke(); }
        ctx.beginPath(); ctx.moveTo(214, 194); ctx.moveTo(214, 194); ctx.lineTo(254, 182); ctx.stroke();
        // Hanging interrogation lamp
        inkPath(ctx, [[480, 68], [480, 122]], null, '#141414', 4, false);
        inkPath(ctx, [[445, 138], [515, 138], [492, 118], [468, 118]], '#4c5254', '#0b0d0a', 3);
        const lg = ctx.createRadialGradient(480, 150, 8, 480, 230, 160);
        lg.addColorStop(0, 'rgba(255,240,160,0.35)'); lg.addColorStop(1, 'transparent');
        ctx.fillStyle = lg; ctx.fillRect(300, 135, 360, 260);
        // Iron bars in background + ball & chain on gravel
        for (let x = 180; x <= 790; x += 86) inkPath(ctx, [[x, 72], [x - 5, 455]], null, 'rgba(22,26,28,0.65)', 8, false);
        ctx.beginPath(); ctx.arc(715, 405, 28, 0, 7); ctx.fillStyle = '#2c3033'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = '#0b0d0a'; ctx.stroke();
      });
    } else if (id === 'cabaret') {
      drawTankShell(cx, '#943567', '#381028', '#c43b70', '#3d1527', ctx => {
        // Velvet curtains on sides
        inkPath(ctx, [[108, 74], [225, 74], [190, 260], [215, 450], [148, 455]], '#8c173e', '#0b0d0a', 3.5);
        inkPath(ctx, [[855, 68], [735, 68], [770, 260], [745, 445], [810, 452]], '#8c173e', '#0b0d0a', 3.5);
        // Disco ball
        inkPath(ctx, [[480, 68], [480, 118]], null, '#141414', 3, false);
        ctx.beginPath(); ctx.arc(480, 138, 28, 0, 7); ctx.fillStyle = '#d8f0ff'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#0b0d0a'; ctx.stroke();
        // Neon heart sign + velvet heart couch
        ctx.strokeStyle = '#ff4de1'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(466, 215, 16, Math.PI, 0); ctx.arc(494, 215, 16, Math.PI, 0); ctx.lineTo(480, 248); ctx.closePath(); ctx.stroke();
        inkPath(ctx, [[610, 395], [645, 360], [685, 378], [725, 360], [755, 395], [740, 425], [625, 425]], '#e62e6b', '#0b0d0a', 3.2);
        // Lipstick kiss print
        ctx.fillStyle = 'rgba(255, 45, 105, 0.55)'; ctx.font = 'bold 28px serif'; ctx.fillText('💋', 265, 195);
      });
    } else if (id === 'espacio') {
      drawTankShell(cx, '#22386b', '#0d1429', '#7f8da6', '#1c202e', ctx => {
        // Stars & ringed planet
        ctx.fillStyle = '#fff9c4';
        for (let i = 0; i < 36; i++) { ctx.beginPath(); ctx.arc(130 + (i * 97) % 700, 88 + (i * 53) % 240, (i % 3) + 1.2, 0, 7); ctx.fill(); }
        ctx.beginPath(); ctx.arc(680, 165, 46, 0, 7); ctx.fillStyle = '#d97b43'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#0b0d0a'; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(680, 168, 86, 16, -0.25, 0, 7); ctx.strokeStyle = '#ffe28f'; ctx.lineWidth = 6; ctx.stroke();
        // Crashed UFO & Area 51 sign
        ctx.save(); ctx.translate(250, 385); ctx.rotate(-0.22);
        inkPath(ctx, [[-65, 0], [65, 0], [40, 18], [-40, 18]], '#8b9ba8', '#0b0d0a', 3);
        ctx.beginPath(); ctx.ellipse(0, -4, 34, 20, 0, Math.PI, 0); ctx.fillStyle = '#75ffcf'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#0b0d0a'; ctx.stroke();
        ctx.restore();
        inkPath(ctx, [[725, 415], [725, 335]], null, '#8c8c8c', 4, false);
        inkPath(ctx, [[690, 305], [765, 305], [765, 342], [690, 342]], '#ffd34e', '#0b0d0a', 2.8);
        ctx.fillStyle = '#141414'; ctx.font = 'bold 14px Bangers, sans-serif'; ctx.fillText('AREA 51', 702, 329);
      });
    } else if (id === 'oficina') {
      drawTankShell(cx, '#6b8f94', '#314447', '#80878a', '#3c4042', ctx => {
        // Office blinds & wall clock at 17:59
        for (let y = 95; y < 220; y += 16) inkPath(ctx, [[150, y], [380, y]], null, 'rgba(235,245,245,0.35)', 4, false);
        ctx.beginPath(); ctx.arc(690, 155, 34, 0, 7); ctx.fillStyle = '#f7f5e8'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = '#0b0d0a'; ctx.stroke();
        inkPath(ctx, [[690, 155], [690, 134]], null, '#0b0d0a', 3, false); inkPath(ctx, [[690, 155], [712, 162]], null, '#d93829', 2.5, false);
        // Crooked submerged desk + CRT monitor + BOSS mug
        inkPath(ctx, [[190, 355], [380, 368], [375, 418], [185, 412]], '#9e7247', '#0b0d0a', 3.2);
        inkPath(ctx, [[220, 290], [305, 295], [300, 355], [215, 350]], '#d4d0bc', '#0b0d0a', 3);
        inkPath(ctx, [[230, 300], [295, 304], [291, 342], [226, 338]], '#265c4b', '#0b0d0a', 2);
        inkPath(ctx, [[328, 335], [358, 337], [356, 366], [326, 364]], '#f5f5f0', '#0b0d0a', 2.5);
        // Floating papers
        [[560, 260, 0.3], [630, 310, -0.4]].forEach(([px, py, rot]) => {
          ctx.save(); ctx.translate(px, py); ctx.rotate(rot);
          inkPath(ctx, [[-18, -22], [18, -22], [18, 22], [-18, 22]], '#f7f5e8', '#0b0d0a', 2.2);
          ctx.restore();
        });
      });
    }

    cache[id] = c.toDataURL('image/png');
    return cache[id];
  }

  Pecera.Peceras = { THEMES, renderTheme };
})();