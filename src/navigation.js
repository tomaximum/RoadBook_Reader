/**
 * Navigation and Odometer logic for RoadBook Reader
 */
export class NavigationManager {
    constructor(updateCallback) {
        this.odoValue = parseFloat(localStorage.getItem('odoValue')) || 0;
        this.lastPosition = null;
        this.updateCallback = updateCallback; // Called when values change
        this.watchId = null;
        this.speed = 0;
        this.cap = 0;
        
        // Settings/Flags
        this.gpsActive = false;
        this.autoScroll = localStorage.getItem('autoScroll') === 'true';
    }


    start() {
        if (!("geolocation" in navigator)) {
            console.error("GPS non disponible");
            return;
        }

        this.watchId = navigator.geolocation.watchPosition(
            (pos) => this._onPositionUpdate(pos),
            (err) => this._onPositionError(err),
            { enableHighAccuracy: true, maximumAge: 1000, timeout: 5000 }
        );
    }

    stop() {
        if (this.watchId) {
            navigator.geolocation.clearWatch(this.watchId);
            this.watchId = null;
        }
    }

    _onPositionUpdate(position) {
        const { latitude, longitude, speed, heading } = position.coords;
        this.gpsActive = true;
        this.speed = speed ? Math.round(speed * 3.6) : 0; // m/s to km/h
        
        // If speed > 5kmh we use GPS heading, otherwise keep current
        if (heading !== null && this.speed > 5) {
            this.cap = Math.round(heading);
        }

        if (this.lastPosition) {
            const dist = this._calculateDistance(
                this.lastPosition.coords.latitude,
                this.lastPosition.coords.longitude,
                latitude,
                longitude
            );
            
            // Filter out GPS noise (don't increment if distance is too small or speed is 0)
            if (dist > 0.005 && this.speed > 2) { 
                this.odoValue += dist;
                this._persistOdo();
            }
        }

        this.lastPosition = position;
        this.updateCallback(this.getState());
    }

    _onPositionError(err) {
        console.warn("GPS Error:", err);
        this.gpsActive = false;
        this.updateCallback(this.getState());
    }

    getState() {
        return {
            odo: this.odoValue,
            speed: this.speed,
            cap: this.cap,
            gpsStatus: this.gpsActive ? 'ON' : 'OFF'
        };
    }

    adjustOdo(meters) {
        this.odoValue += (meters / 1000);
        if (this.odoValue < 0) this.odoValue = 0;
        this._persistOdo();
        this.updateCallback(this.getState());
    }

    resetOdo() {
        this.odoValue = 0;
        this._persistOdo();
        this.updateCallback(this.getState());
    }

    _persistOdo() {
        localStorage.setItem('odoValue', this.odoValue.toString());
    }

    _calculateDistance(lat1, lon1, lat2, lon2) {
        const R = 6371; // Earth radius in km
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = 
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }
}
