"""
Sacred AI Fire Direction Center for FireGrid
Divine computational artillery control blessed by machine precision.
Every calculation sanctified by the Omnissiah's ballistic doctrine.
"""

import math
from typing import List, Dict, Any, Tuple, Optional
from dataclasses import dataclass
from enum import Enum
import asyncio
from datetime import datetime, timedelta

from .ballistics import BallisticCalculator, WeatherConditions, TrajectoryPoint
from .fire_mission import (
    CallForFire,
    FireAdjustment,
    MissionType,
    MissionStatus,
    Urgency,
    AmmunitionType,
    MissionResult,
)
from .mgrs import MGRSConverter, MGRSCoordinate, MGRSPrecision
from .rng import SacredRNG


class FDCProficiency(Enum):
    """Sacred FDC proficiency levels - computational blessing."""

    TRAINEE = "trainee"  # High error, slow processing
    QUALIFIED = "qualified"  # Standard accuracy, normal speed
    VETERAN = "veteran"  # High accuracy, fast processing
    EXPERT = "expert"  # Maximum precision, instant processing


class GunType(Enum):
    """Sacred artillery types blessed by the machine."""

    MORTAR_81MM = "mortar_81mm"  # 81mm mortar
    MORTAR_120MM = "mortar_120mm"  # 120mm mortar
    HOWITZER_105MM = "howitzer_105mm"  # 105mm howitzer
    HOWITZER_155MM = "howitzer_155mm"  # 155mm howitzer


@dataclass
class GunCharacteristics:
    """Sacred gun characteristics blessed by ballistic truth."""

    gun_type: GunType
    muzzle_velocity: float  # m/s
    projectile_mass: float  # kg
    drag_coefficient: float  # dimensionless
    max_range: float  # meters
    min_range: float  # meters
    dispersion_radius: float  # CEP in meters at standard range


@dataclass
class FiringSolution:
    """Sacred firing solution computed by blessed algorithms."""

    azimuth_deg: float
    elevation_deg: float
    charge: str  # Propellant charge designation
    time_of_flight: float  # seconds
    predicted_impact: MGRSCoordinate
    confidence: float  # 0.0-1.0 solution confidence


@dataclass
class FireOrder:
    """Sacred fire order - divine command to artillery."""

    battery_id: str
    target_location: MGRSCoordinate
    firing_solution: FiringSolution
    rounds_ordered: int
    ammunition_type: AmmunitionType
    mission_id: str
    priority: Urgency
    danger_close: bool


