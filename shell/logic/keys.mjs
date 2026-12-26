// Key combinations as people write them ("Ctrl+Shift+T"), brought to one spelling.
// Taken from Pentad's hotkey registry; Qt-free.
const ORDER = ['Super', 'Ctrl', 'Alt', 'Shift'];
const FUNCTION_KEY = /^(?:F\d{1,2}|Print)$/;
const MOD_ALIASES = { super: 'Super', meta: 'Super', ctrl: 'Ctrl', control: 'Ctrl', alt: 'Alt', shift: 'Shift' };
// Characters typed with Shift on a US layout, back to the key that carries them, so Super+Shift+?
// is kept as Super+Shift+/.
const SHIFTED = { '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0',
  '_': '-', '+': '=', '?': '/', '>': '.', '<': ',', ':': ';', '"': '\'', '~': '`', '{': '[', '}': ']', '|': '\\' };

// A combination in its one stored spelling ("Super+Shift+/"), or '' when it is not one.
export function canonical(combo) {
  if (typeof combo !== 'string' || combo.length > 80) return '';
  const parts = combo.split('+').map(function(part) { return part.trim(); });
  // "Super++" is Super and the plus key.
  if (parts.length >= 2 && parts[parts.length - 1] === '' && parts[parts.length - 2] === '') parts.splice(parts.length - 2, 2, '+');
  if (!parts.length || parts.some(function(part) { return part === ''; })) return '';
  let key = parts.pop();
  if (Object.prototype.hasOwnProperty.call(SHIFTED, key)) key = SHIFTED[key];
  if (key.length === 1) key = key.toUpperCase();
  const given = parts.map(function(part) { return MOD_ALIASES[part.toLowerCase()] || ''; });
  const mods = ORDER.filter(function(name) { return given.indexOf(name) >= 0; });
  if (mods.length !== parts.length) return '';
  // A letter without a modifier is typing, not a shortcut.
  if (ORDER.indexOf(key) >= 0 || (!mods.length && !FUNCTION_KEY.test(key))) return '';
  return mods.concat([key]).join('+');
}
