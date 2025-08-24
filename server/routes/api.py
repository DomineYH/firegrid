"""
Sacred API Routes for FireGrid FO Simulation
Divine REST endpoints blessed by the Omnissiah's data flows.
Each endpoint sanctified for tactical FO training communion.
"""

from fastapi import APIRouter, HTTPException, Depends
from typing import Dict, Any, Optional, List
from datetime import datetime
import json

from firegrid_core.mgrs import MGRSConverter, MGRSCoordinate, MGRSPrecision
from firegrid_core.forward_observer import (
    ForwardObserver, FOExperience, TargetType, TargetObservation
)
from firegrid_core.fire_mission import (
    FireMission, CallForFire, MissionType, AmmunitionType, FireAdjustment, MissionStatus, Urgency
)
from firegrid_core.ai_fdc import AI_FDC, FDCProficiency, GunType
from firegrid_core.ballistics import BallisticCalculator
from firegrid_core.target_manager import TargetManager
from firegrid_core.fo_scoring import FOScoringSystem
from firegrid_core.schemas import IMapMeta
from server.routes.game import active_sessions, get_map_metadata

router = APIRouter(prefix="/api", tags=["api"])


def get_session_data(session_id: str) -> Dict[str, Any]:
    """Retrieve blessed session data from the sacred memory banks."""
    if session_id not in active_sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    return active_sessions[session_id]


@router.post("/session/{session_id}/observe")
async def observe_target(
    session_id: str,
    observation_data: Dict[str, Any]
):
    """Sacred target observation through blessed FO sight."""
    session = get_session_data(session_id)
    
    # Extract observation parameters
    pixel_x = observation_data.get("pixel_x")
    pixel_y = observation_data.get("pixel_y")
    target_type = observation_data.get("target_type", "UNKNOWN")
    
    if pixel_x is None or pixel_y is None:
        raise HTTPException(status_code=400, detail="Invalid coordinates")
    
    # Create FO instance based on session observer
    fo_experience = FOExperience.TRAINEE  # Default experience
    observer_id = session.get("observer_id", "FO001")
    
    # Initialize ballistic calculator if needed
    if "ballistic_calculator" not in session:
        session["ballistic_calculator"] = BallisticCalculator()
    
    forward_observer = ForwardObserver(
        mgrs_converter=session["mgrs_converter"],
        ballistic_calculator=session["ballistic_calculator"],
        experience_level=fo_experience,
        rng_seed=42  # Fixed seed for deterministic testing
    )
    
    # Perform target observation
    target_type_enum = TargetType(target_type.lower())
    observation = forward_observer.observe_target(
        (pixel_x, pixel_y), target_type_enum, MGRSPrecision.TEN_M
    )
    
    # Store observation in session
    if "observations" not in session:
        session["observations"] = []
    session["observations"].append({
        "observation_id": len(session["observations"]) + 1,
        "pixel_position": (pixel_x, pixel_y),
        "observed_mgrs": session["mgrs_converter"].format_mgrs(observation.observed_mgrs),
        "target_type": observation.target_type.value,
        "confidence": observation.confidence,
        "observation_time": observation.observation_time,
        "timestamp": datetime.now().isoformat()
    })
    
    return {
        "success": True,
        "observation": {
            "mgrs_coordinate": session["mgrs_converter"].format_mgrs(observation.observed_mgrs),
            "target_type": observation.target_type.value,
            "confidence": round(observation.confidence, 2),
            "observation_time": round(observation.observation_time, 1)
        }
    }