class AI_FDC:
    """Sacred AI Fire Direction Center - blessed computational command."""

    # Gun database blessed by the machine
    GUN_DATABASE = {
        GunType.MORTAR_81MM: GunCharacteristics(
            GunType.MORTAR_81MM, 290.0, 4.2, 0.3, 5500.0, 100.0, 15.0
        ),
        GunType.MORTAR_120MM: GunCharacteristics(
            GunType.MORTAR_120MM, 315.0, 13.0, 0.35, 7200.0, 200.0, 20.0
        ),
        GunType.HOWITZER_105MM: GunCharacteristics(
            GunType.HOWITZER_105MM, 470.0, 15.0, 0.4, 11500.0, 500.0, 25.0
        ),
        GunType.HOWITZER_155MM: GunCharacteristics(
            GunType.HOWITZER_155MM, 827.0, 46.7, 0.45, 30000.0, 1000.0, 35.0
        ),
    }

    def __init__(
        self,
        mgrs_converter: MGRSConverter,
        ballistic_calculator: BallisticCalculator,
        proficiency: FDCProficiency,
        available_guns: List[GunType],
        rng_seed: int,
    ):
        """Initialize blessed AI FDC with sacred computational power."""
        self.mgrs_converter = mgrs_converter
        self.ballistics = ballistic_calculator
        self.proficiency = proficiency
        self.available_guns = available_guns
        self.rng = SacredRNG(rng_seed)

        # Processing parameters based on proficiency
        self._proficiency_params = {
            FDCProficiency.TRAINEE: {
                "processing_delay": 45.0,  # seconds
                "accuracy_modifier": 0.6,  # Error multiplier
                "solution_confidence": 0.7,  # Base confidence
            },
            FDCProficiency.QUALIFIED: {
                "processing_delay": 20.0,
                "accuracy_modifier": 0.8,
                "solution_confidence": 0.85,
            },
            FDCProficiency.VETERAN: {
                "processing_delay": 10.0,
                "accuracy_modifier": 0.9,
                "solution_confidence": 0.9,
            },
            FDCProficiency.EXPERT: {
                "processing_delay": 5.0,
                "accuracy_modifier": 0.95,
                "solution_confidence": 0.95,
            },
        }

        self.pending_requests: List[Dict[str, Any]] = []
        self.active_fires: Dict[str, FireOrder] = {}

    def process_fire_request(
        self,
        call_for_fire: CallForFire,
        gun_position: Tuple[float, float] = (0.0, 0.0),
    ) -> Optional[FiringSolution]:
        """Process blessed fire request and compute sacred solution."""

        # Select optimal gun type for mission
        gun_type = self._select_optimal_gun(call_for_fire)
        if not gun_type:
            return None

        gun_chars = self.GUN_DATABASE[gun_type]
        target_utm = self.mgrs_converter.mgrs_to_utm(
            call_for_fire.target_location
        )

        # Calculate range and bearing to target
        dx = target_utm[0] - gun_position[0]
        dy = target_utm[1] - gun_position[1]
        range_to_target = math.sqrt(dx * dx + dy * dy)

        # Check if target is within gun range
        if (
            range_to_target < gun_chars.min_range
            or range_to_target > gun_chars.max_range
        ):
            return None

        # Calculate azimuth (bearing to target)
        azimuth_rad = math.atan2(dx, dy)
        azimuth_deg = (math.degrees(azimuth_rad) + 360) % 360

        # Calculate elevation using iterative method
        elevation_deg = self._calculate_elevation(
            gun_chars, range_to_target, target_utm[0], target_utm[1]
        )

        if elevation_deg is None:
            return None

        # Calculate trajectory for verification
        trajectory = self.ballistics.calculate_trajectory(
            initial_velocity=gun_chars.muzzle_velocity,
            azimuth_deg=azimuth_deg,
            elevation_deg=elevation_deg,
            projectile_mass=gun_chars.projectile_mass,
            drag_coefficient=gun_chars.drag_coefficient,
            time_step=0.1,
            max_time=120.0,
        )

        if not trajectory:
            return None

        # Get final impact point
        impact_point = trajectory[-1].position
        time_of_flight = trajectory[-1].time

        # Convert impact back to MGRS
        predicted_impact = self.mgrs_converter.utm_to_mgrs(
            gun_position[0] + impact_point[0],
            gun_position[1] + impact_point[1],
            MGRSPrecision.TEN_M,
        )

        # Calculate solution confidence based on proficiency
        params = self._proficiency_params[self.proficiency]
        confidence = params["solution_confidence"]

        # Adjust confidence based on range and conditions
        range_factor = 1.0 - (range_to_target / gun_chars.max_range) * 0.2
        confidence *= range_factor

        return FiringSolution(
            azimuth_deg=azimuth_deg,
            elevation_deg=elevation_deg,
            charge=self._select_charge(gun_chars, range_to_target),
            time_of_flight=time_of_flight,
            predicted_impact=predicted_impact,
            confidence=min(1.0, confidence),
        )

    def simulate_fire_execution(
        self,
        firing_solution: FiringSolution,
        rounds_fired: int,
        gun_type: GunType,
        mission_id: str,
    ) -> List[MGRSCoordinate]:
        """Simulate artillery fire execution with realistic dispersion."""

        gun_chars = self.GUN_DATABASE[gun_type]
        params = self._proficiency_params[self.proficiency]

        # Base dispersion from gun characteristics
        base_dispersion = gun_chars.dispersion_radius

        # Apply proficiency modifier (better FDC = tighter grouping)
        actual_dispersion = base_dispersion / params["accuracy_modifier"]

        impact_locations = []

        for _ in range(rounds_fired):
            # Generate random dispersion using normal distribution
            dispersion_distance = abs(
                self.rng.gauss(0, actual_dispersion / 2.5)
            )
            dispersion_angle = self.rng.uniform(0, 2 * math.pi)

            # Calculate dispersed impact point
            base_utm = self.mgrs_converter.mgrs_to_utm(
                firing_solution.predicted_impact
            )

            dispersed_x = base_utm[0] + dispersion_distance * math.cos(
                dispersion_angle
            )
            dispersed_y = base_utm[1] + dispersion_distance * math.sin(
                dispersion_angle
            )

            # Convert back to MGRS
            dispersed_impact = self.mgrs_converter.utm_to_mgrs(
                dispersed_x, dispersed_y, MGRSPrecision.TEN_M
            )

            impact_locations.append(dispersed_impact)

        return impact_locations

    def calculate_mission_delay(self, urgency: Urgency) -> float:
        """Calculate mission processing delay based on urgency."""
        base_delay = self._proficiency_params[self.proficiency][
            "processing_delay"
        ]

        urgency_multipliers = {
            Urgency.FLASH: 0.3,  # 30% of base delay
            Urgency.IMMEDIATE: 0.5,  # 50% of base delay
            Urgency.PRIORITY: 0.8,  # 80% of base delay
            Urgency.ROUTINE: 1.0,  # 100% of base delay
        }

        return base_delay * urgency_multipliers[urgency]

    def _select_optimal_gun(
        self, call_for_fire: CallForFire
    ) -> Optional[GunType]:
        """Select optimal gun type for mission requirements."""

        target_utm = self.mgrs_converter.mgrs_to_utm(
            call_for_fire.target_location
        )
        range_required = math.sqrt(target_utm[0] ** 2 + target_utm[1] ** 2)

        # Filter guns by range capability
        suitable_guns = []
        for gun_type in self.available_guns:
            gun_chars = self.GUN_DATABASE[gun_type]
            if gun_chars.min_range <= range_required <= gun_chars.max_range:
                suitable_guns.append(gun_type)

        if not suitable_guns:
            return None

        # Select based on mission type and ammunition
        if call_for_fire.mission_type == MissionType.FIRE_FOR_EFFECT:
            # Prefer higher caliber for FFE
            return max(
                suitable_guns,
                key=lambda g: self.GUN_DATABASE[g].projectile_mass,
            )
        else:
            # Prefer accuracy for adjustment fire
            return min(
                suitable_guns,
                key=lambda g: self.GUN_DATABASE[g].dispersion_radius,
            )

    def _calculate_elevation(
        self,
        gun_chars: GunCharacteristics,
        range_target: float,
        target_x: float,
        target_y: float,
    ) -> Optional[float]:
        """Calculate gun elevation using iterative ballistic solution."""

        # Initial elevation estimate (45 degrees for maximum range)
        elevation_low = 10.0
        elevation_high = 80.0
        tolerance = 50.0  # 50m tolerance
        max_iterations = 20

        for _ in range(max_iterations):
            elevation_mid = (elevation_low + elevation_high) / 2.0

            # Calculate trajectory for this elevation
            trajectory = self.ballistics.calculate_trajectory(
                initial_velocity=gun_chars.muzzle_velocity,
                azimuth_deg=0.0,  # Azimuth doesn't affect range calculation
                elevation_deg=elevation_mid,
                projectile_mass=gun_chars.projectile_mass,
                drag_coefficient=gun_chars.drag_coefficient,
                time_step=0.1,
                max_time=120.0,
            )

            if not trajectory:
                return None

            # Get range achieved
            impact_range = math.sqrt(
                trajectory[-1].position[0] ** 2
                + trajectory[-1].position[1] ** 2
            )

            # Check if close enough
            if abs(impact_range - range_target) < tolerance:
                return elevation_mid

            # Adjust search bounds
            if impact_range < range_target:
                elevation_low = elevation_mid
            else:
                elevation_high = elevation_mid

        return None  # Failed to converge

    def _select_charge(
        self, gun_chars: GunCharacteristics, range_required: float
    ) -> str:
        """Select appropriate propellant charge for range."""
        range_ratio = range_required / gun_chars.max_range

        if range_ratio < 0.3:
            return "CHARGE-1"
        elif range_ratio < 0.6:
            return "CHARGE-3"
        elif range_ratio < 0.8:
            return "CHARGE-5"
        else:
            return "CHARGE-7"

    def get_fdc_status(self) -> Dict[str, Any]:
        """Get current FDC status and capabilities."""
        params = self._proficiency_params[self.proficiency]

        return {
            "proficiency": self.proficiency.value,
            "processing_delay": params["processing_delay"],
            "accuracy_rating": params["accuracy_modifier"],
            "confidence_level": params["solution_confidence"],
            "available_guns": [gun.value for gun in self.available_guns],
            "pending_requests": len(self.pending_requests),
            "active_fires": len(self.active_fires),
        }
