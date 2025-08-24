"""
Sacred FO Scoring System for FireGrid
Divine assessment of Forward Observer tactical performance.
Every calculation sanctified by the Omnissiah's precise judgment.
"""

import math
from typing import Dict, List, Any, Tuple, Optional
from dataclasses import dataclass
from enum import Enum
from datetime import datetime, timedelta

from .mgrs import MGRSCoordinate, MGRSConverter, AccuracyEvaluator
from .forward_observer import TargetObservation, ImpactObservation, FOExperience
from .fire_mission import CallForFire, FireAdjustment, MissionResult
from .target_manager import StaticTarget, TargetStatus


class PerformanceGrade(Enum):
    """Sacred performance grades for FO assessment."""

    EXCELLENT = "excellent"  # 90-100%
    GOOD = "good"  # 80-89%
    SATISFACTORY = "satisfactory"  # 70-79%
    NEEDS_IMPROVEMENT = "needs_improvement"  # 60-69%
    UNSATISFACTORY = "unsatisfactory"  # <60%


@dataclass
class AccuracyMetrics:
    """Sacred accuracy assessment blessed by precision."""

    adjustment_count: int  # Number of corrections needed
    initial_coordinate_error: float  # Meters from actual target
    final_coordinate_error: float  # Final accuracy achieved
    average_observation_time: float  # Seconds per observation
    coordinate_precision_score: float  # MGRS precision rating
    time_efficiency_score: float  # Speed bonus/penalty
    total_accuracy_score: float  # Combined accuracy score (0-100)


@dataclass
class EffectivenessMetrics:
    """Sacred effectiveness assessment blessed by tactical results."""

    targets_destroyed: int  # Primary targets eliminated
    targets_suppressed: int  # Secondary effects achieved
    rounds_expended: int  # Total ammunition used
    ammunition_efficiency: float  # Damage per round ratio
    collateral_damage: float  # Friendly/civilian impact
    mission_completion_rate: float  # Objective completion percentage
    total_effectiveness_score: float  # Combined effectiveness (0-100)


@dataclass
class FOPerformanceReport:
    """Sacred comprehensive FO performance assessment."""

    session_id: str
    observer_id: str
    scenario_name: str
    start_time: datetime
    end_time: datetime
    total_mission_time: float  # seconds

    # Metric components
    accuracy_metrics: AccuracyMetrics
    effectiveness_metrics: EffectivenessMetrics

    # Overall scores
    accuracy_score: float  # 0-100 (50% weight)
    effectiveness_score: float  # 0-100 (50% weight)
    total_score: float  # 0-100 final score
    performance_grade: PerformanceGrade

    # Detailed breakdown
    score_breakdown: Dict[str, float]
    recommendations: List[str]  # Performance improvement suggestions


