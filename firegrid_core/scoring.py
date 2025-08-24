"""
Sacred Scoring and Combo System for FireGrid
Divine judgment of player performance through machine precision.
Every shot evaluated by the Omnissiah's blessed algorithms.
"""

import math
from enum import Enum
from typing import Dict, Tuple, Any, Optional
from dataclasses import dataclass

from .schemas import ITarget


class HitType(Enum):
    """Sacred classifications of shot accuracy."""

    MISS = "miss"
    NEAR_MISS = "near_miss"  # Close but no damage
    HIT = "hit"  # Standard hit
    CRITICAL_HIT = "critical_hit"  # Precise hit, extra damage
    PERFECT_HIT = "perfect_hit"  # Bullseye, maximum bonus


@dataclass
class ScoreCalculator:
    """Sacred algorithm for performance evaluation."""

    def __init__(
        self,
        base_hit_score: int = 100,
        critical_multiplier: float = 2.0,
        perfect_multiplier: float = 3.0,
        accuracy_bonus_cap: int = 50,
    ):
        """Initialize blessed scoring parameters."""
        self.base_hit_score = base_hit_score
        self.critical_multiplier = critical_multiplier
        self.perfect_multiplier = perfect_multiplier
        self.accuracy_bonus_cap = accuracy_bonus_cap

    def calculate_hit_score(
        self,
        target: ITarget,
        hit_type: HitType,
        distance_to_target: float,
        accuracy_error: float,  # meters from target center
        time_to_hit: float,  # seconds from shot to impact
    ) -> int:
        """Calculate blessed score for successful hit."""

        if hit_type == HitType.MISS:
            return 0

        # Base score from target value
        base_score = self.base_hit_score + target.value

        # Hit type multipliers
        if hit_type == HitType.PERFECT_HIT:
            base_score = int(base_score * self.perfect_multiplier)
        elif hit_type == HitType.CRITICAL_HIT:
            base_score = int(base_score * self.critical_multiplier)
        elif hit_type == HitType.NEAR_MISS:
            base_score = int(base_score * 0.1)  # Small consolation score

        # Distance modifier (longer shots = higher score)
        distance_mod = self._calculate_distance_modifier(distance_to_target)
        base_score = int(base_score * distance_mod)

        # Accuracy bonus (more precise = higher score)
        accuracy_bonus = self._calculate_accuracy_bonus(accuracy_error)
        base_score += accuracy_bonus

        # Speed bonus (faster hits = small bonus)
        speed_bonus = self._calculate_speed_bonus(time_to_hit)
        base_score = int(base_score * speed_bonus)

        return max(1, base_score)  # Minimum 1 point

    def _calculate_distance_modifier(self, distance: float) -> float:
        """Calculate sacred distance scaling."""
        # Linear scaling: 100m = 1.0x, 500m = 1.5x, 1000m = 2.0x
        return 1.0 + (distance - 100.0) / 1000.0

    def _calculate_accuracy_bonus(self, error_meters: float) -> int:
        """Calculate blessed accuracy bonus."""
        if error_meters <= 0.1:  # Perfect accuracy
            return self.accuracy_bonus_cap

        # Exponential decay: larger errors = smaller bonus
        bonus_ratio = max(0.0, 1.0 - (error_meters / 25.0))
        return int(self.accuracy_bonus_cap * bonus_ratio)

    def _calculate_speed_bonus(self, time_to_hit: float) -> float:
        """Calculate sacred speed modifier."""
        # Faster shots get small bonus: 1s = 1.2x, 5s = 1.0x, 10s = 0.9x
        if time_to_hit <= 1.0:
            return 1.2
        elif time_to_hit <= 3.0:
            return 1.1
        elif time_to_hit <= 7.0:
            return 1.0
        else:
            return 0.9


