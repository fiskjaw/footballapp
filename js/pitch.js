export function drawPitch(ctx, w, h) {
  // Field
  ctx.fillStyle = "#2e7d32"; // Darker green for better contrast
  ctx.fillRect(0, 0, w, h);
  
  // Stripes
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  for (let i = 0; i < h; i += 60) {
    if ((i / 60) % 2 === 0) ctx.fillRect(0, i, w, 60);
  }

  // Lines
  ctx.strokeStyle = "rgba(255,255,255,0.6)";
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 20, w - 40, h - 40);
  
  // Mid Line
  ctx.beginPath(); ctx.moveTo(20, h / 2); ctx.lineTo(w - 20, h / 2); ctx.stroke();
  
  // Circle
  ctx.beginPath(); ctx.arc(w / 2, h / 2, 70, 0, Math.PI * 2); ctx.stroke();
}

export function drawPlayers(ctx, teamA, teamB, w, h) {
  const posA = [
    [0.5, 0.88], [0.25, 0.70], [0.75, 0.70], [0.5, 0.70], [0.5, 0.56]
  ];
  const posB = [
    [0.5, 0.12], [0.25, 0.30], [0.75, 0.30], [0.5, 0.30], [0.5, 0.44]
  ];

  const drawNode = (p, xRel, yRel, color) => {
    const x = w * xRel;
    const y = h * yRel;

    // Shadow
    ctx.shadowColor = "rgba(0,0,0,0.5)";
    ctx.shadowBlur = 10;
    
    // Player Dot
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI*2); ctx.fill();
    ctx.shadowBlur = 0; // Reset shadow

    // Ring
    ctx.strokeStyle = "white";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Rating (Inside Dot)
    ctx.fillStyle = "white";
    ctx.font = "bold 15px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(p.ovr, x, y);

    // Name Tag (Below)
    ctx.font = "bold 14px sans-serif";
    ctx.strokeStyle = "black"; // Stroke for readability
    ctx.lineWidth = 3;
    ctx.strokeText(p.name, x, y + 35);
    
    ctx.fillStyle = "white";
    ctx.fillText(p.name, x, y + 35);
  };

  teamA.forEach((p, i) => { if(posA[i]) drawNode(p, posA[i][0], posA[i][1], "#3b82f6"); });
  teamB.forEach((p, i) => { if(posB[i]) drawNode(p, posB[i][0], posB[i][1], "#ef4444"); });
}