@router.post("/session/{session_id}/fire_mission")
async def request_fire_mission(
    session_id: str,
    mission_data: Dict[str, Any]
):
    """Submit blessed Call for Fire to the sacred FDC."""
    session = get_session_data(session_id)
    
    # Extract mission parameters
    target_mgrs = mission_data.get("target_mgrs")
    mission_type = mission_data.get("mission_type", "ADJUST_FIRE")
    ammo_type = mission_data.get("ammo_type", "HE")
    rounds_requested = mission_data.get("rounds", 1)
    
    if not target_mgrs:
        raise HTTPException(status_code=400, detail="Target coordinates required")
    
    # Parse MGRS coordinate
    try:
        mgrs_coord = session["mgrs_converter"].parse_mgrs(target_mgrs)
    except Exception as e:
        raise HTTPException(status_code=400, detail="Invalid MGRS coordinate")
    
    # Create fire mission
    observer_id = session.get("observer_id", "FO001")
    fire_mission = FireMission(session["mgrs_converter"])
    
    # Create synthetic target observation for fire request
    target_obs = TargetObservation(
        target_id="OBS_" + str(len(session.get("observations", [])) + 1),
        observed_mgrs=mgrs_coord,
        target_type=TargetType.UNKNOWN,
        confidence=0.8,
        observation_time=5.0,
        estimated_size="medium",
        threat_level="high"
    )
    
    # Submit call for fire
    call_for_fire = fire_mission.create_call_for_fire(
        observer_id,
        target_obs,
        mission_type=MissionType(mission_type),
        ammunition_type=AmmunitionType(ammo_type),
        rounds_requested=rounds_requested
    )
    
    # Process through AI FDC
    if "ai_fdc" not in session:
        # Initialize ballistic calculator if needed
        if "ballistic_calculator" not in session:
            session["ballistic_calculator"] = BallisticCalculator()
        
        session["ai_fdc"] = AI_FDC(
            mgrs_converter=session["mgrs_converter"],
            ballistic_calculator=session["ballistic_calculator"],
            proficiency=FDCProficiency.QUALIFIED,
            available_guns=[GunType.MORTAR_81MM, GunType.HOWITZER_105MM],
            rng_seed=42  # Fixed seed for deterministic testing
        )
    
    firing_solution = session["ai_fdc"].process_fire_request(call_for_fire)
    
    if not firing_solution:
        raise HTTPException(status_code=400, detail="FDC unable to process fire request")
    
    # Store mission in session
    if "fire_missions" not in session:
        session["fire_missions"] = []
    
    mission_record = {
        "mission_id": f"M{len(session['fire_missions']) + 1:03d}",
        "call_for_fire": {
            "target_mgrs": target_mgrs,
            "mission_type": mission_type,
            "ammunition_type": ammo_type,
            "rounds_requested": rounds_requested
        },
        "firing_solution": {
            "azimuth": firing_solution.azimuth_deg,
            "elevation": firing_solution.elevation_deg,
            "charge": firing_solution.charge,
            "time_of_flight": firing_solution.time_of_flight,
            "impact_mgrs": session["mgrs_converter"].format_mgrs(firing_solution.predicted_impact)
        },
        "status": "SHOT",
        "timestamp": datetime.now().isoformat()
    }
    
    session["fire_missions"].append(mission_record)
    
    return {
        "success": True,
        "mission_id": mission_record["mission_id"],
        "status": "SHOT",
        "time_of_flight": round(firing_solution.time_of_flight, 1),
        "impact_predicted": session["mgrs_converter"].format_mgrs(firing_solution.predicted_impact)
    }


@router.get("/session/{session_id}/impact/{mission_id}")
async def get_impact_result(session_id: str, mission_id: str):
    """Retrieve blessed impact analysis from the sacred sensors."""
    session = get_session_data(session_id)
    
    # Find mission record
    missions = session.get("fire_missions", [])
    mission = next((m for m in missions if m["mission_id"] == mission_id), None)
    
    if not mission:
        raise HTTPException(status_code=404, detail="Mission not found")
    
    # Simulate impact observation (in real system, would come from sensors)
    predicted_mgrs = mission["firing_solution"]["impact_mgrs"]
    
    # Add some realistic error for training simulation
    import random
    random.seed(hash(mission_id))  # Deterministic for same mission
    
    coord = session["mgrs_converter"].parse_mgrs(predicted_mgrs)
    utm_east, utm_north = session["mgrs_converter"].mgrs_to_utm(coord)
    
    # Add 10-50m error to simulate real impact dispersion
    error_east = random.uniform(-50, 50)
    error_north = random.uniform(-50, 50)
    
    actual_utm = (utm_east + error_east, utm_north + error_north)
    actual_mgrs = session["mgrs_converter"].utm_to_mgrs(
        actual_utm[0], actual_utm[1], MGRSPrecision.TEN_M
    )
    
    # Update mission with impact data
    mission["impact_result"] = {
        "actual_mgrs": session["mgrs_converter"].format_mgrs(actual_mgrs),
        "error_meters": round((error_east**2 + error_north**2)**0.5, 1),
        "effect": "NO EFFECT" if abs(error_east) > 25 or abs(error_north) > 25 else "SUPPRESSED"
    }
    mission["status"] = "IMPACT"
    
    return {
        "success": True,
        "mission_id": mission_id,
        "impact": {
            "actual_mgrs": session["mgrs_converter"].format_mgrs(actual_mgrs),
            "predicted_mgrs": predicted_mgrs,
            "error_meters": mission["impact_result"]["error_meters"],
            "effect": mission["impact_result"]["effect"]
        }
    }


