//@ pragma UseQApplication
import QtQuick
import Quickshell
import Quickshell.Io

// Pentad Ring on its own: one hidden service, reached over Quickshell's IPC (bin/pentad-ring), and
// the ring's window, which exists only while the ring is open.
ShellRoot {
    Ring {
        id: service
    }
    Loader {
        active: service.visible
        sourceComponent: Component {
            RingWindow {
                ring: service
            }
        }
    }
    IpcHandler {
        target: "ring"
        // Opens the ring to be clicked; again closes it.
        function open(): void {
            service.open(false);
        }
        // The key went down and up: hold, move, let go.
        function press(): void {
            service.open(true);
        }
        function release(): void {
            service.release();
        }
        function close(): void {
            service.close();
        }
        function isOpen(): bool {
            return service.visible;
        }
        // After ring.json was created.
        function reload(): void {
            service.reload();
        }
        // "ok", or why ring.json is not used.
        function status(): string {
            return service.lastError === "" ? "ok" : service.lastError;
        }
    }
}
