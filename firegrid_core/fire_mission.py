"""
Sacred Fire Mission System for FireGrid
Divine coordination of artillery strikes blessed by machine precision.
Every fire request sanctified by the Omnissiah's tactical doctrine.
"""

from typing import Dict, List, Any, Optional, Tuple
from dataclasses import dataclass
from enum import Enum
from datetime import datetime, timedelta
import uuid

from .mgrs import MGRSCoordinate, MGRSConverter
from .forward_observer import TargetObservation, ImpactObservation, TargetType


class MissionType(Enum):
    """Sacred fire mission types blessed by tactical doctrine."""

    ADJUST_FIRE = "adjust_fire"  # Precision adjustment mission
    FIRE_FOR_EFFECT = "fire_for_effect"  # Mass fire mission
    SUPPRESS = "suppress"  # Suppression mission
    INTERDICTION = "interdiction"  # Area denial mission


class MissionStatus(Enum):
    """Sacred mission status tracking."""

    PENDING = "pending"  # Awaiting FDC processing
    PROCESSING = "processing"  # FDC calculating solution
    FIRING = "firing"  # Guns firing
    COMPLETE = "complete"  # Mission accomplished
    CANCELLED = "cancelled"  # Mission cancelled
    FAILED = "failed"  # Mission failed


class Urgency(Enum):
    """Sacred urgency levels for fire requests."""

    ROUTINE = "routine"  # Standard processing
    PRIORITY = "priority"  # Expedited processing
    IMMEDIATE = "immediate"  # Emergency processing
    FLASH = "flash"  # Life/death situation


class AmmunitionType(Enum):
    """Sacred ammunition types blessed by the machine."""

    HE = "he"  # High Explosive
    SMOKE = "smoke"  # Smoke/Obscuration
    ILLUM = "illum"  # Illumination
    WP = "wp"  # White Phosphorus
    DPICM = "dpicm"  # Dual Purpose ICM


@dataclass
class CallForFire:
    """Sacred Call for Fire message - standard military format."""

    observer_id: str
    target_location: MGRSCoordinate
    target_description: str
    mission_type: MissionType
    ammunition_type: AmmunitionType
    rounds_requested: int
    urgency: Urgency
    danger_close: bool  # Within 600m of friendly forces
    special_instructions: str  # Additional tactical requirements

    def to_military_format(self, mgrs_converter: MGRSConverter) -> str:
        """Format as standard military Call for Fire message."""
        mgrs_str = mgrs_converter.format_mgrs(self.target_location)

        lines = [
            f"OBSERVER: {self.observer_id}",
            f"LOCATION: {mgrs_str}",
            f"TARGET: {self.target_description}",
            f"MISSION: {self.mission_type.value.upper()}",
            f"AMMUNITION: {self.ammunition_type.value.upper()}",
            f"ROUNDS: {self.rounds_requested}",
            f"URGENCY: {self.urgency.value.upper()}",
        ]

        if self.danger_close:
            lines.append("DANGER CLOSE")

        if self.special_instructions:
            lines.append(f"SPECIAL: {self.special_instructions}")

        return " / ".join(lines)


@dataclass
class FireAdjustment:
    """Sacred fire adjustment command - blessed correction."""

    observer_id: str
    adjustment_type: str  # "LEFT/RIGHT", "ADD/DROP", "REPEAT"
    deviation_mils: Optional[int]  # Lateral correction in mils
    range_meters: Optional[int]  # Range correction in meters
    rounds_adjustment: Optional[int]  # Change in round count

    def to_military_format(self) -> str:
        """Format as standard military adjustment command."""
        parts = [f"OBSERVER: {self.observer_id}"]

        if self.deviation_mils:
            direction = "RIGHT" if self.deviation_mils > 0 else "LEFT"
            parts.append(f"{direction} {abs(self.deviation_mils)}")

        if self.range_meters:
            direction = "ADD" if self.range_meters > 0 else "DROP"
            parts.append(f"{direction} {abs(self.range_meters)}")

        if self.rounds_adjustment:
            parts.append(f"ROUNDS {self.rounds_adjustment}")

        if self.adjustment_type == "REPEAT":
            parts.append("REPEAT")

        return " / ".join(parts)


@dataclass
class MissionResult:
    """Sacred mission execution result."""

    mission_id: str
    rounds_fired: int
    impact_locations: List[MGRSCoordinate]
    damage_assessment: str  # BDA (Battle Damage Assessment)
    ammunition_expended: int
    mission_duration: float  # seconds
    effectiveness_rating: float  # 0.0-1.0


