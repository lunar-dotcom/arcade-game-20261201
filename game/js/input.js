// Keyboard and mouse state. The game polls this module once a frame:
// held keys, keys pressed exactly this frame, and the mouse position in
// arena coordinates. No gameplay decision is made here.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseX = 480;
    this.mouseY = 320;
    this.mouseDown = false;
    this.mouseClicked = false;
    this.mouseButton = 0;
    this.rightClicked = false;
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });

    canvas.addEventListener('mousemove', (e) => this.updateMouse(e));
    canvas.addEventListener('mousedown', (e) => {
      this.updateMouse(e);
      this.mouseDown = true;
      this.mouseClicked = true;
      this.mouseButton = e.button;
      if (e.button === 2) this.rightClicked = true;
      if (e.button === 2) e.preventDefault();
    });
    window.addEventListener('mouseup', () => { this.mouseDown = false; });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  updateMouse(e) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    this.mouseX = (e.clientX - rect.left) * scaleX;
    this.mouseY = (e.clientY - rect.top) * scaleY;
  }

  isDown(code) {
    return this.keys.has(code);
  }

  // True only on the frame the key went down.
  justPressed(code) {
    return this.pressed.has(code);
  }

  // True only on the frame the mouse button went down.
  justClicked() {
    return this.mouseClicked;
  }

  moveX() {
    let x = 0;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
    return x;
  }

  moveY() {
    let y = 0;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) y -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) y += 1;
    return y;
  }

  // True only on the frame the right mouse button went down.
  justRightClicked() {
    return this.rightClicked;
  }

  firing() {
    return this.mouseDown || this.isDown('Space');
  }

  // Call once at the end of each frame so justPressed/justClicked last
  // exactly one frame.
  endFrame() {
    this.pressed.clear();
    this.mouseClicked = false;
    this.rightClicked = false;
  }
}
