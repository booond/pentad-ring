pragma Singleton
import QtQuick

QtObject {
    readonly property bool reducedMotion: Theme.reducedMotion
    readonly property int pressDuration: 60
    readonly property int short: reducedMotion ? 0 : 160
    readonly property int medium: reducedMotion ? 0 : 240
    readonly property int easeStandard: Easing.OutCubic
}
