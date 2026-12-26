import QtQuick
import Quickshell
import Quickshell.Hyprland

// What the ring can do only on Hyprland. Loaded only there, so other compositors never import it.
Scope {
    id: root
    readonly property string socketPath: String(Hyprland.requestSocketPath || '')
    signal pressed
    signal released

    function canonicalAddress(value) {
        const text = String(value || '').toLowerCase().replace(/^0x/, '');
        return /^[0-9a-f]{1,16}$/.test(text) ? '0x' + text : '';
    }
    function activeWindow() {
        const active = Hyprland.activeToplevel;
        return active ? root.canonicalAddress(active.address) : '';
    }
    // Presses a shortcut in one window, e.g. sendShortcut('CTRL', 'code:55', '0x1a2b') pastes there.
    function sendShortcut(mods, key, address) {
        const target = root.canonicalAddress(address);
        if (!target || !/^[A-Z ]*$/.test(mods) || !/^code:\d{1,3}$/.test(key))
            return;
        Hyprland.dispatch(Hyprland.usingLua
            ? 'hl.dsp.send_shortcut({ mods = ' + JSON.stringify(mods) + ', key = ' + JSON.stringify(key)
                + ', window = ' + JSON.stringify('address:' + target) + ' })'
            : 'sendshortcut ' + mods + ', ' + key + ', address:' + target);
    }

    // bind = SUPER, grave, global, pentad-ring:open
    GlobalShortcut {
        appid: "pentad-ring"
        name: "open"
        description: "Hold to open the ring, let go to run"
        onPressed: root.pressed()
        onReleased: root.released()
    }
}
