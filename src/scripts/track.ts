/** Hace que las pupilas de las caritas con clase .track sigan el puntero */
export function trackPupils() {
  const faces = () => document.querySelectorAll<SVGSVGElement>('svg.face.track');
  window.addEventListener('pointermove', (e) => {
    faces().forEach((svg) => {
      const r = svg.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.42;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const d = Math.hypot(dx, dy) || 1;
      const k = Math.min(4.5, d / 40);
      svg.querySelectorAll<SVGGElement>('.pupil').forEach((p) => {
        p.style.transform = `translate(${(dx / d) * k}px, ${(dy / d) * k}px)`;
      });
    });
  });
}
