/**
 * Sacred Forward Observer Interface for FireGrid FO Simulation
 * Interactive training interface blessed by the Omnissiah's tactical wisdom
 */

// Sacred FO Interface namespace
window.FOInterface = (function() {
    'use strict';

    let currentSession = null;
    let currentScenario = null;
    let observationHistory = [];
    let fireMissionHistory = [];

    /**
     * Sacred session initialization
     * Initialize FO training session with scenario data
     * @param {object} sessionData - Session information from server
     */
    function initializeSession(sessionData) {
        currentSession = sessionData;
        currentScenario = sessionData.scenario;
        observationHistory = [];
        fireMissionHistory = [];
        
        console.log('🎯 FO Session initialized:', currentSession.session_id);
        
        // Update UI elements
        updateSessionDisplay();
        initializeMapInteraction();
    }

    /**
     * Sacred session display update
     * Updates UI elements with current session information
     */
    function updateSessionDisplay() {
        if (!currentSession) return;
        
        // Update session ID display
        const sessionElements = document.querySelectorAll('.session-id');
        sessionElements.forEach(el => {
            el.textContent = currentSession.session_id;
        });
        
        // Update scenario information
        const scenarioElements = document.querySelectorAll('.scenario-name');
        scenarioElements.forEach(el => {
            el.textContent = currentScenario ? currentScenario.name : 'Unknown';
        });
        
        // Update observer information
        const observerElements = document.querySelectorAll('.observer-info');
        observerElements.forEach(el => {
            if (currentSession.observer) {
                el.innerHTML = `
                    <strong>관측병:</strong> ${currentSession.observer.name}<br>
                    <strong>경험도:</strong> ${currentSession.observer.experience_level}<br>
                    <strong>위치:</strong> ${window.formatMGRS(currentSession.observer.position)}
                `;
            }
        });
    }

    /**
     * Sacred map interaction initialization
     * Sets up click handlers for tactical map
     */
    function initializeMapInteraction() {
        const mapElements = document.querySelectorAll('.tactical-map, .map-container');
        
        mapElements.forEach(mapElement => {
            mapElement.addEventListener('click', handleMapClick);
            mapElement.style.cursor = 'crosshair';
        });
    }

    /**
     * Sacred map click handler
     * Processes clicks on tactical map for target observation
     * @param {Event} event - Click event
     */
    function handleMapClick(event) {
        if (!currentSession) {
            showNotification('세션이 초기화되지 않았습니다', 'warning');
            return;
        }
        
        const rect = event.currentTarget.getBoundingClientRect();
        const pixelX = event.clientX - rect.left;
        const pixelY = event.clientY - rect.top;
        
        // Show targeting crosshair at click position
        showTargetingCrosshair(pixelX, pixelY, event.currentTarget);
        
        // Submit observation to server
        submitObservation(pixelX, pixelY);
    }

    /**
     * Sacred targeting crosshair display
     * Shows visual feedback at target location
     * @param {number} x - X pixel coordinate
     * @param {number} y - Y pixel coordinate
     * @param {Element} mapElement - Map container element
     */
    function showTargetingCrosshair(x, y, mapElement) {
        // Remove existing crosshairs
        const existingCrosshairs = mapElement.querySelectorAll('.targeting-crosshair');
        existingCrosshairs.forEach(ch => ch.remove());
        
        // Create new crosshair
        const crosshair = document.createElement('div');
        crosshair.className = 'targeting-crosshair';
        crosshair.style.cssText = `
            position: absolute;
            left: ${x - 10}px;
            top: ${y - 10}px;
            width: 20px;
            height: 20px;
            border: 2px solid var(--target-color, #ff4444);
            border-radius: 50%;
            pointer-events: none;
            z-index: 10;
            animation: crosshair-pulse 2s ease-in-out infinite;
        `;
        
        mapElement.appendChild(crosshair);
        
        // Remove crosshair after 5 seconds
        setTimeout(() => {
            if (crosshair.parentNode) {
                crosshair.remove();
            }
        }, 5000);
    }

    /**
     * Sacred observation submission
     * Submits target observation to server API
     * @param {number} pixelX - X pixel coordinate
     * @param {number} pixelY - Y pixel coordinate
     */
    async function submitObservation(pixelX, pixelY) {
        if (!currentSession) return;
        
        try {
            showLoadingIndicator('목표 관측 중...');
            
            const response = await fetch(`/api/session/${currentSession.session_id}/observe`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    pixel_x: pixelX,
                    pixel_y: pixelY,
                    target_type: 'unknown'  // User can specify later
                })
            });
            
            const result = await response.json();
            hideLoadingIndicator();
            
            if (response.ok) {
                handleObservationResult(result);
            } else {
                showNotification('관측 실패: ' + (result.detail || '알 수 없는 오류'), 'danger');
            }
        } catch (error) {
            hideLoadingIndicator();
            console.error('Sacred observation failed:', error);
            showNotification('관측 중 오류가 발생했습니다', 'danger');
        }
    }

    /**
     * Sacred observation result handler
     * Processes observation results from server
     * @param {object} result - Observation result from server
     */
    function handleObservationResult(result) {
        observationHistory.push(result);
        
        // Update observation display
        updateObservationDisplay(result);
        
        // Show observation details
        showObservationModal(result);
        
        console.log('🎯 Observation completed:', result);
    }

    /**
     * Sacred observation display update
     * Updates UI with latest observation information
     * @param {object} observation - Observation data
     */
    function updateObservationDisplay(observation) {
        const observationList = document.querySelector('.observation-list');
        if (!observationList) return;
        
        const observationElement = document.createElement('div');
        observationElement.className = 'target-observation mb-2';
        observationElement.innerHTML = `
            <div class="d-flex justify-content-between align-items-start">
                <div>
                    <span class="target-type">${observation.target_type || 'Unknown'}</span>
                    <div class="mgrs-coordinate mt-1">
                        ${window.formatMGRS(observation.mgrs_coordinate)}
                    </div>
                    <small class="target-confidence">
                        신뢰도: ${Math.round((observation.confidence || 0) * 100)}%
                    </small>
                </div>
                <button class="btn btn-sm btn-fire-mission" 
                        onclick="FOInterface.initiateFireMission('${observation.mgrs_coordinate}')">
                    포격 요청
                </button>
            </div>
        `;
        
        observationList.prepend(observationElement);
    }

    /**
     * Sacred fire mission initiation
     * Starts fire mission process for target coordinate
     * @param {string} targetMGRS - Target MGRS coordinate
     */
    async function initiateFireMission(targetMGRS) {
        if (!currentSession) return;
        
        try {
            showLoadingIndicator('포격 임무 요청 중...');
            
            const response = await fetch(`/api/session/${currentSession.session_id}/fire_mission`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    target_mgrs: targetMGRS,
                    mission_type: 'ADJUST_FIRE',
                    ammunition_type: 'HE',
                    rounds: 1
                })
            });
            
            const result = await response.json();
            hideLoadingIndicator();
            
            if (response.ok) {
                handleFireMissionResult(result);
            } else {
                showNotification('포격 요청 실패: ' + (result.detail || '알 수 없는 오류'), 'danger');
            }
        } catch (error) {
            hideLoadingIndicator();
            console.error('Sacred fire mission failed:', error);
            showNotification('포격 요청 중 오류가 발생했습니다', 'danger');
        }
    }

    /**
     * Sacred fire mission result handler
     * Processes fire mission results from server
     * @param {object} result - Fire mission result
     */
    function handleFireMissionResult(result) {
        fireMissionHistory.push(result);
        
        // Update fire mission display
        updateFireMissionDisplay(result);
        
        // Show FDC response
        showFDCResponse(result);
        
        console.log('🎯 Fire mission completed:', result);
    }

    /**
     * Sacred fire mission display update
     * Updates UI with fire mission information
     * @param {object} fireMission - Fire mission data
     */
    function updateFireMissionDisplay(fireMission) {
        const fireMissionList = document.querySelector('.fire-mission-list');
        if (!fireMissionList) return;
        
        const missionElement = document.createElement('div');
        missionElement.className = 'fire-mission-panel mb-3';
        missionElement.innerHTML = `
            <div class="fire-mission-header">
                포격 임무 #${fireMission.mission_id}
            </div>
            <div class="call-for-fire">
목표: ${window.formatMGRS(fireMission.target_coordinate)}
임무 유형: ${fireMission.mission_type}
탄종: ${fireMission.ammunition_type}
발수: ${fireMission.rounds}발
            </div>
            ${fireMission.impact_coordinate ? `
            <div class="mt-2">
                <strong>탄착점:</strong> ${window.formatMGRS(fireMission.impact_coordinate)}<br>
                <strong>오차:</strong> ${Math.round(fireMission.accuracy_distance || 0)}m
            </div>
            ` : ''}
        `;
        
        fireMissionList.prepend(missionElement);
    }

    /**
     * Sacred notification display
     * Shows user notifications with different types
     * @param {string} message - Notification message
     * @param {string} type - Notification type (success, warning, danger, info)
     */
    function showNotification(message, type = 'info') {
        const alertContainer = document.querySelector('.alert-container') || document.body;
        
        const alert = document.createElement('div');
        alert.className = `alert alert-${type} alert-dismissible fade show`;
        alert.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 1050;
            min-width: 300px;
        `;
        alert.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;
        
        alertContainer.appendChild(alert);
        
        // Auto-remove after 5 seconds
        setTimeout(() => {
            if (alert.parentNode) {
                alert.remove();
            }
        }, 5000);
    }

    /**
     * Sacred loading indicator
     * Shows loading spinner with message
     * @param {string} message - Loading message
     */
    function showLoadingIndicator(message = '처리 중...') {
        let loader = document.querySelector('.sacred-loader');
        if (!loader) {
            loader = document.createElement('div');
            loader.className = 'sacred-loader';
            loader.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.8);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 2000;
                flex-direction: column;
                color: var(--fo-text, #e0e0e0);
            `;
            document.body.appendChild(loader);
        }
        
        loader.innerHTML = `
            <div class="loading-spinner mb-3"></div>
            <div>${message}</div>
        `;
        loader.style.display = 'flex';
    }

    /**
     * Sacred loading indicator hide
     * Hides loading spinner
     */
    function hideLoadingIndicator() {
        const loader = document.querySelector('.sacred-loader');
        if (loader) {
            loader.style.display = 'none';
        }
    }

    /**
     * Sacred observation modal display
     * Shows detailed observation information
     * @param {object} observation - Observation data
     */
    function showObservationModal(observation) {
        const precision = window.MGRSUtils.getMGRSPrecision(observation.mgrs_coordinate);
        
        const modalHtml = `
            <div class="modal fade" id="observationModal" tabindex="-1">
                <div class="modal-dialog">
                    <div class="modal-content">
                        <div class="modal-header bg-sacred">
                            <h5 class="modal-title">목표 관측 완료</h5>
                            <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                        </div>
                        <div class="modal-body">
                            <div class="mgrs-coordinate mb-3">
                                ${window.formatMGRS(observation.mgrs_coordinate)}
                                <div class="mgrs-precision">
                                    정밀도: ${precision.description}
                                </div>
                            </div>
                            <p><strong>신뢰도:</strong> ${Math.round((observation.confidence || 0) * 100)}%</p>
                            <p><strong>관측 시간:</strong> ${new Date().toLocaleTimeString()}</p>
                            ${observation.target_description ? `
                                <p><strong>목표 설명:</strong> ${observation.target_description}</p>
                            ` : ''}
                        </div>
                        <div class="modal-footer">
                            <button type="button" class="btn btn-fire-mission" 
                                    onclick="FOInterface.initiateFireMission('${observation.mgrs_coordinate}')"
                                    data-bs-dismiss="modal">
                                포격 요청
                            </button>
                            <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">
                                확인
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        // Remove existing modal
        const existingModal = document.getElementById('observationModal');
        if (existingModal) {
            existingModal.remove();
        }
        
        // Add new modal
        document.body.insertAdjacentHTML('beforeend', modalHtml);
        
        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('observationModal'));
        modal.show();
    }

    /**
     * Sacred FDC response display
     * Shows Fire Direction Center response
     * @param {object} fireMission - Fire mission data
     */
    function showFDCResponse(fireMission) {
        const fdcPanel = document.querySelector('.fdc-panel');
        if (!fdcPanel) return;
        
        const timestamp = new Date().toLocaleTimeString();
        const messageHtml = `
            <div class="fdc-message">
                <div class="fdc-timestamp">${timestamp}</div>
                <strong>FDC:</strong> 사격 임무 수락. 목표 ${window.formatMGRS(fireMission.target_coordinate)}
                ${fireMission.rounds}발 ${fireMission.ammunition_type} 사격 준비 완료.
                ${fireMission.impact_coordinate ? `
                    <br><strong>탄착 보고:</strong> ${window.formatMGRS(fireMission.impact_coordinate)}
                    오차 ${Math.round(fireMission.accuracy_distance || 0)}m
                ` : ''}
            </div>
        `;
        
        fdcPanel.insertAdjacentHTML('beforeend', messageHtml);
        
        // Scroll to bottom
        fdcPanel.scrollTop = fdcPanel.scrollHeight;
    }

    // Sacred console blessing
    console.log('🎯 FO Interface blessed by the Omnissiah - tactical systems online');

    // Sacred public API
    return {
        initializeSession: initializeSession,
        initiateFireMission: initiateFireMission,
        showNotification: showNotification,
        showLoadingIndicator: showLoadingIndicator,
        hideLoadingIndicator: hideLoadingIndicator,
        
        // Sacred getters for debugging
        getCurrentSession: () => currentSession,
        getObservationHistory: () => observationHistory,
        getFireMissionHistory: () => fireMissionHistory
    };
})();

// Sacred DOM ready handler
document.addEventListener('DOMContentLoaded', function() {
    console.log('🎯 Sacred DOM loaded - FO Interface initializing');
    
    // Initialize any session data from page
    const sessionData = window.sessionData;
    if (sessionData) {
        window.FOInterface.initializeSession(sessionData);
    }
    
    // Add sacred crosshair animation CSS if not present
    if (!document.getElementById('sacred-crosshair-styles')) {
        const style = document.createElement('style');
        style.id = 'sacred-crosshair-styles';
        style.textContent = `
            @keyframes crosshair-pulse {
                0%, 100% { 
                    opacity: 1; 
                    transform: scale(1); 
                    border-color: var(--target-color, #ff4444);
                }
                50% { 
                    opacity: 0.7; 
                    transform: scale(1.2); 
                    border-color: var(--fo-accent, #ff6b35);
                }
            }
        `;
        document.head.appendChild(style);
    }
});