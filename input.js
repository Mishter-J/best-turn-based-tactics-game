// input.js — mouse and keyboard, translated into tile intents for main.js.
import { COLS, ROWS, TILE } from "./board.js";

export function tileFromEvent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * COLS);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * ROWS);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y };
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener("mousemove", (event) => {
    const tile = tileFromEvent(canvas, event);
    if (tile) handlers.onHover(tile);
  });
  canvas.addEventListener("click", (event) => {
    const tile = tileFromEvent(canvas, event);
    if (tile) handlers.onTile(tile);
  });
  canvas.addEventListener("contextmenu", (event) => {
    event.preventDefault();
    handlers.onCancel();
  });
  window.addEventListener("keydown", (event) => {
    const k = event.key.toLowerCase();
    const moves = {
      arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1],
      arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0],
    };
    if (moves[k]) {
      event.preventDefault();
      handlers.onCursor(moves[k][0], moves[k][1]);
    } else if (k === "enter" || k === " ") {
      event.preventDefault();
      handlers.onConfirm();
    } else if (k === "escape") handlers.onCancel();
    else if (k === "q") handlers.onAbility();
    else if (k === "e") handlers.onWait();
    else if (k === "r") handlers.onRestart();
    else if (k === "tab") {
      event.preventDefault();
      handlers.onInspectNext();
    }
  });
  void TILE;
}
