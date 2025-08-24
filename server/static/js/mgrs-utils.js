/**
 * Sacred MGRS Utilities for FireGrid FO Simulation
 * Military Grid Reference System functions blessed by the Omnissiah
 */

// Sacred MGRS namespace
window.MGRSUtils = (function() {
    'use strict';

    /**
     * Sacred MGRS coordinate formatter
     * Formats MGRS strings with proper spacing for readability
     * @param {string} mgrsString - Raw MGRS coordinate string
     * @returns {string} Formatted MGRS coordinate
     */
    function formatMGRS(mgrsString) {
        if (!mgrsString || typeof mgrsString !== 'string') {
            return 'Unknown MGRS';
        }
        
        // Remove any existing spaces and convert to uppercase
        const cleaned = mgrsString.replace(/\s+/g, '').toUpperCase();
        
        // Standard MGRS format: Zone(2-3) Band(1) Square(2) Easting(2-5) Northing(2-5)
        const mgrsPattern = /^(\d{1,2}[C-X])([A-Z]{2})(\d{2,10})$/;
        const match = cleaned.match(mgrsPattern);
        
        if (match) {
            const [, zoneId, gridSquare, coordinates] = match;
            const coordLength = coordinates.length;
            
            if (coordLength % 2 === 0) {
                const halfLength = coordLength / 2;
                const easting = coordinates.substring(0, halfLength);
                const northing = coordinates.substring(halfLength);
                
                return `${zoneId} ${gridSquare} ${easting} ${northing}`;
            }
        }
        
        // Fallback: insert spaces every 3-5 characters
        return cleaned.replace(/(.{3})(.{2})(.*)/, '$1 $2 $3');
    }

    /**
     * Sacred MGRS precision calculator
     * Determines precision level based on coordinate length
     * @param {string} mgrsString - MGRS coordinate string
     * @returns {object} Precision information
     */
    function getMGRSPrecision(mgrsString) {
        if (!mgrsString) {
            return { meters: 0, description: 'Unknown' };
        }
        
        const cleaned = mgrsString.replace(/\s+/g, '');
        const coordPart = cleaned.substring(5); // Remove zone and grid square
        const digits = coordPart.length / 2;
        
        const precisionMap = {
            1: { meters: 10000, description: '10km grid' },
            2: { meters: 1000, description: '1km grid' },
            3: { meters: 100, description: '100m grid' },
            4: { meters: 10, description: '10m grid' },
            5: { meters: 1, description: '1m grid' }
        };
        
        return precisionMap[digits] || { meters: 0, description: 'Invalid' };
    }

    /**
     * Sacred distance calculator between MGRS coordinates
     * Approximates distance using Pythagorean theorem (suitable for short distances)
     * @param {string} mgrs1 - First MGRS coordinate
     * @param {string} mgrs2 - Second MGRS coordinate
     * @returns {number} Distance in meters (approximate)
     */
    function calculateMGRSDistance(mgrs1, mgrs2) {
        try {
            // This is a simplified calculation - in reality would need full UTM conversion
            const coords1 = parseMGRSCoordinates(mgrs1);
            const coords2 = parseMGRSCoordinates(mgrs2);
            
            if (!coords1 || !coords2) {
                return 0;
            }
            
            const dx = coords2.easting - coords1.easting;
            const dy = coords2.northing - coords1.northing;
            
            return Math.sqrt(dx * dx + dy * dy);
        } catch (error) {
            console.warn('Sacred MGRS distance calculation failed:', error);
            return 0;
        }
    }

    /**
     * Sacred MGRS coordinate parser
     * Extracts numerical coordinates from MGRS string
     * @param {string} mgrsString - MGRS coordinate string
     * @returns {object|null} Parsed coordinates or null
     */
    function parseMGRSCoordinates(mgrsString) {
        if (!mgrsString) return null;
        
        try {
            const cleaned = mgrsString.replace(/\s+/g, '').toUpperCase();
            const coordPart = cleaned.substring(5); // Remove zone and grid square
            const halfLength = coordPart.length / 2;
            
            if (halfLength <= 0) return null;
            
            const easting = parseInt(coordPart.substring(0, halfLength), 10);
            const northing = parseInt(coordPart.substring(halfLength), 10);
            
            // Scale based on precision
            const scale = Math.pow(10, 5 - halfLength);
            
            return {
                easting: easting * scale,
                northing: northing * scale,
                precision: halfLength
            };
        } catch (error) {
            console.warn('Sacred MGRS parsing failed:', error);
            return null;
        }
    }

    /**
     * Sacred MGRS validator
     * Checks if MGRS coordinate string is valid format
     * @param {string} mgrsString - MGRS coordinate to validate
     * @returns {boolean} True if valid MGRS format
     */
    function isValidMGRS(mgrsString) {
        if (!mgrsString || typeof mgrsString !== 'string') {
            return false;
        }
        
        const cleaned = mgrsString.replace(/\s+/g, '').toUpperCase();
        
        // Basic MGRS pattern validation
        const mgrsPattern = /^(\d{1,2}[C-X])([A-Z]{2})(\d{2,10})$/;
        const match = cleaned.match(mgrsPattern);
        
        if (!match) return false;
        
        // Check coordinate part has even number of digits
        const coordPart = match[3];
        return coordPart.length % 2 === 0 && coordPart.length >= 2 && coordPart.length <= 10;
    }

    /**
     * Sacred bearing calculator
     * Calculates bearing from observer to target
     * @param {string} observerMGRS - Observer MGRS coordinate
     * @param {string} targetMGRS - Target MGRS coordinate
     * @returns {number} Bearing in degrees (0-360)
     */
    function calculateBearing(observerMGRS, targetMGRS) {
        try {
            const observer = parseMGRSCoordinates(observerMGRS);
            const target = parseMGRSCoordinates(targetMGRS);
            
            if (!observer || !target) {
                return 0;
            }
            
            const dx = target.easting - observer.easting;
            const dy = target.northing - observer.northing;
            
            let bearing = Math.atan2(dx, dy) * (180 / Math.PI);
            
            // Convert to 0-360 degrees
            if (bearing < 0) {
                bearing += 360;
            }
            
            return Math.round(bearing);
        } catch (error) {
            console.warn('Sacred bearing calculation failed:', error);
            return 0;
        }
    }

    /**
     * Sacred MGRS coordinate adjustment
     * Adjusts MGRS coordinate by specified meters in direction
     * @param {string} baseMGRS - Base MGRS coordinate
     * @param {number} distance - Distance in meters
     * @param {number} bearing - Bearing in degrees
     * @returns {string} Adjusted MGRS coordinate
     */
    function adjustMGRSCoordinate(baseMGRS, distance, bearing) {
        try {
            const base = parseMGRSCoordinates(baseMGRS);
            if (!base) return baseMGRS;
            
            const radians = bearing * (Math.PI / 180);
            const deltaEasting = distance * Math.sin(radians);
            const deltaNorthing = distance * Math.cos(radians);
            
            const newEasting = base.easting + deltaEasting;
            const newNorthing = base.northing + deltaNorthing;
            
            // Reconstruct MGRS (simplified - would need full conversion in reality)
            const cleaned = baseMGRS.replace(/\s+/g, '').toUpperCase();
            const zoneGrid = cleaned.substring(0, 5);
            const precision = base.precision;
            const scale = Math.pow(10, 5 - precision);
            
            const eastingStr = Math.round(newEasting / scale).toString().padStart(precision, '0');
            const northingStr = Math.round(newNorthing / scale).toString().padStart(precision, '0');
            
            return formatMGRS(zoneGrid + eastingStr + northingStr);
        } catch (error) {
            console.warn('Sacred MGRS adjustment failed:', error);
            return baseMGRS;
        }
    }

    // Sacred console blessing
    console.log('🎯 MGRS Utils blessed by the Omnissiah - coordinate precision sanctified');

    // Sacred public API
    return {
        formatMGRS: formatMGRS,
        getMGRSPrecision: getMGRSPrecision,
        calculateMGRSDistance: calculateMGRSDistance,
        parseMGRSCoordinates: parseMGRSCoordinates,
        isValidMGRS: isValidMGRS,
        calculateBearing: calculateBearing,
        adjustMGRSCoordinate: adjustMGRSCoordinate
    };
})();

// Sacred global convenience functions (for backward compatibility)
window.formatMGRS = window.MGRSUtils.formatMGRS;
window.calculateDistance = function(coord1, coord2) {
    // Adapter for existing distance calculation interface
    if (coord1 && coord2) {
        if (typeof coord1 === 'string' && typeof coord2 === 'string') {
            return window.MGRSUtils.calculateMGRSDistance(coord1, coord2);
        }
        if (coord1.x !== undefined && coord2.x !== undefined) {
            const dx = coord1.x - coord2.x;
            const dy = coord1.y - coord2.y;
            return Math.sqrt(dx * dx + dy * dy);
        }
    }
    return 0;
};