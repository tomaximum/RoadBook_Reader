/**
 * OpenRally GPX Parser for RoadBook Reader
 */
export class OpenRallyParser {
    constructor() {
        this.domParser = new DOMParser();
    }

    /**
     * Parse GPX content and return a list of Roadbook waypoints
     * @param {string} xmlContent 
     * @returns {Array} List of waypoint objects
     */
    parse(xmlContent) {
        const xmlDoc = this.domParser.parseFromString(xmlContent, "text/xml");
        const waypoints = Array.from(xmlDoc.querySelectorAll("wpt"));
        
        let lastLat = null;
        let lastLon = null;
        let currentTotalDistance = 0;

        return waypoints.map((wpt, index) => {
            const lat = parseFloat(wpt.getAttribute("lat"));
            const lon = parseFloat(wpt.getAttribute("lon"));
            const name = wpt.querySelector("name")?.textContent || `WPT ${index}`;
            const comment = wpt.querySelector("cmt")?.textContent || "";
            const desc = wpt.querySelector("desc")?.textContent || "";
            
            // OpenRally Extensions
            const extensions = wpt.querySelector("extensions");
            let openRallyData = {};
            
            if (extensions) {
                openRallyData = {
                    distance: this._extractExtensionValue(extensions, "distance"),
                    tulip: this._extractExtensionValue(extensions, "tulip"),
                    notes: this._extractExtensionValue(extensions, "notes") || desc || comment,
                    cap: this._extractExtensionValue(extensions, "cap"),
                    icon: this._extractExtensionValue(extensions, "icon"),
                    isDss: extensions.querySelector("*|dss") !== null,
                    isAss: extensions.querySelector("*|ass") !== null,
                };
            } else {
                openRallyData = {
                    notes: desc || comment
                };
            }

            // Danger Level Detection (!!!, !!, !)
            let dangerLevel = 0;
            const fullText = (openRallyData.notes || "").toUpperCase();
            if (fullText.includes("!!!")) dangerLevel = 3;
            else if (fullText.includes("!!")) dangerLevel = 2;
            else if (fullText.includes("!")) dangerLevel = 1;

            // Fallback for distance calculation if not provided by OpenRally
            let partialDist = 0;
            if (lastLat !== null && lastLon !== null) {
                partialDist = this._calculateDistance(lastLat, lastLon, lat, lon);
                currentTotalDistance += partialDist;
            }
            
            const waypoint = {
                id: index,
                name,
                lat,
                lon,
                totalDistance: openRallyData.distance ? parseFloat(openRallyData.distance) : currentTotalDistance,
                partialDistance: partialDist,
                notes: openRallyData.notes,
                tulip: openRallyData.tulip,
                cap: openRallyData.cap,
                danger: dangerLevel,
                isControl: openRallyData.isDss || openRallyData.isAss,
            };

            lastLat = lat;
            lastLon = lon;
            
            return waypoint;
        });
    }


    /**
     * Extracts values from extensions handling potential namespaces
     */
    _extractExtensionValue(extensions, nodeName) {
        // Try with wildcard for namespace
        const node = extensions.querySelector(`*|${nodeName}`);
        if (node) return node.textContent;
        // Try direct name
        const nodeDirect = extensions.querySelector(nodeName);
        return nodeDirect ? nodeDirect.textContent : null;
    }

    /**
     * Haversine distance in KM
     */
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
