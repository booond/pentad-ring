pragma Singleton
import QtQuick

QtObject {
    readonly property int textBody: 14
    readonly property int space1: 4
    readonly property int space2: 8
    readonly property int space3: 12
    readonly property int space6: 32
    readonly property int radiusPill: 9999
    readonly property int statusIcon: 20
    readonly property int overlayShadowOffset: 6
    readonly property int overlayShadowBlur: 18
    // A dark ring over dark windows needs the stronger shadow to read as lifted.
    readonly property real overlayShadowOpacity: Theme.light ? 0.16 : 0.4
}
