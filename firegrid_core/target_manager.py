"""
Sacred Target Management System for FireGrid FO Simulation
Divine orchestration of tactical targets for blessed training.
Every target sanctified by the Omnissiah's tactical doctrine.
"""

import math
from typing import List, Dict, Any, Tuple, Optional
from dataclasses import dataclass
from enum import Enum
from datetime import datetime
import json

from .mgrs import MGRSConverter, MGRSCoordinate, MGRSPrecision
from .forward_observer import TargetType
from .rng import SacredRNG


class TargetStatus(Enum):
    """Sacred target status classifications."""

    ACTIVE = "active"  # Target operational
    SUPPRESSED = "suppressed"  # Target temporarily neutralized
    DESTROYED = "destroyed"  # Target permanently neutralized
    OBSCURED = "obscured"  # Target visibility reduced
    REPOSITIONED = "repositioned"  # Target moved position


class ScenarioType(Enum):
    """Sacred training scenario types."""

    BASIC_FIRE = "basic_fire"  # Simple target engagement
    MIXED_TARGETS = "mixed_targets"  # Multiple target types
    DANGER_CLOSE = "danger_close"  # Close support mission
    URBAN_OPS = "urban_ops"  # Urban environment
    MOVING_TARGETS = "moving_targets"  # Dynamic targets
    NIGHT_OPS = "night_ops"  # Low visibility operations


class DifficultyLevel(Enum):
    """Sacred training difficulty progression."""

    RECRUIT = "recruit"  # Large, obvious targets
    QUALIFIED = "qualified"  # Standard engagement
    VETERAN = "veteran"  # Complex scenarios
    EXPERT = "expert"  # Maximum challenge


@dataclass
class StaticTarget:
    """Sacred static target for FO training."""

    target_id: str
    position_mgrs: MGRSCoordinate
    target_type: TargetType
    status: TargetStatus
    priority: int  # 1=highest, 5=lowest
    size_category: str  # "small", "medium", "large"
    concealment_level: float  # 0.0=open, 1.0=fully concealed
    hardness_rating: int  # 1=soft, 5=hardened
    threat_radius: float  # meters, danger to friendlies
    description: str  # Tactical description
    created_time: datetime
    last_updated: datetime

    def get_detection_difficulty(self) -> float:
        """Calculate detection difficulty (0.0=easy, 1.0=impossible)."""
        size_factors = {"small": 0.4, "medium": 0.2, "large": 0.0}
        size_factor = size_factors.get(self.size_category, 0.2)

        return min(1.0, size_factor + self.concealment_level * 0.6)

    def calculate_damage_threshold(self) -> Dict[str, float]:
        """Calculate damage thresholds for different effects."""
        base_hp = {"small": 1, "medium": 3, "large": 5}[self.size_category]
        hardness_multiplier = self.hardness_rating

        return {
            "suppress": base_hp * hardness_multiplier * 0.3,
            "damage": base_hp * hardness_multiplier * 0.7,
            "destroy": base_hp * hardness_multiplier * 1.0,
        }


@dataclass
class TrainingScenario:
    """Sacred training scenario configuration."""

    scenario_id: str
    name: str
    scenario_type: ScenarioType
    difficulty: DifficultyLevel
    targets: List[StaticTarget]
    friendly_positions: List[MGRSCoordinate]  # Blue force positions
    no_fire_areas: List[Tuple[MGRSCoordinate, float]]  # Position, radius
    time_limit: Optional[float]  # seconds, None=unlimited
    victory_conditions: Dict[str, Any]  # Win conditions
    briefing_text: str  # Mission briefing

    def validate_scenario(self) -> List[str]:
        """Validate scenario configuration and return warnings."""
        warnings = []

        if not self.targets:
            warnings.append("No targets defined")

        # Check for targets too close to friendlies
        for target in self.targets:
            target_utm = None  # Would need converter instance
            for friendly_pos in self.friendly_positions:
                # Distance check would go here
                pass

        return warnings


