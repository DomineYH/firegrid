"""
Sacred Forward Observer System for FireGrid
The blessed eyes and voice of battlefield coordination.
Every observation sanctified by the Omnissiah's precision.
"""

import math
from typing import Tuple, List, Optional, Dict, Any
from dataclasses import dataclass
from enum import Enum
from datetime import datetime, timedelta

from .mgrs import (
    MGRSConverter,
    MGRSCoordinate,
    MGRSPrecision,
    AccuracyEvaluator,
    CoordinateAccuracy,
)
from .ballistics import BallisticCalculator, WeatherConditions
from .rng import SacredRNG


class TargetType(str, Enum):
    """Sacred target classifications for FO operations."""

    PERSONNEL = "personnel"
    VEHICLE = "vehicle"
    BUNKER = "bunker"
    MORTAR = "mortar"
    SNIPER = "sniper"
    UNKNOWN = "unknown"


class FOExperience(Enum):
    """Sacred levels of Forward Observer experience."""

    TRAINEE = "trainee"  # High coordinate error, slow observations
    QUALIFIED = "qualified"  # Medium accuracy, standard speed
    VETERAN = "veteran"  # High accuracy, fast observations
    EXPERT = "expert"  # Maximum accuracy, instant observations


@dataclass
class TargetObservation:
    """Sacred target observation blessed by FO sight."""

    target_id: str
    observed_mgrs: MGRSCoordinate
    target_type: TargetType
    confidence: float  # 0.0-1.0, observation confidence
    observation_time: float  # seconds to observe
    estimated_size: str  # "small", "medium", "large"
    threat_level: str  # "low", "medium", "high", "critical"

    def format_mgrs_string(self, converter: MGRSConverter) -> str:
        """Format MGRS coordinate as standard military string."""
        return converter.format_mgrs(self.observed_mgrs)


@dataclass
class ImpactObservation:
    """Sacred impact point observation by FO eyes."""

    impact_mgrs: MGRSCoordinate
    miss_distance: float  # meters from intended target
    direction_from_target: float  # degrees, impact relative to target
    damage_assessment: str  # "no_effect", "suppressed", "destroyed"
    observation_quality: str  # "clear", "obscured", "estimated"


