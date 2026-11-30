// Keyboard and mouse input for Blacktide.
// Keys are tracked by code (KeyA, ArrowLeft, Space, ...). `pressed` holds
// edge-triggered presses and is cleared once per frame by the game loop,
// so a tap fires exactly one action. Clicks carry canvas coordinates.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.down = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, clickX: 0, clickY: 0 };
    this.anyKey = false;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.code);
      this.down.add(event.code);
      this.anyKey = true;
    });
    window.addEventListener('keyup', (event) => {
      this.down.delete(event.code);
    });
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
    });
    canvas.addEventListener('mousedown', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouse.y = (event.clientY - rect.top) * (canvas.height / rect.height);
      this.mouse.clicked = true;
      this.mouse.clickX = this.mouse.x;
      this.mouse.clickY = this.mouse.y;
      this.anyKey = true;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  isDown(code) {
    return this.down.has(code);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  // Left / right helm: A or Left turns port, D or Right turns starboard.
  helm() {
    let h = 0;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) h -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) h += 1;
    return h;
  }

  // Sail trim: W / Up hoists more sail, S / Down strikes sail.
  sailTrim() {
    let s = 0;
    if (this.wasPressed('KeyW') || this.wasPressed('ArrowUp')) s += 1;
    if (this.wasPressed('KeyS') || this.wasPressed('ArrowDown')) s -= 1;
    return s;
  }

  consumeClick() {
    if (!this.mouse.clicked) return null;
    this.mouse.clicked = false;
    return { x: this.mouse.clickX, y: this.mouse.clickY };
  }

  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
    this.anyKey = false;
  }
}

// A point-in-rectangle test for the canvas buttons the game draws.
export function hitRect(point, rect) {
  return point !== null && point.x >= rect.x && point.x <= rect.x + rect.w && point.y >= rect.y && point.y <= rect.y + rect.h;
}
