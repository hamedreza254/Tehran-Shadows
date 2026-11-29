export class Input {
  constructor(canvas) {
    this.keys = new Set(); this.mouseX = 0; this.mouseY = 0; this.mouseDown = false;
    window.addEventListener('keydown', e => { this.keys.add(e.code); if (['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) e.preventDefault(); });
    window.addEventListener('keyup', e => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    document.addEventListener('mousemove', e => { if (document.pointerLockElement === canvas) { this.mouseX += e.movementX; this.mouseY += e.movementY; } });
    canvas.addEventListener('mousedown', () => this.mouseDown = true);
    window.addEventListener('mouseup', () => this.mouseDown = false);
    this.canvas = canvas;
  }
  down(code) { return this.keys.has(code); }
  consumeMouse(target) { target.x=this.mouseX;target.y=this.mouseY;this.mouseX=this.mouseY=0;return target; }
  lock() { this.canvas.requestPointerLock?.(); }
  unlock() { if (document.pointerLockElement) document.exitPointerLock?.(); }
}