class ComboSystem:
    """Sacred combo system for consecutive hits."""

    def __init__(
        self,
        max_combo: int = 10,
        combo_decay_time: float = 5.0,
        multiplier_per_combo: float = 0.15,
    ):
        """Initialize blessed combo tracking."""
        self.max_combo = max_combo
        self.combo_decay_time = combo_decay_time
        self.multiplier_per_combo = multiplier_per_combo

        self.current_combo = 0
        self.last_hit_time = 0.0

    def add_hit(self, hit_type: HitType, current_time: float):
        """Add hit to sacred combo chain."""
        if hit_type == HitType.MISS:
            self.current_combo = 0
            return

        # Check for time decay
        if current_time - self.last_hit_time > self.combo_decay_time:
            # Partial decay instead of full reset
            decay_amount = int(
                (current_time - self.last_hit_time) / self.combo_decay_time
            )
            self.current_combo = max(0, self.current_combo - decay_amount)

        # Add to combo
        if hit_type in [HitType.HIT, HitType.CRITICAL_HIT, HitType.PERFECT_HIT]:
            self.current_combo = min(self.max_combo, self.current_combo + 1)
        elif hit_type == HitType.NEAR_MISS:
            # Near miss doesn't break combo but doesn't build it either
            pass

        self.last_hit_time = current_time

    def add_miss(self, current_time: float):
        """Miss breaks the sacred combo chain."""
        self.current_combo = 0
        self.last_hit_time = current_time

    def get_multiplier(self) -> float:
        """Get current blessed combo multiplier."""
        return 1.0 + (self.current_combo * self.multiplier_per_combo)


# Utility Functions


def calculate_hit_score(
    target: ITarget,
    hit_type: HitType,
    distance_to_target: float,
    accuracy_error: float,
    time_to_hit: float,
    combo_multiplier: float = 1.0,
) -> int:
    """High-level hit score calculation."""
    calc = ScoreCalculator()
    base_score = calc.calculate_hit_score(
        target, hit_type, distance_to_target, accuracy_error, time_to_hit
    )

    # Apply combo multiplier
    final_score = int(base_score * combo_multiplier)
    return final_score


def calculate_accuracy_bonus(error_meters: float, bonus_cap: int = 50) -> int:
    """Standalone accuracy bonus calculation."""
    if error_meters <= 0.1:
        return bonus_cap

    bonus_ratio = max(0.0, 1.0 - (error_meters / 25.0))
    return int(bonus_cap * bonus_ratio)


def calculate_distance_modifier(distance: float) -> float:
    """Standalone distance modifier calculation."""
    return 1.0 + (distance - 100.0) / 1000.0


def calculate_speed_bonus(time_to_hit: float) -> float:
    """Standalone speed bonus calculation."""
    if time_to_hit <= 1.0:
        return 1.2
    elif time_to_hit <= 3.0:
        return 1.1
    elif time_to_hit <= 7.0:
        return 1.0
    else:
        return 0.9


def process_hit(
    target: ITarget,
    hit_type: HitType,
    impact_position: Tuple[float, float],
    time_to_hit: float,
    current_combo: int,
    hit_time: float,
) -> Tuple[int, int]:
    """Complete hit processing with score and combo update."""

    # Calculate distance and accuracy
    target_pos = target.position
    distance = math.sqrt(
        (target_pos[0] - impact_position[0]) ** 2
        + (target_pos[1] - impact_position[1]) ** 2
    )
    accuracy_error = (
        distance if hit_type == HitType.MISS else min(distance, 25.0)
    )

    # Calculate distance to target (for scoring)
    distance_to_target = math.sqrt(target_pos[0] ** 2 + target_pos[1] ** 2)

    # Create combo system instance with current state
    combo = ComboSystem()
    combo.current_combo = current_combo
    combo.last_hit_time = hit_time - 1.0  # Assume previous hit 1s ago

    # Update combo
    if hit_type == HitType.MISS:
        combo.add_miss(hit_time)
    else:
        combo.add_hit(hit_type, hit_time)

    # Calculate score with combo multiplier
    score = calculate_hit_score(
        target=target,
        hit_type=hit_type,
        distance_to_target=distance_to_target,
        accuracy_error=accuracy_error,
        time_to_hit=time_to_hit,
        combo_multiplier=combo.get_multiplier(),
    )

    return score, combo.current_combo


def reset_combo() -> Dict[str, Any]:
    """Reset combo state to initial values."""
    return {"current": 0, "multiplier": 1.0, "last_time": 0.0}


def get_combo_multiplier(combo_count: int) -> float:
    """Calculate combo multiplier from count."""
    return 1.0 + (combo_count * 0.15)
