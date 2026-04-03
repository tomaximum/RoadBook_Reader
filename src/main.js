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
        this.nextDistEl = document.getElementById('next-dist-value');
        this.noteCounterEl = document.getElementById('note-counter');
        this.clockEl = document.getElementById('clock-value');
        this.listEl = document.getElementById('roadbook-list');
        this.compassNeedle = document.getElementById('compass-needle');
        this.gpsStatusDot = document.getElementById('gps-status');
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

        this.waypoints = [];
        this.activeIndex = 0;
        
        this._bindEvents();
        this._loadLastSession();
        this._startClock();
        this.nav.start();
    }

    _bindEvents() {
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        
        document.getElementById('odo-plus').addEventListener('click', () => this.nav.adjustOdo(10));
        document.getElementById('odo-minus').addEventListener('click', () => this.nav.adjustOdo(-10));
        document.getElementById('odo-reset').addEventListener('click', () => {
            if(confirm("Réinitialiser l'odomètre ?")) this.nav.resetOdo();
        });

        document.getElementById('settings-toggle').addEventListener('click', () => {
            document.getElementById('settings-modal').classList.toggle('hidden');
        });
        document.getElementById('close-modal').addEventListener('click', () => {
            document.getElementById('settings-modal').classList.add('hidden');
        });
        document.getElementById('invert-remote').addEventListener('change', (e) => {
            this.remote.setInvert(e.target.checked);
            localStorage.setItem('invertRemote', e.target.checked);
        });
    }

    _startClock() {
        setInterval(() => {
            const now = new Date();
            this.clockEl.textContent = now.toLocaleTimeString('fr-FR', { hour12: false });
        }, 1000);
    }

    updateDashboard(state) {
        this.odoEl.textContent = state.odo.toFixed(2).padStart(6, '0');
        this.speedEl.textContent = Math.round(state.speed);
        this.capEl.textContent = `${state.cap.toString().padStart(3, '0')}°`;
        
        // Update Professional Compass
        if (this.compassNeedle) {
            this.compassNeedle.style.transform = `translate(-50%, -100%) rotate(${state.cap}deg)`;
        }

        // GPS Status Dot
        if (state.gpsStatus === 'ON') {
            this.gpsStatusDot.classList.add('active');
        } else {
            this.gpsStatusDot.classList.remove('active');
        }

        // Next Distance Calculation
        if (this.waypoints.length > 0) {
            const nextIdx = Math.min(this.activeIndex + 1, this.waypoints.length - 1);
            const nextWpt = this.waypoints[nextIdx];
            const distRemaining = (nextWpt.totalDistance - state.odo) * 1000; // to meters
            
            this.nextDistEl.textContent = Math.max(0, Math.round(distRemaining));
            this.noteCounterEl.textContent = `${this.activeIndex + 1}/${this.waypoints.length}`;
        }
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
            this.activeIndex = 0;
            this.updateDashboard(this.nav.getState());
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
            
            // Tulip Image
            let tulipHtml = '';
            if (wpt.tulip && wpt.tulip.trim().startsWith('data:image')) {
                tulipHtml = `<img src="${wpt.tulip.trim()}" class="tulip-img">`;
            }

            // Notes / Icons
            let notesHtml = '';
            if (wpt.notes && wpt.notes.trim().startsWith('data:image')) {
                notesHtml = `<img src="${wpt.notes.trim()}" class="notes-img">`;
            } else {
                notesHtml = `<div class="note-text">${wpt.notes || ''}</div>`;
            }

            card.innerHTML = `
                <div class="sec-dist">
                    <div class="total-km">${wpt.totalDistance.toFixed(2)}</div>
                    <div class="partial-km">${wpt.partialDistance.toFixed(2)}</div>
                    <div class="note-num">${index + 1}</div>
                </div>
                <div class="sec-tulip">
                    ${tulipHtml}
                </div>
                <div class="sec-notes">
                    ${notesHtml}
                    ${wpt.cap ? `<div class="cap-badge">CAP ${wpt.cap}</div>` : ''}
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
            
            document.querySelectorAll('.waypoint-card').forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            
            // Re-trigger dashboard update for next-dist
            this.updateDashboard(this.nav.getState());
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