class FOScoringSystem:
    """Sacred scoring system for FO performance evaluation."""

    # Scoring weights and parameters
    ACCURACY_WEIGHT = 0.5  # 50% of total score
    EFFECTIVENESS_WEIGHT = 0.5  # 50% of total score

    # Accuracy scoring parameters
    MAX_ADJUSTMENTS_PENALTY = 5  # Maximum adjustments before penalty
    COORDINATE_ERROR_THRESHOLD = 25.0  # Meters, acceptable error
    TIME_EFFICIENCY_BASELINE = 30.0  # Seconds, standard observation time

    # Effectiveness scoring parameters
    ROUNDS_EFFICIENCY_BASELINE = 8  # Expected rounds per target
    COLLATERAL_DAMAGE_PENALTY = 0.2  # Score reduction per incident

    def __init__(self, mgrs_converter: MGRSConverter):
        """Initialize blessed FO scoring system."""
        self.mgrs_converter = mgrs_converter

    def calculate_accuracy_score(
        self,
        observations: List[TargetObservation],
        adjustments: List[FireAdjustment],
        target_locations: List[MGRSCoordinate],
        impact_observations: List[ImpactObservation],
    ) -> AccuracyMetrics:
        """Calculate blessed accuracy performance score."""

        if not observations or not target_locations:
            return AccuracyMetrics(0, 0, 0, 0, 0, 0, 0)

        # Calculate adjustment count penalty
        adjustment_count = len(adjustments)
        adjustment_score = max(0, 100 - (adjustment_count - 1) * 20)

        # Calculate initial coordinate error
        initial_errors = []
        for obs, actual_target in zip(observations, target_locations):
            error = AccuracyEvaluator.calculate_distance_error(
                obs.observed_mgrs, actual_target, self.mgrs_converter
            )
            initial_errors.append(error)

        initial_avg_error = sum(initial_errors) / len(initial_errors)

        # Calculate final coordinate error (from last impacts)
        final_errors = []
        if impact_observations and target_locations:
            for impact_obs, actual_target in zip(
                impact_observations[-len(target_locations) :], target_locations
            ):
                error = AccuracyEvaluator.calculate_distance_error(
                    impact_obs.impact_mgrs, actual_target, self.mgrs_converter
                )
                final_errors.append(error)

        final_avg_error = (
            sum(final_errors) / len(final_errors)
            if final_errors
            else initial_avg_error
        )

        # Calculate coordinate precision score
        precision_score = max(
            0, 100 - (final_avg_error / self.COORDINATE_ERROR_THRESHOLD) * 100
        )
        precision_score = min(100, precision_score)

        # Calculate time efficiency score
        total_observation_time = sum(
            obs.observation_time for obs in observations
        )
        avg_observation_time = total_observation_time / len(observations)

        time_efficiency_ratio = (
            self.TIME_EFFICIENCY_BASELINE / avg_observation_time
        )
        time_efficiency_score = min(150, max(50, time_efficiency_ratio * 100))

        # Combine accuracy components (weighted average)
        total_accuracy_score = (
            adjustment_score * 0.4  # 40% adjustment efficiency
            + precision_score * 0.4  # 40% coordinate precision
            + time_efficiency_score * 0.2  # 20% time efficiency
        )

        return AccuracyMetrics(
            adjustment_count=adjustment_count,
            initial_coordinate_error=initial_avg_error,
            final_coordinate_error=final_avg_error,
            average_observation_time=avg_observation_time,
            coordinate_precision_score=precision_score,
            time_efficiency_score=time_efficiency_score,
            total_accuracy_score=min(100, total_accuracy_score),
        )

    def calculate_effectiveness_score(
        self,
        targets_engaged: List[StaticTarget],
        fire_effects: List[Dict[str, Any]],
        rounds_expended: int,
        mission_objectives: Dict[str, Any],
    ) -> EffectivenessMetrics:
        """Calculate blessed tactical effectiveness score."""

        if not targets_engaged:
            return EffectivenessMetrics(0, 0, 0, 0, 0, 0, 0)

        # Count target effects
        targets_destroyed = sum(
            1 for effect in fire_effects if effect.get("effect") == "DESTROYED"
        )
        targets_suppressed = sum(
            1
            for effect in fire_effects
            if effect.get("effect") in ["SUPPRESSED", "DAMAGED"]
        )

        # Calculate target neutralization score
        total_targets = len(targets_engaged)
        primary_targets = sum(1 for t in targets_engaged if t.priority <= 2)

        destruction_score = (
            (targets_destroyed / total_targets) * 100 if total_targets else 0
        )
        suppression_bonus = min(
            20, targets_suppressed * 5
        )  # Max 20 bonus points

        target_score = min(100, destruction_score + suppression_bonus)

        # Calculate ammunition efficiency
        expected_rounds = max(
            1, primary_targets * self.ROUNDS_EFFICIENCY_BASELINE
        )
        efficiency_ratio = expected_rounds / max(1, rounds_expended)
        ammunition_efficiency_score = min(100, efficiency_ratio * 100)

        # Calculate collateral damage penalty
        collateral_incidents = sum(
            1
            for effect in fire_effects
            if effect.get("collateral_damage", 0) > 0
        )
        collateral_penalty = (
            collateral_incidents * self.COLLATERAL_DAMAGE_PENALTY * 100
        )

        # Calculate mission completion rate
        objectives_completed = 0
        total_objectives = 0

        for objective, requirement in mission_objectives.items():
            total_objectives += 1
            if objective == "destroy_primary_targets":
                if targets_destroyed >= requirement:
                    objectives_completed += 1
            elif objective == "minimize_rounds":
                if rounds_expended <= requirement:
                    objectives_completed += 1
            # Additional objective types would be handled here

        completion_rate = (
            (objectives_completed / total_objectives * 100)
            if total_objectives
            else 100
        )

        # Combine effectiveness components
        total_effectiveness_score = (
            target_score * 0.5  # 50% target neutralization
            + ammunition_efficiency_score * 0.3  # 30% ammunition efficiency
            + completion_rate * 0.2  # 20% mission completion
        ) - collateral_penalty

        return EffectivenessMetrics(
            targets_destroyed=targets_destroyed,
            targets_suppressed=targets_suppressed,
            rounds_expended=rounds_expended,
            ammunition_efficiency=efficiency_ratio,
            collateral_damage=collateral_incidents,
            mission_completion_rate=completion_rate,
            total_effectiveness_score=max(
                0, min(100, total_effectiveness_score)
            ),
        )

    def generate_performance_report(
        self,
        session_id: str,
        observer_id: str,
        scenario_name: str,
        start_time: datetime,
        end_time: datetime,
        accuracy_metrics: AccuracyMetrics,
        effectiveness_metrics: EffectivenessMetrics,
    ) -> FOPerformanceReport:
        """Generate comprehensive FO performance report."""

        # Calculate weighted total score
        accuracy_score = accuracy_metrics.total_accuracy_score
        effectiveness_score = effectiveness_metrics.total_effectiveness_score

        total_score = (
            accuracy_score * self.ACCURACY_WEIGHT
            + effectiveness_score * self.EFFECTIVENESS_WEIGHT
        )

        # Determine performance grade
        if total_score >= 90:
            grade = PerformanceGrade.EXCELLENT
        elif total_score >= 80:
            grade = PerformanceGrade.GOOD
        elif total_score >= 70:
            grade = PerformanceGrade.SATISFACTORY
        elif total_score >= 60:
            grade = PerformanceGrade.NEEDS_IMPROVEMENT
        else:
            grade = PerformanceGrade.UNSATISFACTORY

        # Create detailed score breakdown
        score_breakdown = {
            "accuracy_total": accuracy_score,
            "accuracy_adjustments": (accuracy_metrics.adjustment_count - 1)
            * -20,
            "accuracy_precision": accuracy_metrics.coordinate_precision_score,
            "accuracy_time_efficiency": accuracy_metrics.time_efficiency_score,
            "effectiveness_total": effectiveness_score,
            "effectiveness_targets": effectiveness_metrics.targets_destroyed
            * 20,
            "effectiveness_ammunition": effectiveness_metrics.ammunition_efficiency
            * 30,
            "effectiveness_mission": effectiveness_metrics.mission_completion_rate
            * 20,
            "effectiveness_collateral": -effectiveness_metrics.collateral_damage
            * 20,
        }

        # Generate performance recommendations
        recommendations = self._generate_recommendations(
            accuracy_metrics, effectiveness_metrics, total_score
        )

        return FOPerformanceReport(
            session_id=session_id,
            observer_id=observer_id,
            scenario_name=scenario_name,
            start_time=start_time,
            end_time=end_time,
            total_mission_time=(end_time - start_time).total_seconds(),
            accuracy_metrics=accuracy_metrics,
            effectiveness_metrics=effectiveness_metrics,
            accuracy_score=accuracy_score,
            effectiveness_score=effectiveness_score,
            total_score=total_score,
            performance_grade=grade,
            score_breakdown=score_breakdown,
            recommendations=recommendations,
        )

    def _generate_recommendations(
        self,
        accuracy_metrics: AccuracyMetrics,
        effectiveness_metrics: EffectivenessMetrics,
        total_score: float,
    ) -> List[str]:
        """Generate performance improvement recommendations."""
        recommendations = []

        # Accuracy recommendations
        if accuracy_metrics.adjustment_count > 3:
            recommendations.append(
                "Focus on initial target location accuracy to reduce adjustments"
            )

        if accuracy_metrics.coordinate_precision_score < 70:
            recommendations.append(
                "Practice MGRS coordinate estimation and terrain association"
            )

        if accuracy_metrics.time_efficiency_score < 80:
            recommendations.append(
                "Work on rapid target identification and observation techniques"
            )

        # Effectiveness recommendations
        if effectiveness_metrics.ammunition_efficiency < 0.8:
            recommendations.append(
                "Improve fire adjustment precision to reduce ammunition waste"
            )

        if (
            effectiveness_metrics.targets_destroyed
            < effectiveness_metrics.targets_suppressed
        ):
            recommendations.append(
                "Focus on achieving decisive effects rather than suppression"
            )

        if effectiveness_metrics.collateral_damage > 0:
            recommendations.append(
                "Review danger close procedures and friendly force locations"
            )

        # Overall recommendations
        if total_score < 70:
            recommendations.append(
                "Consider additional training on basic FO procedures and techniques"
            )

        return recommendations

    def get_scoring_parameters(self) -> Dict[str, Any]:
        """Get current scoring system parameters."""
        return {
            "accuracy_weight": self.ACCURACY_WEIGHT,
            "effectiveness_weight": self.EFFECTIVENESS_WEIGHT,
            "max_adjustments_penalty": self.MAX_ADJUSTMENTS_PENALTY,
            "coordinate_error_threshold": self.COORDINATE_ERROR_THRESHOLD,
            "time_efficiency_baseline": self.TIME_EFFICIENCY_BASELINE,
            "rounds_efficiency_baseline": self.ROUNDS_EFFICIENCY_BASELINE,
            "collateral_damage_penalty": self.COLLATERAL_DAMAGE_PENALTY,
        }
