/**
 * Bluetooth Remote and Keyboard Handling for RoadBook Reader
 */
export class RemoteManager {
    constructor(callbacks) {
        this.callbacks = callbacks;
        this.invertRemote = localStorage.getItem('invertRemote') === 'true';
        this._initListeners();
    }

    _initListeners() {
        window.addEventListener('keydown', (e) => this._handleKey(e));
        
        // Media Session for some remotes (experimental)
        if ('mediaSession' in navigator) {
            navigator.mediaSession.setActionHandler('nexttrack', () => this.callbacks.scrollDown());
            navigator.mediaSession.setActionHandler('previoustrack', () => this.callbacks.scrollUp());
        }
    }

    _handleKey(e) {
        // Log key for debugging (user can see in console if needed)
        console.log(`Remote Key: ${e.key} (${e.code})`);

        switch (e.key) {
            case 'ArrowUp':
            case 'w': // Z for AZERTY usually but w for safety
                this.invertRemote ? this.callbacks.scrollDown() : this.callbacks.scrollUp();
                e.preventDefault();
                break;
            case 'ArrowDown':
            case 's':
                this.invertRemote ? this.callbacks.scrollUp() : this.callbacks.scrollDown();
                e.preventDefault();
                break;
            case 'ArrowLeft':
            case 'a':
                this.callbacks.odoDown();
                e.preventDefault();
                break;
            case 'ArrowRight':
            case 'd':
                this.callbacks.odoUp();
                e.preventDefault();
                break;
            case '+':
            case '=':
                this.callbacks.odoUp();
                break;
            case '-':
            case '_':
                this.callbacks.odoDown();
                break;
            case 'MediaTrackNext':
                this.callbacks.scrollDown();
                break;
            case 'MediaTrackPrevious':
                this.callbacks.scrollUp();
                break;
            case 'AudioVolumeUp':
                // Note: Hard to capture in browser without side effects
                // but some remotes send it as a key
                this.callbacks.odoUp();
                break;
            case 'AudioVolumeDown':
                this.callbacks.odoDown();
                break;
        }
    }

    setInvert(value) {
        this.invertRemote = value;
        localStorage.setItem('invertRemote', value.toString());
    }
}