@router.post("/session/{session_id}/adjust")
async def submit_fire_adjustment(
    session_id: str,
    adjustment_data: Dict[str, Any]
):
    """Submit blessed fire adjustment for improved accuracy."""
    session = get_session_data(session_id)
    
    mission_id = adjustment_data.get("mission_id")
    adjustment_text = adjustment_data.get("adjustment", "")
    
    if not mission_id or not adjustment_text:
        raise HTTPException(status_code=400, detail="Mission ID and adjustment required")
    
    # Find and update mission
    missions = session.get("fire_missions", [])
    mission = next((m for m in missions if m["mission_id"] == mission_id), None)
    
    if not mission:
        raise HTTPException(status_code=404, detail="Mission not found")
    
    # Store adjustment
    if "adjustments" not in mission:
        mission["adjustments"] = []
    
    mission["adjustments"].append({
        "adjustment_text": adjustment_text,
        "timestamp": datetime.now().isoformat()
    })
    
    mission["status"] = "ADJUSTED"
    
    return {
        "success": True,
        "message": f"Adjustment recorded for mission {mission_id}",
        "adjustments_count": len(mission["adjustments"])
    }


@router.get("/session/{session_id}/score")
async def get_current_score(session_id: str):
    """Retrieve blessed performance score from the sacred assessor."""
    session = get_session_data(session_id)
    
    # Initialize scoring system
    scoring_system = FOScoringSystem(session["mgrs_converter"])
    
    # Calculate basic metrics (simplified for web API)
    observations = session.get("observations", [])
    fire_missions = session.get("fire_missions", [])
    
    completed_missions = [m for m in fire_missions if "impact_result" in m]
    total_adjustments = sum(len(m.get("adjustments", [])) for m in fire_missions)
    
    # Simple scoring calculation
    accuracy_score = max(0, 100 - (total_adjustments * 10))
    effectiveness_score = len(completed_missions) * 20
    total_score = (accuracy_score + effectiveness_score) / 2
    
    # Update session score
    session["current_score"] = total_score
    session["accuracy_score"] = accuracy_score
    session["effectiveness_score"] = effectiveness_score
    
    return {
        "success": True,
        "scores": {
            "total_score": round(total_score, 1),
            "accuracy_score": round(accuracy_score, 1),
            "effectiveness_score": round(effectiveness_score, 1),
            "observations_count": len(observations),
            "missions_count": len(fire_missions),
            "adjustments_count": total_adjustments
        }
    }


@router.get("/session/{session_id}/status")
async def get_session_status(session_id: str):
    """Retrieve blessed session status from the sacred memory."""
    session = get_session_data(session_id)
    
    return {
        "success": True,
        "session": {
            "session_id": session_id,
            "observer_id": session.get("observer_id", "Unknown"),
            "scenario_id": session.get("scenario_id", "Unknown"),
            "status": session.get("status", "active"),
            "start_time": session.get("start_time"),
            "observations_count": len(session.get("observations", [])),
            "missions_count": len(session.get("fire_missions", [])),
            "current_score": session.get("current_score", 0)
        }
    }


