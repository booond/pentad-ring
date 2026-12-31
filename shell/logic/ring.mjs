// The Ring: a round menu of your own actions that opens under the pointer.
// This module holds its config document (ring.json), its geometry and the rule that turns a pointer
// position into a choice. Qt-free; Ring.qml runs the choices and ring/RingView.qml draws them.
//
// Written for the QML JavaScript engine too: no object spread, no flat/flatMap, no `??`.
import { canonical } from './keys.mjs';

export const SCHEMA_VERSION = 1;
// Eight compass places, clockwise from the top. A place keeps its direction when its neighbours
// are empty, so the hand can learn where an action lives.
export const SLOTS = 8;
// A group opens as a second ring outside its piece; five pieces fit beside it without crowding.
export const MAX_GROUP = 5;
export const KINDS = Object.freeze(['app', 'command', 'keys', 'group']);
const APP_ID = /^[A-Za-z0-9][A-Za-z0-9._+-]{0,127}$/;
const MAX_LABEL = 40;
const MAX_COMMAND = 400;

// Radii in pixels at scale 1. `dead` is the calm middle where nothing is chosen.
export const GEOMETRY = Object.freeze({
  inner: 40, outer: 112, subInner: 120, subOuter: 176, gap: 4, round: 5, dead: 28,
  iconRadius: 76, subIconRadius: 148, labelGap: 18, lift: 4,
  subStep: 25 * Math.PI / 180,
});

// The icons a group or a command can carry, by name; each is icons/<name>.svg.
export const ICON_NAMES = Object.freeze([
  'apps', 'capture', 'text', 'translate', 'tools', 'code', 'keyboard', 'folder', 'web',
  'link', 'star', 'bolt', 'music', 'image', 'video', 'chat', 'game', 'settings',
  'tune', 'power', 'lock', 'search', 'play', 'previous', 'next', 'volume', 'mute',
]);

function iconFile(name, fallback) {
  return (ICON_NAMES.indexOf(name) >= 0 ? name : fallback) + '.svg';
}

function freezeItem(item) {
  if (item && item.kind === 'group') return Object.freeze(Object.assign({}, item, { items: Object.freeze(item.items.map(freezeItem)) }));
  return item ? Object.freeze(Object.assign({}, item)) : null;
}

// What a new ring holds. Everything here is a plain command, so it works on any desktop; a program
// that is missing (playerctl, wpctl) only makes its own piece do nothing.
export const DEFAULT_SLOTS = Object.freeze([
  { kind: 'command', label: 'Home folder', icon: 'folder', command: 'xdg-open "$HOME"' },
  { kind: 'command', label: 'Web', icon: 'web', command: 'xdg-open https://duckduckgo.com' },
  { kind: 'group', label: 'Media', icon: 'music', items: [
    { kind: 'command', label: 'Previous', icon: 'previous', command: 'playerctl previous' },
    { kind: 'command', label: 'Play or pause', icon: 'play', command: 'playerctl play-pause' },
    { kind: 'command', label: 'Next', icon: 'next', command: 'playerctl next' }] },
  null,
  { kind: 'command', label: 'Edit this ring', icon: 'tune', command: 'pentad-ring edit' },
  null,
  { kind: 'group', label: 'Sound', icon: 'volume', items: [
    { kind: 'command', label: 'Quieter', icon: 'volume', command: 'wpctl set-volume @DEFAULT_AUDIO_SINK@ 5%-' },
    { kind: 'command', label: 'Mute', icon: 'mute', command: 'wpctl set-mute @DEFAULT_AUDIO_SINK@ toggle' },
    { kind: 'command', label: 'Louder', icon: 'volume', command: 'wpctl set-volume -l 1 @DEFAULT_AUDIO_SINK@ 5%+' }] },
  { kind: 'command', label: 'Lock screen', icon: 'lock', command: 'loginctl lock-session' },
].map(freezeItem));

export const APPEARANCES = Object.freeze(['auto', 'dark', 'light']);
export const DEFAULT_LOOK = Object.freeze({ appearance: 'auto', accent: '', reducedMotion: false });

export const defaults = Object.freeze({ schemaVersion: SCHEMA_VERSION, look: DEFAULT_LOOK, slots: DEFAULT_SLOTS });

function text(value, limit, what) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw new Error('Invalid ring ' + what);
  const clean = value.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim();
  if (clean.length > limit) throw new Error('Ring ' + what + ' is too long');
  return clean;
}