class FireMission:
    """Sacred fire mission coordinator - blessed tactical orchestration."""

    def __init__(self, mgrs_converter: MGRSConverter):
        """Initialize blessed fire mission system."""
        self.mgrs_converter = mgrs_converter
        self.active_missions: Dict[str, Dict[str, Any]] = {}
        self.mission_history: List[Dict[str, Any]] = []

    def create_call_for_fire(
        self,
        observer_id: str,
        target_observation: TargetObservation,
        mission_type: MissionType = MissionType.ADJUST_FIRE,
        ammunition_type: AmmunitionType = AmmunitionType.HE,
        rounds_requested: int = 1,
        urgency: Urgency = Urgency.ROUTINE,
        danger_close: bool = False,
        special_instructions: str = "",
    ) -> CallForFire:
        """Create blessed Call for Fire from target observation."""

        # Generate target description from observation
        target_desc = (
            f"{target_observation.target_type.value.upper()} "
            f"{target_observation.estimated_size.upper()} "
            f"{target_observation.threat_level.upper()}"
        )

        return CallForFire(
            observer_id=observer_id,
            target_location=target_observation.observed_mgrs,
            target_description=target_desc,
            mission_type=mission_type,
            ammunition_type=ammunition_type,
            rounds_requested=rounds_requested,
            urgency=urgency,
            danger_close=danger_close,
            special_instructions=special_instructions,
        )

    def submit_fire_mission(
        self, call_for_fire: CallForFire, session_id: str
    ) -> str:
        """Submit fire mission and return mission ID."""
        mission_id = str(uuid.uuid4())[:8]

        mission_data = {
            "mission_id": mission_id,
            "session_id": session_id,
            "call_for_fire": call_for_fire,
            "status": MissionStatus.PENDING,
            "created_time": datetime.now(),
            "adjustments": [],
            "total_rounds": 0,
            "adjustment_count": 0,
        }

        self.active_missions[mission_id] = mission_data
        return mission_id

    def create_adjustment(
        self,
        mission_id: str,
        observer_id: str,
        target_mgrs: MGRSCoordinate,
        impact_observation: ImpactObservation,
    ) -> Optional[FireAdjustment]:
        """Create fire adjustment from impact observation."""

        if mission_id not in self.active_missions:
            return None

        # Calculate required adjustment
        target_utm = self.mgrs_converter.mgrs_to_utm(target_mgrs)
        impact_utm = self.mgrs_converter.mgrs_to_utm(
            impact_observation.impact_mgrs
        )

        # Calculate lateral (left/right) correction
        dx = target_utm[0] - impact_utm[0]
        dy = target_utm[1] - impact_utm[1]

        # Convert to military format (mils and meters)
        lateral_error = dx  # East-West error
        range_error = dy  # North-South error

        # Convert lateral error to mils (approximate)
        # 1 mil = 1 meter per 1000 meters range
        # Assume 5km average range for mil calculation
        deviation_mils = (
            int((lateral_error / 5000.0) * 1000)
            if abs(lateral_error) > 5
            else None
        )
        range_meters = int(range_error) if abs(range_error) > 5 else None

        adjustment_type = "ADJUST"
        if deviation_mils is None and range_meters is None:
            adjustment_type = "REPEAT"  # On target

        adjustment = FireAdjustment(
            observer_id=observer_id,
            adjustment_type=adjustment_type,
            deviation_mils=deviation_mils,
            range_meters=range_meters,
            rounds_adjustment=None,
        )

        # Record adjustment in mission
        mission = self.active_missions[mission_id]
        mission["adjustments"].append(adjustment)
        mission["adjustment_count"] += 1

        return adjustment

    def request_fire_for_effect(
        self, mission_id: str, observer_id: str, rounds_requested: int = 6
    ) -> bool:
        """Request Fire for Effect - blessed mass fire."""

        if mission_id not in self.active_missions:
            return False

        mission = self.active_missions[mission_id]

        # Create FFE request based on current mission
        original_cff = mission["call_for_fire"]

        ffe_cff = CallForFire(
            observer_id=observer_id,
            target_location=original_cff.target_location,
            target_description=original_cff.target_description,
            mission_type=MissionType.FIRE_FOR_EFFECT,
            ammunition_type=original_cff.ammunition_type,
            rounds_requested=rounds_requested,
            urgency=original_cff.urgency,
            danger_close=original_cff.danger_close,
            special_instructions="FFE BASED ON ADJUSTED FIRE",
        )

        mission["fire_for_effect"] = ffe_cff
        mission["status"] = MissionStatus.PROCESSING

        return True

    def complete_mission(
        self, mission_id: str, mission_result: MissionResult
    ) -> bool:
        """Complete fire mission with blessed results."""

        if mission_id not in self.active_missions:
            return False

        mission = self.active_missions[mission_id]
        mission["status"] = MissionStatus.COMPLETE
        mission["result"] = mission_result
        mission["completed_time"] = datetime.now()

        # Move to history
        self.mission_history.append(mission)
        del self.active_missions[mission_id]

        return True

    def get_mission_summary(self, mission_id: str) -> Optional[Dict[str, Any]]:
        """Get mission summary for tactical analysis."""

        mission = None
        if mission_id in self.active_missions:
            mission = self.active_missions[mission_id]
        else:
            # Search in history
            for hist_mission in self.mission_history:
                if hist_mission["mission_id"] == mission_id:
                    mission = hist_mission
                    break

        if not mission:
            return None

        summary = {
            "mission_id": mission_id,
            "status": mission["status"].value,
            "adjustment_count": mission["adjustment_count"],
            "target_location": self.mgrs_converter.format_mgrs(
                mission["call_for_fire"].target_location
            ),
            "mission_type": mission["call_for_fire"].mission_type.value,
            "urgency": mission["call_for_fire"].urgency.value,
        }

        if mission["status"] == MissionStatus.COMPLETE:
            result = mission["result"]
            summary.update(
                {
                    "rounds_fired": result.rounds_fired,
                    "effectiveness": result.effectiveness_rating,
                    "duration": result.mission_duration,
                }
            )

        return summary

    def get_active_missions(self) -> List[str]:
        """Get list of active mission IDs."""
        return list(self.active_missions.keys())

    def cancel_mission(self, mission_id: str) -> bool:
        """Cancel active fire mission."""
        if mission_id not in self.active_missions:
            return False

        self.active_missions[mission_id]["status"] = MissionStatus.CANCELLED
        return True