@router.post("/session/{session_id}/spawn_target")
async def spawn_random_target(session_id: str):
    """Spawn blessed random target by the Omnissiah's will."""
    session = get_session_data(session_id)
    target_manager = session.get("target_manager")
    
    if not target_manager:
        raise HTTPException(status_code=400, detail="Target manager not initialized")
    
    # Generate sacred target counter
    existing_targets = len(session.get("spawned_targets", []))
    new_target_id = f"RT{existing_targets + 1:03d}"  # RT001, RT002, etc.
    
    # Sacred random target generation
    map_bounds = (100, 100, 1900, 1400)  # Same bounds as scenario
    new_target = target_manager.generate_random_target(map_bounds, new_target_id)
    
    # Add target to active session
    target_manager.add_target_to_session(new_target)
    
    # Track spawned targets in session
    if "spawned_targets" not in session:
        session["spawned_targets"] = []
    session["spawned_targets"].append(new_target_id)
    
    # Convert to client format
    target_data = {
        "id": new_target.target_id,
        "mgrs": session["mgrs_converter"].format_mgrs(new_target.position_mgrs),
        "type": new_target.target_type.value,
        "status": new_target.status.value,
        "priority": new_target.priority,
        "pixel_x": session["mgrs_converter"].mgrs_to_pixel(new_target.position_mgrs)[0],
        "pixel_y": session["mgrs_converter"].mgrs_to_pixel(new_target.position_mgrs)[1],
        "description": new_target.description
    }
    
    return {
        "success": True,
        "target": target_data,
        "message": f"Target {new_target_id} spawned by machine spirit",
        "next_spawn_delay": target_manager.get_next_target_spawn_delay()
    }


@router.get("/session/{session_id}/targets")
async def get_active_targets(session_id: str):
    """Retrieve blessed active targets from the sacred battlefield."""
    session = get_session_data(session_id)
    target_manager = session.get("target_manager")
    
    if not target_manager:
        return {"success": True, "targets": []}
    
    # Get all active targets
    active_targets = []
    for target in target_manager.target_states.values():
        if target.status.value != "destroyed":
            target_data = {
                "id": target.target_id,
                "mgrs": session["mgrs_converter"].format_mgrs(target.position_mgrs),
                "type": target.target_type.value,
                "status": target.status.value,
                "priority": target.priority,
                "pixel_x": session["mgrs_converter"].mgrs_to_pixel(target.position_mgrs)[0],
                "pixel_y": session["mgrs_converter"].mgrs_to_pixel(target.position_mgrs)[1],
                "description": target.description
            }
            active_targets.append(target_data)
    
    return {
        "success": True,
        "targets": active_targets,
        "count": len(active_targets)
    }


@router.post("/session/{session_id}/adjust_coordinates")
async def adjust_fire_coordinates(
    session_id: str,
    adjustment_data: Dict[str, Any]
):
    """Sacred coordinate adjustment blessed by FO precision."""
    session = get_session_data(session_id)
    
    new_mgrs = adjustment_data.get("new_mgrs")
    mission_id = adjustment_data.get("mission_id")
    adjustment_reason = adjustment_data.get("reason", "FO adjustment")
    
    if not new_mgrs:
        raise HTTPException(status_code=400, detail="New MGRS coordinates required")
    
    # Validate MGRS format
    try:
        mgrs_coord = session["mgrs_converter"].parse_mgrs(new_mgrs)
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid MGRS coordinate format")
    
    # Track coordinate adjustments in session
    if "coordinate_adjustments" not in session:
        session["coordinate_adjustments"] = []
    
    adjustment_record = {
        "adjustment_id": len(session["coordinate_adjustments"]) + 1,
        "mission_id": mission_id,
        "new_mgrs": new_mgrs,
        "reason": adjustment_reason,
        "timestamp": datetime.now().isoformat()
    }
    
    session["coordinate_adjustments"].append(adjustment_record)
    
    # Update mission if specified
    if mission_id:
        missions = session.get("fire_missions", [])
        mission = next((m for m in missions if m["mission_id"] == mission_id), None)
        if mission:
            if "coordinate_adjustments" not in mission:
                mission["coordinate_adjustments"] = []
            mission["coordinate_adjustments"].append({
                "new_mgrs": new_mgrs,
                "reason": adjustment_reason,
                "timestamp": datetime.now().isoformat()
            })
    
    return {
        "success": True,
        "adjustment": adjustment_record,
        "message": f"Coordinates adjusted by the machine spirit - {adjustment_reason}"
    }