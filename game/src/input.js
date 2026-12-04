// Starlight Cartographer — keyboard and mouse input, with click-to-set-waypoint.

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    thrust: false,
    boost: false,
    brake: false,
    rotateLeft: false,
    rotateRight: false,
    scanHeld: false,
    refuelHeld: false,
    waypoint: null,
    clicked: null,
    mouse: { x: 0, y: 0 },
  };

  const KEY_ACTIONS = {
    KeyW: 'thrust', ArrowUp: 'thrust',
    KeyS: 'brake', ArrowDown: 'brake',
    KeyA: 'rotateLeft', ArrowLeft: 'rotateLeft',
    KeyD: 'rotateRight', ArrowRight: 'rotateRight',
    ShiftLeft: 'boost', ShiftRight: 'boost',
    KeyE: 'scanHeld',
    KeyR: 'refuelHeld',
  };

  window.addEventListener('keydown', (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    input.keys.add(event.code);
    const action = KEY_ACTIONS[event.code];
    if (action) input[action] = true;
    if (event.code === 'Space') input.thrust = true;
  });

  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
    const action = KEY_ACTIONS[event.code];
    if (action) input[action] = false;
    if (event.code === 'Space') input.thrust = false;
  });

  window.addEventListener('blur', () => {
    input.keys.clear();
    input.thrust = false;
    input.boost = false;
    input.brake = false;
    input.rotateLeft = false;
    input.rotateRight = false;
    input.scanHeld = false;
    input.refuelHeld = false;
  });

  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
  });

  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.clicked = {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    };
  });

  return input;
}

export function consumeClick(input) {
  const click = input.clicked;
  input.clicked = null;
  return click;
}