class ForwardObserver:
    """Sacred Forward Observer - blessed battlefield coordinator."""

    def __init__(
        self,
        mgrs_converter: MGRSConverter,
        ballistic_calculator: BallisticCalculator,
        experience_level: FOExperience,
        rng_seed: int,
    ):
        """Initialize blessed Forward Observer with sacred tools."""
        self.mgrs_converter = mgrs_converter
        self.ballistics = ballistic_calculator
        self.experience = experience_level
        self.rng = SacredRNG(rng_seed)

        # Experience-based accuracy modifiers
        self._accuracy_modifiers = {
            FOExperience.TRAINEE: {
                "coordinate_error": 50.0,  # ±50m average error
                "observation_time": 30.0,  # 30 seconds to observe
                "confidence_base": 0.6,  # 60% base confidence
            },
            FOExperience.QUALIFIED: {
                "coordinate_error": 25.0,  # ±25m average error
                "observation_time": 15.0,  # 15 seconds to observe
                "confidence_base": 0.75,  # 75% base confidence
            },
            FOExperience.VETERAN: {
                "coordinate_error": 10.0,  # ±10m average error
                "observation_time": 8.0,  # 8 seconds to observe
                "confidence_base": 0.85,  # 85% base confidence
            },
            FOExperience.EXPERT: {
                "coordinate_error": 5.0,  # ±5m average error
                "observation_time": 3.0,  # 3 seconds to observe
                "confidence_base": 0.95,  # 95% base confidence
            },
        }

    def observe_target(
        self,
        pixel_position: Tuple[int, int],
        target_type: TargetType = TargetType.UNKNOWN,
        precision: MGRSPrecision = MGRSPrecision.TEN_M,
    ) -> TargetObservation:
        """Sacred target observation blessed by machine sight."""

        # Convert pixel to MGRS with experience-based error
        base_mgrs = self.mgrs_converter.pixel_to_mgrs(
            pixel_position[0], pixel_position[1], precision
        )

        # Apply experience-based coordinate error
        modifiers = self._accuracy_modifiers[self.experience]
        error_radius = modifiers["coordinate_error"]

        # Add random error based on experience
        error_angle = self.rng.uniform(0, 2 * math.pi)
        # Use normal distribution clamped to error radius
        error_distance = min(
            error_radius, abs(self.rng.gauss(0, error_radius / 3))
        )

        # Calculate error in UTM coordinates
        utm_coords = self.mgrs_converter.mgrs_to_utm(base_mgrs)
        error_x = error_distance * math.cos(error_angle)
        error_y = error_distance * math.sin(error_angle)

        # Apply error and convert back to MGRS
        adjusted_utm = (utm_coords[0] + error_x, utm_coords[1] + error_y)
        observed_mgrs = self.mgrs_converter.utm_to_mgrs(
            adjusted_utm[0], adjusted_utm[1], precision
        )

        # Calculate observation confidence
        confidence = modifiers["confidence_base"]
        if target_type == TargetType.UNKNOWN:
            confidence *= 0.8  # Lower confidence for unknown targets

        # Estimate target characteristics
        size_estimates = ["small", "medium", "large"]
        threat_levels = ["low", "medium", "high", "critical"]

        estimated_size = self.rng.choice(size_estimates)
        threat_level = self._estimate_threat_level(target_type)

        return TargetObservation(
            target_id=f"T{self.rng.randint(1000, 9999)}",
            observed_mgrs=observed_mgrs,
            target_type=target_type,
            confidence=min(1.0, confidence),
            observation_time=modifiers["observation_time"],
            estimated_size=estimated_size,
            threat_level=threat_level,
        )

    def observe_impact(
        self,
        impact_pixel: Tuple[int, int],
        target_mgrs: MGRSCoordinate,
        precision: MGRSPrecision = MGRSPrecision.TEN_M,
    ) -> ImpactObservation:
        """Sacred impact observation blessed by FO analysis."""

        # Convert impact pixel to MGRS with observation error
        modifiers = self._accuracy_modifiers[self.experience]
        error_radius = (
            modifiers["coordinate_error"] * 0.5
        )  # Less error for impacts

        base_impact_mgrs = self.mgrs_converter.pixel_to_mgrs(
            impact_pixel[0], impact_pixel[1], precision
        )

        # Add observation error
        error_angle = self.rng.uniform(0, 2 * math.pi)
        # Use normal distribution clamped to error radius
        error_distance = min(
            error_radius, abs(self.rng.gauss(0, error_radius / 3))
        )

        utm_impact = self.mgrs_converter.mgrs_to_utm(base_impact_mgrs)
        error_x = error_distance * math.cos(error_angle)
        error_y = error_distance * math.sin(error_angle)

        observed_impact_mgrs = self.mgrs_converter.utm_to_mgrs(
            utm_impact[0] + error_x, utm_impact[1] + error_y, precision
        )

        # Calculate miss distance and direction
        target_utm = self.mgrs_converter.mgrs_to_utm(target_mgrs)
        impact_utm = self.mgrs_converter.mgrs_to_utm(observed_impact_mgrs)

        dx = impact_utm[0] - target_utm[0]
        dy = impact_utm[1] - target_utm[1]
        miss_distance = math.sqrt(dx * dx + dy * dy)

        # Direction from target to impact (military bearing)
        direction_rad = math.atan2(dx, dy)
        direction_deg = (math.degrees(direction_rad) + 360) % 360

        # Damage assessment based on miss distance
        if miss_distance <= 5.0:
            damage = "destroyed"
        elif miss_distance <= 15.0:
            damage = "suppressed"
        else:
            damage = "no_effect"

        # Observation quality based on experience and conditions
        quality_weights = {"clear": 0.7, "obscured": 0.2, "estimated": 0.1}
        if self.experience == FOExperience.EXPERT:
            quality_weights["clear"] = 0.9
        elif self.experience == FOExperience.TRAINEE:
            quality_weights["estimated"] = 0.4

        # Simple weighted choice implementation
        choices = list(quality_weights.keys())
        weights = list(quality_weights.values())
        total_weight = sum(weights)
        rand_val = self.rng.uniform(0, total_weight)

        cumulative = 0
        for choice, weight in zip(choices, weights):
            cumulative += weight
            if rand_val <= cumulative:
                observation_quality = choice
                break
        else:
            observation_quality = choices[0]

        return ImpactObservation(
            impact_mgrs=observed_impact_mgrs,
            miss_distance=miss_distance,
            direction_from_target=direction_deg,
            damage_assessment=damage,
            observation_quality=observation_quality,
        )

    def calculate_correction(
        self, target_mgrs: MGRSCoordinate, impact_mgrs: MGRSCoordinate
    ) -> Dict[str, Any]:
        """Calculate fire correction from impact observation."""

        target_utm = self.mgrs_converter.mgrs_to_utm(target_mgrs)
        impact_utm = self.mgrs_converter.mgrs_to_utm(impact_mgrs)

        dx = target_utm[0] - impact_utm[0]  # Correction needed
        dy = target_utm[1] - impact_utm[1]

        correction_distance = math.sqrt(dx * dx + dy * dy)
        correction_direction = (math.degrees(math.atan2(dx, dy)) + 360) % 360

        # Military correction format
        # Direction in mils (6400 mils = 360 degrees)
        direction_mils = int((correction_direction * 6400) / 360)

        return {
            "correction_distance": correction_distance,
            "correction_direction_deg": correction_direction,
            "correction_direction_mils": direction_mils,
            "correction_needed": correction_distance > 10.0,  # 10m threshold
            "correction_mgrs": self.mgrs_converter.utm_to_mgrs(
                impact_utm[0] + dx, impact_utm[1] + dy, MGRSPrecision.TEN_M
            ),
        }

    def _estimate_threat_level(self, target_type: TargetType) -> str:
        """Estimate threat level based on target type."""
        threat_map = {
            TargetType.PERSONNEL: "low",
            TargetType.VEHICLE: "medium",
            TargetType.BUNKER: "high",
            TargetType.MORTAR: "critical",
            TargetType.SNIPER: "high",
            TargetType.UNKNOWN: "medium",
        }
        return threat_map.get(target_type, "medium")

    def get_experience_stats(self) -> Dict[str, Any]:
        """Get current FO experience statistics."""
        modifiers = self._accuracy_modifiers[self.experience]
        return {
            "experience_level": self.experience.value,
            "coordinate_accuracy": f"±{modifiers['coordinate_error']}m",
            "observation_speed": f"{modifiers['observation_time']}s",
            "base_confidence": f"{modifiers['confidence_base']*100:.0f}%",
        }
