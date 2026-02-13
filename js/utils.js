export const uid = () => crypto.randomUUID();

export function toast(msg) {
  const div = document.createElement("div");
  div.style.cssText = `
    position: fixed; bottom: 20px; left: 50%; transform: translateX(-50%);
    background: #333; color: white; padding: 10px 20px; border-radius: 20px;
    z-index: 1000; box-shadow: 0 4px 10px rgba(0,0,0,0.5); font-weight: bold;
  `;
  div.textContent = msg;
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 2500);
}

export function calcOVR(p) {
  // Simple Average
  return Math.round((p.spd + p.sho + p.pas + p.def + p.phy) / 5);
}

export function downloadImage(canvas, filename) {
  const link = document.createElement("a");
  link.download = filename;
  link.href = canvas.toDataURL();
  link.click();
}