function parseItem(input, nested) {
  if (input === null || input === undefined) return null;
  if (typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid ring piece');
  const kind = input.kind;
  if (kind === 'app') {
    if (typeof input.id !== 'string' || !APP_ID.test(input.id)) throw new Error('Invalid ring app');
    return { kind: kind, id: input.id };
  }
  if (kind === 'command') {
    const command = text(input.command, MAX_COMMAND, 'command');
    const out = { kind: kind, command: command, label: text(input.label, MAX_LABEL, 'label') };
    const icon = text(input.icon, 32, 'icon');
    if (icon && ICON_NAMES.indexOf(icon) >= 0) out.icon = icon;
    return out;
  }
  if (kind === 'keys') {
    const combo = input.combo === '' || input.combo === undefined ? '' : canonical(input.combo);
    if (input.combo && !combo) throw new Error('Invalid ring keys');
    const keysIcon = text(input.icon, 32, 'icon');
    return { kind: kind, combo: combo, label: text(input.label, MAX_LABEL, 'label'), icon: ICON_NAMES.indexOf(keysIcon) >= 0 ? keysIcon : 'keyboard' };
  }
  if (kind === 'group') {
    if (nested) throw new Error('A ring group cannot hold a group');
    const items = input.items === undefined ? [] : input.items;
    if (!Array.isArray(items) || items.length > MAX_GROUP) throw new Error('Invalid ring group');
    const out = { kind: kind, label: text(input.label, MAX_LABEL, 'label'),
      items: items.map(function(item) { return parseItem(item, true); }).filter(function(item) { return item !== null; }) };
    const icon = text(input.icon, 32, 'icon');
    out.icon = icon && ICON_NAMES.indexOf(icon) >= 0 ? icon : 'apps';
    return out;
  }
  throw new Error('Unknown ring piece');
}

// { appearance, accent, reducedMotion }; accent '' is the built-in one of the appearance.
function parseLook(input) {
  if (input === undefined) return Object.assign({}, DEFAULT_LOOK);
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Invalid ring look');
  const appearance = input.appearance === undefined ? DEFAULT_LOOK.appearance : input.appearance;
  if (APPEARANCES.indexOf(appearance) < 0) throw new Error('Ring appearance must be auto, dark or light');
  const accent = input.accent === undefined ? '' : input.accent;
  if (typeof accent !== 'string' || (accent !== '' && !/^#[0-9a-f]{6}$/i.test(accent))) throw new Error('Ring accent must be a colour like #869677');
  return { appearance: appearance, accent: accent, reducedMotion: input.reducedMotion === true };
}

// { schemaVersion: 1, look, slots: [piece | null x 8] }. A document without `slots` is a new ring.
export function parseRing(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new Error('Ring must be an object');
  if (input.schemaVersion !== undefined && input.schemaVersion !== SCHEMA_VERSION) throw new Error('Unsupported ring version');
  const look = parseLook(input.look);
  if (input.slots === undefined) return { schemaVersion: SCHEMA_VERSION, look: look, slots: DEFAULT_SLOTS.slice() };
  if (!Array.isArray(input.slots) || input.slots.length > SLOTS) throw new Error('Invalid ring');
  const slots = input.slots.map(function(item) { return parseItem(item, false); });
  while (slots.length < SLOTS) slots.push(null);
  return { schemaVersion: SCHEMA_VERSION, look: look, slots: slots };
}

// The text of ring.json as a document. Throws with a reason a person can act on.
export function readRing(source) {
  let input;
  try {
    input = JSON.parse(source);
  } catch (error) {
    throw new Error('ring.json is not valid JSON: ' + error.message);
  }
  return parseRing(input);
}

// How a piece shows: { label, icon, ready }. `icon` is a file under icons/, or '' for an app, whose
// icon the view takes from its desktop entry. `ready` is false for a piece that cannot run: an empty
// command, or a key combination where the compositor cannot press keys (`sendsKeys` false).
export function describe(item, sendsKeys) {
  if (!item) return { label: '', icon: '', ready: false };
  if (item.kind === 'app') return { label: item.id.replace(/\.desktop$/, ''), icon: '', ready: true };
  if (item.kind === 'command') return { label: item.label || item.command, icon: iconFile(item.icon, 'code'), ready: item.command !== '' };
  if (item.kind === 'keys')
    return { label: item.label || item.combo.split('+').join(' + '), icon: iconFile(item.icon, 'keyboard'),
      ready: sendsKeys === true && sendKeys(item.combo) !== null };
  return { label: item.label || 'Group', icon: iconFile(item.icon, 'apps'), ready: item.items.length > 0 };
}

// Keyboard traversal follows runnable pieces, without moving the user's fixed
// compass slots. Groups with no available children are not keyboard destinations.
function keyboardReady(item, sendsKeys) {
  return !!item && (item.kind === 'group'
    ? item.items.some(child => describe(child, sendsKeys).ready)
    : describe(item, sendsKeys).ready);
}

function keyboardIndex(items, current, by, sendsKeys) {
  const count = items.length;
  if (!count) return -1;
  const direction = by < 0 ? -1 : 1;
  const start = current >= 0 && current < count ? current : (direction > 0 ? -1 : 0);
  for (let offset = 1; offset <= count; offset++) {
    const index = (start + direction * offset + count) % count;
    if (keyboardReady(items[index], sendsKeys)) return index;
  }
  return -1;
}

export function keyboardStep(choice, slots, by, sendsKeys) {
  const group = slots[choice.group];
  if (choice.sub >= 0 && group && group.kind === 'group') {
    const sub = keyboardIndex(group.items, choice.sub, by, sendsKeys);
    if (sub >= 0) return { slot: choice.group, sub, group: choice.group };
  }
  const slot = keyboardIndex(slots, choice.slot, by, sendsKeys);
  return slot < 0 ? { slot: -1, sub: -1, group: -1 }
    : { slot, sub: -1, group: slots[slot].kind === 'group' ? slot : -1 };
}

export function keyboardEnterGroup(choice, slots, sendsKeys) {
  const group = slots[choice.group];
  if (choice.sub >= 0 || !group || group.kind !== 'group') return choice;
  const sub = keyboardIndex(group.items, -1, 1, sendsKeys);
  return sub < 0 ? choice : { slot: choice.group, sub, group: choice.group };
}

export function keyboardBack(choice, slots) {
  const group = slots[choice.group];
  if (choice.sub < 0) return choice;
  return group && group.kind === 'group'
    ? { slot: choice.group, sub: -1, group: choice.group }
    : { slot: -1, sub: -1, group: -1 };
}

// ---- geometry ----

export function slotAngle(index) {
  return -Math.PI / 2 + index * 2 * Math.PI / SLOTS;
}

// The direction of piece `index` of a group of `count` at place `slot`: fanned around the group's own.
export function subAngle(slot, index, count) {
  return slotAngle(slot) + (index - (count - 1) / 2) * GEOMETRY.subStep;
}

function point(radius, angle) {
  return (radius * Math.cos(angle)).toFixed(2) + ' ' + (radius * Math.sin(angle)).toFixed(2);
}

// The outline of a ring piece between two directions and two radii, as an SVG path around (0, 0).
// Neighbours keep a straight gap of `gap` pixels between them. The outline is drawn `round` pixels
// inside the piece; a round-joined stroke of twice that width gives the piece its rounded corners.
export function piecePath(from, to, inner, outer, gap, round) {
  const half = gap / 2 + round;
  const ri = inner + round;
  const ro = outer - round;
  const di = Math.asin(Math.min(1, half / ri));
  const d = Math.asin(Math.min(1, half / ro));
  return 'M ' + point(ri, from + di) + ' L ' + point(ro, from + d)
    + ' A ' + ro + ' ' + ro + ' 0 0 1 ' + point(ro, to - d)
    + ' L ' + point(ri, to - di) + ' A ' + ri + ' ' + ri + ' 0 0 0 ' + point(ri, from + di) + ' Z';
}

export function slotPath(index) {
  const half = Math.PI / SLOTS;
  const angle = slotAngle(index);
  return piecePath(angle - half, angle + half, GEOMETRY.inner, GEOMETRY.outer, GEOMETRY.gap, GEOMETRY.round);
}

export function subPath(slot, index, count) {
  const angle = subAngle(slot, index, count);
  const half = GEOMETRY.subStep / 2;
  return piecePath(angle - half, angle + half, GEOMETRY.subInner, GEOMETRY.subOuter, GEOMETRY.gap, GEOMETRY.round);
}

// The lit rim of the chosen piece: an arc just inside its outer edge.
export function rimPath(angle, halfSpan, radius) {
  const from = angle - halfSpan;
  const to = angle + halfSpan;
  return 'M ' + point(radius, from) + ' A ' + radius + ' ' + radius + ' 0 0 1 ' + point(radius, to);
}

function angleBetween(a, b) {
  let diff = (a - b) % (2 * Math.PI);
  if (diff > Math.PI) diff -= 2 * Math.PI;
  if (diff < -Math.PI) diff += 2 * Math.PI;
  return diff;
}

// The piece of a group under direction `angle`, or -1 outside its fan.
function subAt(angle, slot, count) {
  if (count <= 0) return -1;
  const offset = angleBetween(angle, slotAngle(slot)) / GEOMETRY.subStep + (count - 1) / 2;
  const index = Math.round(offset);
  // Half a piece of forgiveness past either end of the fan.
  if (offset < -1 || offset > count) return -1;
  return Math.max(0, Math.min(count - 1, index));
}

// What the pointer at (dx, dy) from the centre chooses: { slot, sub, group }.
//   slot   the place pointed at, or -1 in the calm middle and over an empty place
//   group  the place whose group is open (its second ring shows), or -1
//   sub    the piece of that group pointed at, or -1
// Only the direction picks a place; the distance matters twice: the middle chooses nothing, and
// past the first ring an open group keeps the pointer, so its fan can be wider than its own place.
// `openGroup` is the group that was open before this move.
export function pick(dx, dy, slots, openGroup) {
  const none = { slot: -1, sub: -1, group: -1 };
  const distance = Math.sqrt(dx * dx + dy * dy);
  if (distance < GEOMETRY.dead) return none;
  const angle = Math.atan2(dy, dx);
  const outside = distance >= GEOMETRY.subInner - GEOMETRY.gap;
  if (outside && openGroup >= 0 && slots[openGroup] && slots[openGroup].kind === 'group')
    return { slot: openGroup, sub: subAt(angle, openGroup, slots[openGroup].items.length), group: openGroup };
  const step = 2 * Math.PI / SLOTS;
  const slot = ((Math.round((angle + Math.PI / 2) / step) % SLOTS) + SLOTS) % SLOTS;
  const item = slots[slot];
  if (!item) return none;
  if (item.kind !== 'group') return { slot: slot, sub: -1, group: -1 };
  return { slot: slot, sub: outside ? subAt(angle, slot, item.items.length) : -1, group: slot };
}

// The piece a choice runs, or null: a group itself runs nothing.
export function chosen(choice, slots) {
  if (!choice || choice.slot < 0) return null;
  const item = slots[choice.slot];
  if (!item) return null;
  if (item.kind !== 'group') return item;
  return choice.sub >= 0 && choice.sub < item.items.length ? item.items[choice.sub] : null;
}

// Where the ring's centre goes so the whole ring, with an open group, stays on a screen of
// `width` x `height`: the pointer's place, pulled in from the edges.
export function centreFor(x, y, width, height) {
  const margin = GEOMETRY.subOuter + 8;
  const fit = function(value, size) {
    return size < margin * 2 ? size / 2 : Math.max(margin, Math.min(size - margin, value));
  };
  return { x: Math.round(fit(x, width)), y: Math.round(fit(y, height)) };
}

// Where the name of the chosen piece sits: beside it, away from the centre.
// `side` is 'left' | 'right' | 'above' | 'below' of the anchor point.
export function labelPlace(angle, outerRadius) {
  const radius = outerRadius + GEOMETRY.labelGap;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const side = cos > 0.35 ? 'right' : cos < -0.35 ? 'left' : sin < 0 ? 'above' : 'below';
  return { x: radius * cos, y: radius * sin, side: side };
}

// The Hyprland arguments that press `combo` in the focused window: { mods: 'CTRL SHIFT', key: 'code:55' }.
// Keys are sent by position (X keycode), so they work on any keyboard layout.
const SEND_CODES = { Space: 65, Tab: 23, Escape: 9, Backspace: 22, Return: 36, Enter: 36, Insert: 118, Delete: 119,
  Print: 107, Home: 110, End: 115, Left: 113, Right: 114, Up: 111, Down: 116, PageUp: 112, PageDown: 117,
  '-': 20, '=': 21, '[': 34, ']': 35, ';': 47, '\'': 48, '`': 49, '\\': 51, ',': 59, '.': 60, '/': 61 };
'1234567890'.split('').forEach(function(digit, index) { SEND_CODES[digit] = 10 + index; });
'QWERTYUIOP'.split('').forEach(function(letter, index) { SEND_CODES[letter] = 24 + index; });
'ASDFGHJKL'.split('').forEach(function(letter, index) { SEND_CODES[letter] = 38 + index; });
'ZXCVBNM'.split('').forEach(function(letter, index) { SEND_CODES[letter] = 52 + index; });
[67, 68, 69, 70, 71, 72, 73, 74, 75, 76, 95, 96].forEach(function(code, index) { SEND_CODES['F' + (index + 1)] = code; });

export function sendKeys(combo) {
  const value = canonical(combo);
  if (!value) return null;
  const parts = value.split('+');
  const key = parts.pop();
  if (!Object.prototype.hasOwnProperty.call(SEND_CODES, key)) return null;
  return { mods: parts.map(function(mod) { return mod.toUpperCase(); }).join(' '), key: 'code:' + SEND_CODES[key] };
}
