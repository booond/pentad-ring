import QtQuick
import QtQuick.Effects
import qs.theme

// The shadow under the ring; the `layer.effect` of the view.
MultiEffect {
    shadowEnabled: true
    shadowColor: Theme.tokens.shadow
    shadowOpacity: Metrics.overlayShadowOpacity
    shadowBlur: 1
    // A CSS blur of 18 px is a Gaussian with sigma 9; MultiEffect's blurMax measures about four sigma.
    blurMax: Metrics.overlayShadowBlur * 2
    shadowVerticalOffset: Metrics.overlayShadowOffset
}