class TargetManager:
    """Sacred target manager for FO simulation blessed by tactical precision."""

    def __init__(self, mgrs_converter: MGRSConverter, rng_seed: int):
        """Initialize blessed target management system."""
        self.mgrs_converter = mgrs_converter
        self.rng = SacredRNG(rng_seed)
        self.scenarios: Dict[str, TrainingScenario] = {}
        self.active_scenario: Optional[TrainingScenario] = None
        self.target_states: Dict[str, StaticTarget] = {}

        # Load default scenarios
        self._initialize_default_scenarios()

    def create_scenario(
        self,
        scenario_type: ScenarioType,
        difficulty: DifficultyLevel,
        map_bounds: Tuple[int, int, int, int],  # min_x, min_y, max_x, max_y
    ) -> TrainingScenario:
        """Create blessed training scenario with procedural targets."""

        scenario_id = f"{scenario_type.value}_{difficulty.value}_{self.rng.randint(1000, 9999)}"

        # Generate targets based on scenario type and difficulty
        targets = self._generate_scenario_targets(
            scenario_type, difficulty, map_bounds
        )

        # Generate friendly positions (for danger close calculations)
        friendlies = self._generate_friendly_positions(
            scenario_type, map_bounds
        )

        # Define no-fire areas
        no_fire_areas = []
        for friendly_pos in friendlies:
            no_fire_areas.append((friendly_pos, 600.0))  # 600m safety radius

        # Set victory conditions
        victory_conditions = self._define_victory_conditions(
            scenario_type, targets
        )

        # Generate briefing
        briefing = self._generate_briefing(scenario_type, difficulty, targets)

        scenario = TrainingScenario(
            scenario_id=scenario_id,
            name=f"{scenario_type.value.replace('_', ' ').title()} - {difficulty.value.title()}",
            scenario_type=scenario_type,
            difficulty=difficulty,
            targets=targets,
            friendly_positions=friendlies,
            no_fire_areas=no_fire_areas,
            time_limit=self._calculate_time_limit(difficulty, len(targets)),
            victory_conditions=victory_conditions,
            briefing_text=briefing,
        )

        self.scenarios[scenario_id] = scenario
        return scenario

    def load_scenario(self, scenario_id: str) -> bool:
        """Load scenario as active training environment."""
        if scenario_id not in self.scenarios:
            return False

        self.active_scenario = self.scenarios[scenario_id]

        # Initialize target states from scenario
        self.target_states.clear()
        for target in self.active_scenario.targets:
            self.target_states[target.target_id] = target

        return True

    def get_visible_targets(
        self,
        observer_position: MGRSCoordinate,
        observation_quality: float = 1.0,
    ) -> List[StaticTarget]:
        """Get targets visible from observer position."""
        if not self.active_scenario:
            return []

        visible_targets = []
        observer_utm = self.mgrs_converter.mgrs_to_utm(observer_position)

        for target in self.target_states.values():
            if target.status == TargetStatus.DESTROYED:
                continue

            target_utm = self.mgrs_converter.mgrs_to_utm(target.position_mgrs)

            # Calculate range to target
            dx = target_utm[0] - observer_utm[0]
            dy = target_utm[1] - observer_utm[1]
            range_to_target = math.sqrt(dx * dx + dy * dy)

            # Calculate detection probability
            detection_difficulty = target.get_detection_difficulty()
            detection_chance = observation_quality * (
                1.0 - detection_difficulty
            )

            # Range affects detection (harder at longer ranges)
            range_factor = max(0.1, 1.0 - (range_to_target / 5000.0))
            detection_chance *= range_factor

            # Random detection roll
            if self.rng.uniform(0, 1) < detection_chance:
                visible_targets.append(target)

        return visible_targets

    def apply_fire_effects(
        self,
        target_id: str,
        impact_locations: List[MGRSCoordinate],
        ammunition_type: str = "HE",
    ) -> Dict[str, Any]:
        """Apply fire effects to target and return damage assessment."""
        if target_id not in self.target_states:
            return {"error": "Target not found"}

        target = self.target_states[target_id]
        target_utm = self.mgrs_converter.mgrs_to_utm(target.position_mgrs)

        # Calculate total damage from all impacts
        total_damage = 0.0
        closest_impact = float("inf")

        for impact_mgrs in impact_locations:
            impact_utm = self.mgrs_converter.mgrs_to_utm(impact_mgrs)

            dx = target_utm[0] - impact_utm[0]
            dy = target_utm[1] - impact_utm[1]
            distance = math.sqrt(dx * dx + dy * dy)

            closest_impact = min(closest_impact, distance)

            # Damage falls off with distance
            if distance <= 5.0:
                damage = 3.0  # Direct hit
            elif distance <= 15.0:
                damage = 2.0  # Near miss
            elif distance <= 50.0:
                damage = 1.0  # Suppression
            else:
                damage = 0.0  # No effect

            total_damage += damage

        # Apply damage to target
        damage_thresholds = target.calculate_damage_threshold()

        if total_damage >= damage_thresholds["destroy"]:
            target.status = TargetStatus.DESTROYED
            effect = "DESTROYED"
        elif total_damage >= damage_thresholds["damage"]:
            target.status = TargetStatus.SUPPRESSED
            effect = "DAMAGED"
        elif total_damage >= damage_thresholds["suppress"]:
            target.status = TargetStatus.SUPPRESSED
            effect = "SUPPRESSED"
        else:
            effect = "NO EFFECT"

        target.last_updated = datetime.now()

        return {
            "target_id": target_id,
            "effect": effect,
            "damage_dealt": total_damage,
            "closest_impact": closest_impact,
            "target_status": target.status.value,
        }

    def _generate_scenario_targets(
        self,
        scenario_type: ScenarioType,
        difficulty: DifficultyLevel,
        map_bounds: Tuple[int, int, int, int],
    ) -> List[StaticTarget]:
        """Generate targets for scenario type and difficulty."""
        targets = []
        target_configs = self._get_target_configurations(
            scenario_type, difficulty
        )

        for i, config in enumerate(target_configs):
            # Generate random position within map bounds
            pixel_x = self.rng.randint(map_bounds[0], map_bounds[2])
            pixel_y = self.rng.randint(map_bounds[1], map_bounds[3])

            position_mgrs = self.mgrs_converter.pixel_to_mgrs(
                pixel_x, pixel_y, MGRSPrecision.TEN_M
            )

            target = StaticTarget(
                target_id=f"T{i+1:03d}",
                position_mgrs=position_mgrs,
                target_type=config["type"],
                status=TargetStatus.ACTIVE,
                priority=config["priority"],
                size_category=config["size"],
                concealment_level=config["concealment"],
                hardness_rating=config["hardness"],
                threat_radius=config.get("threat_radius", 100.0),
                description=config["description"],
                created_time=datetime.now(),
                last_updated=datetime.now(),
            )

            targets.append(target)

        return targets

    def _get_target_configurations(
        self, scenario_type: ScenarioType, difficulty: DifficultyLevel
    ) -> List[Dict]:
        """Get target configurations for scenario."""
        if scenario_type == ScenarioType.BASIC_FIRE:
            return [
                {
                    "type": TargetType.BUNKER,
                    "size": "large",
                    "priority": 1,
                    "concealment": 0.2,
                    "hardness": 3,
                    "description": "Enemy bunker complex",
                }
            ]

        # Additional scenario configurations would go here...
        return []

    def _generate_friendly_positions(
        self, scenario_type: ScenarioType, map_bounds: Tuple[int, int, int, int]
    ) -> List[MGRSCoordinate]:
        """Generate friendly force positions."""
        # Simple implementation - would be more sophisticated in production
        return []

    def _define_victory_conditions(
        self, scenario_type: ScenarioType, targets: List[StaticTarget]
    ) -> Dict[str, Any]:
        """Define victory conditions for scenario."""
        return {
            "destroy_all_primary": True,
            "time_limit": True,
            "accuracy_threshold": 0.8,
        }

    def _generate_briefing(
        self,
        scenario_type: ScenarioType,
        difficulty: DifficultyLevel,
        targets: List[StaticTarget],
    ) -> str:
        """Generate tactical briefing for scenario."""
        return f"Neutralize {len(targets)} enemy positions using precise fire control."

    def _calculate_time_limit(
        self, difficulty: DifficultyLevel, target_count: int
    ) -> Optional[float]:
        """Calculate time limit based on difficulty and targets."""
        base_time = target_count * 300.0  # 5 minutes per target

        multipliers = {
            DifficultyLevel.RECRUIT: 1.5,
            DifficultyLevel.QUALIFIED: 1.0,
            DifficultyLevel.VETERAN: 0.8,
            DifficultyLevel.EXPERT: 0.6,
        }

        return base_time * multipliers[difficulty]

    def generate_random_target(
        self, 
        map_bounds: Tuple[int, int, int, int],
        target_id: str
    ) -> StaticTarget:
        """Generate single random target blessed by RNG spirits."""
        
        # Sacred random position within bounds
        pixel_x = self.rng.randint(map_bounds[0], map_bounds[2])
        pixel_y = self.rng.randint(map_bounds[1], map_bounds[3])
        
        position_mgrs = self.mgrs_converter.pixel_to_mgrs(
            pixel_x, pixel_y, MGRSPrecision.TEN_M
        )
        
        # Sacred random target configuration
        target_types = list(TargetType)
        target_type = self.rng.choice(target_types)
        
        # Sacred size selection with weighted probability
        rand_val = self.rng.random()
        if rand_val < 0.4:
            size_category = "small"
        elif rand_val < 0.8:
            size_category = "medium"
        else:
            size_category = "large"
        
        target = StaticTarget(
            target_id=target_id,
            position_mgrs=position_mgrs,
            target_type=target_type,
            status=TargetStatus.ACTIVE,
            priority=self.rng.randint(1, 3),
            size_category=size_category,
            concealment_level=self.rng.uniform(0.1, 0.8),
            hardness_rating=self.rng.randint(1, 4),
            threat_radius=self.rng.uniform(50.0, 200.0),
            description=f"Random {target_type.value} target",
            created_time=datetime.now(),
            last_updated=datetime.now(),
        )
        
        return target
    
    def add_target_to_session(self, target: StaticTarget):
        """Add target to active session."""
        if self.active_scenario:
            self.active_scenario.targets.append(target)
            self.target_states[target.target_id] = target
    
    def get_next_target_spawn_delay(self) -> float:
        """Calculate next target spawn delay in seconds."""
        # Random delay between 30-120 seconds
        return self.rng.uniform(30.0, 120.0)

    def _initialize_default_scenarios(self):
        """Initialize default training scenarios."""
        # Default scenarios would be loaded here
        pass

    def get_scenario_status(self) -> Optional[Dict[str, Any]]:
        """Get current scenario status."""
        if not self.active_scenario:
            return None

        active_targets = sum(
            1
            for t in self.target_states.values()
            if t.status == TargetStatus.ACTIVE
        )
        destroyed_targets = sum(
            1
            for t in self.target_states.values()
            if t.status == TargetStatus.DESTROYED
        )

        return {
            "scenario_id": self.active_scenario.scenario_id,
            "scenario_name": self.active_scenario.name,
            "total_targets": len(self.target_states),
            "active_targets": active_targets,
            "destroyed_targets": destroyed_targets,
            "completion_rate": (
                destroyed_targets / len(self.target_states)
                if self.target_states
                else 0
            ),
        }
