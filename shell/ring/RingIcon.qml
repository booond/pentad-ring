import QtQuick
import QtQuick.Effects

// A one-colour icon drawn in `color`.
Item {
    id: root
    property string source: ""
    property int pixelSize: 20
    property color color: "white"
    width: pixelSize
    height: pixelSize
    // The tint ignores the colour's alpha, so the whole icon carries it.
    opacity: color.a
    Image {
        anchors.fill: parent
        source: root.source
        sourceSize.width: root.pixelSize
        sourceSize.height: root.pixelSize
        fillMode: Image.PreserveAspectFit
        layer.enabled: true
        layer.effect: MultiEffect {
            brightness: 1
            colorization: 1
            colorizationColor: Qt.alpha(root.color, 1)
        }
    }
}
