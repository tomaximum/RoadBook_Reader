import { OpenRallyParser } from './parser.js';
import { NavigationManager } from './navigation.js';
import { RemoteManager } from './remote.js';

class App {
    constructor() {
        this.parser = new OpenRallyParser();
        
        // UI Elements
        this.odoEl = document.getElementById('odo-value');
        this.capEl = document.getElementById('cap-value');
        this.speedEl = document.getElementById('speed-value');
        this.listEl = document.getElementById('roadbook-list');
        this.compassNeedle = document.getElementById('compass-needle');
        this.gpsStatusEl = document.getElementById('gps-status');
        this.fileInput = document.getElementById('file-input');
        
        // Navigation initialization
        this.nav = new NavigationManager((state) => this.updateDashboard(state));
        
        // Remote initialization
        this.remote = new RemoteManager({
            scrollUp: () => this.scrollList('up'),
            scrollDown: () => this.scrollList('down'),
            odoUp: () => this.nav.adjustOdo(10),
            odoDown: () => this.nav.adjustOdo(-10),
        });

        this.initialized = false;
        this.waypoints = [];
        this.activeIndex = 0;
        
        this._bindEvents();
        this._loadLastSession();
        this.nav.start();
    }

    _bindEvents() {
        // File input
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        
        // Odo controls
        document.getElementById('odo-plus').addEventListener('click', () => this.nav.adjustOdo(10));
        document.getElementById('odo-minus').addEventListener('click', () => this.nav.adjustOdo(-10));
        document.getElementById('odo-reset').addEventListener('click', () => {
            if(confirm("Réinitialiser l'odomètre ?")) this.nav.resetOdo();
        });

        // Settings
        document.getElementById('settings-toggle').addEventListener('click', () => {
            document.getElementById('settings-modal').classList.toggle('hidden');
        });
        document.getElementById('close-modal').addEventListener('click', () => {
            document.getElementById('settings-modal').classList.add('hidden');
        });
        document.getElementById('invert-remote').addEventListener('change', (e) => {
            this.remote.setInvert(e.target.checked);
        });
    }

    updateDashboard(state) {
        this.odoEl.textContent = state.odo.toFixed(2).padStart(6, '0');
        this.speedEl.textContent = Math.round(state.speed);
        this.capEl.textContent = `${state.cap.toString().padStart(3, '0')}°`;
        this.compassNeedle.style.transform = `translate(-50%, -100%) rotate(${state.cap}deg)`;
        this.gpsStatusEl.textContent = `GPS: ${state.gpsStatus}`;
    }

    handleFileSelect(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            this.loadRoadbook(event.target.result);
            localStorage.setItem('lastGpx', event.target.result);
        };
        reader.readAsText(file);
    }

    loadRoadbook(content) {
        try {
            this.waypoints = this.parser.parse(content);
            this.renderRoadbook();
            this.initialized = true;
            this.activeIndex = 0;
        } catch (err) {
            alert("Erreur de lecture du GPX");
            console.error(err);
        }
    }

    renderRoadbook() {
        if (this.waypoints.length === 0) return;
        
        this.listEl.innerHTML = '';
        this.waypoints.forEach((wpt, index) => {
            const card = document.createElement('div');
            card.className = 'waypoint-card';
            card.id = `wpt-${index}`;
            if (index === this.activeIndex) card.classList.add('active');
            
            // Handle Tulip image
            let tulipHtml = '';
            if (wpt.tulip && wpt.tulip.trim().startsWith('data:image')) {
                tulipHtml = `<img src="${wpt.tulip.trim()}" class="tulip-img">`;
            } else if (wpt.tulip) {
                tulipHtml = `<span class="tulip-id">${wpt.tulip}</span>`;
            } else {
                tulipHtml = `<span class="no-tulip">ICON</span>`;
            }

            // Handle Notes (can be image or text)
            let notesHtml = '';
            if (wpt.notes && wpt.notes.trim().startsWith('data:image')) {
                notesHtml = `<img src="${wpt.notes.trim()}" class="notes-img">`;
            } else {
                notesHtml = `<span>${wpt.notes || ''}</span>`;
            }

            card.innerHTML = `
                <div class="col-dist">
                    <div class="total-dist">${wpt.totalDistance.toFixed(2)}</div>
                    <div class="partial-dist">${wpt.partialDistance.toFixed(2)}</div>
                </div>
                <div class="col-tulip">
                    ${tulipHtml}
                </div>
                <div class="col-notes">
                    ${notesHtml}
                </div>
                <div class="col-cap">
                    ${wpt.cap ? wpt.cap + '°' : ''}
                </div>
            `;
            this.listEl.appendChild(card);
        });
    }

    scrollList(direction) {
        const step = 1;
        if (direction === 'down') {
            this.activeIndex = Math.min(this.activeIndex + step, this.waypoints.length - 1);
        } else {
            this.activeIndex = Math.max(this.activeIndex - step, 0);
        }
        
        const card = document.getElementById(`wpt-${this.activeIndex}`);
        if (card) {
            card.scrollIntoView({ behavior: 'smooth', block: 'start' });
            
            // Visual feedback
            document.querySelectorAll('.waypoint-card').forEach(c => c.classList.remove('active'));
            card.classList.add('active');
        }
    }

    _loadLastSession() {
        const lastGpx = localStorage.getItem('lastGpx');
        if (lastGpx) {
            this.loadRoadbook(lastGpx);
        }
        
        const invert = localStorage.getItem('invertRemote') === 'true';
        document.getElementById('invert-remote').checked = invert;
    }
}

// Start App when DOM is loaded
window.addEventListener('DOMContentLoaded', () => {
    window.app = new App();

    // Register Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('./sw.js')
            .then(() => console.log('Service Worker Registered'))
            .catch((err) => console.warn('Service Worker Failed', err));
    }
});
