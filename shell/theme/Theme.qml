pragma Singleton
import QtQuick
import QtQml

// The ring's colours: Pentad's dark and light palettes, reduced to what the ring draws.
// `look` is the `look` part of ring.json (logic/ring.mjs).
QtObject {
    id: root
    property var look: ({ appearance: "auto", accent: "", reducedMotion: false })
    // "auto" follows the desktop; a desktop that does not say gets the dark ring.
    readonly property bool light: look.appearance === "light"
        || (look.appearance === "auto" && Application.styleHints.colorScheme === Qt.ColorScheme.Light)
    readonly property bool reducedMotion: look.reducedMotion
    readonly property QtObject tokens: QtObject {
        readonly property color surface: root.light ? "#F9FAF7" : "#0D0F0D"
        readonly property color surfaceOverlay: root.light ? "#E2E6DD" : "#242A22"
        readonly property color text: root.light ? "#161A15" : "#F2F4F1"
        readonly property color textMuted: root.light ? "#555E51" : "#989F93"
        readonly property color textStrong: Qt.alpha(text, 0.8)
        readonly property color textFaint: Qt.alpha(text, root.light ? 0.35 : 0.45)
        readonly property color accent: root.look.accent !== "" ? root.look.accent : root.light ? "#3E4A37" : "#869677"
        readonly property color shadow: "#000000"
    }
}
