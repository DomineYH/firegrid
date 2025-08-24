"""
Sacred tests for Target Management system.
Testing the holy target and scenario management blessed by tactical doctrine.
"""

import pytest
from typing import List, Dict, Tuple, Optional
from unittest.mock import Mock, patch
from firegrid_core.target_manager import (
    TargetManager,
    StaticTarget,
    TrainingScenario,
    ScenarioType,
    DifficultyLevel,
    TargetStatus,
)
from firegrid_core.mgrs import MGRSConverter, create_mgrs_converter, MGRSCoordinate, MGRSPrecision
from firegrid_core.schemas import IMapMeta, TargetType
from datetime import datetime


class TestStaticTarget:
    """Test the sacred static target system."""
    
    def test_static_target_creation(self):
        """The Omnissiah blesses proper target construction."""
        position_mgrs = MGRSCoordinate(
            grid_zone="52S",
            square_id="CB",
            easting=12345,
            northing=67890,
            precision=MGRSPrecision.TEN_M
        )
        
        target = StaticTarget(
            target_id="T001",
            position_mgrs=position_mgrs,
            target_type=TargetType.INFANTRY,
            status=TargetStatus.ACTIVE,
            priority=2,
            size_category="medium",
            concealment_level=0.3,
            hardness_rating=2,
            threat_radius=50.0,
            description="Enemy infantry squad in building",
            created_time=datetime.now(),
            last_updated=datetime.now()
        )
        
        assert target.target_id == "T001"
        assert target.position_mgrs.grid_zone == "52S"
        assert target.target_type == TargetType.INFANTRY
        assert target.status == TargetStatus.ACTIVE
        assert target.priority == 2
    
    def test_target_detection_difficulty(self):
        """Test target detection difficulty calculation."""
        position_mgrs = MGRSCoordinate(
            grid_zone="52S",
            square_id="CB",
            easting=12345,
            northing=67890,
            precision=MGRSPrecision.TEN_M
        )
        
        # Small concealed target (harder to detect)
        hard_target = StaticTarget(
            target_id="T_HARD",
            position_mgrs=position_mgrs,
            target_type=TargetType.INFANTRY,
            status=TargetStatus.ACTIVE,
            priority=1,
            size_category="small",
            concealment_level=0.8,
            hardness_rating=1,
            threat_radius=0.0,
            description="Concealed sniper",
            created_time=datetime.now(),
            last_updated=datetime.now()
        )
        
        difficulty = hard_target.get_detection_difficulty()
        assert 0.0 <= difficulty <= 1.0
        assert difficulty > 0.5  # Should be difficult to detect
        
        # Large open target (easier to detect)
        easy_target = StaticTarget(
            target_id="T_EASY",
            position_mgrs=position_mgrs,
            target_type=TargetType.ARMOR,
            status=TargetStatus.ACTIVE,
            priority=1,
            size_category="large",
            concealment_level=0.0,
            hardness_rating=3,
            threat_radius=100.0,
            description="Tank in open field",
            created_time=datetime.now(),
            last_updated=datetime.now()
        )
        
        easy_difficulty = easy_target.get_detection_difficulty()
        assert easy_difficulty < difficulty  # Should be easier to detect
    
    def test_damage_threshold_calculation(self):
        """Test damage threshold calculation blessed by ballistics."""
        position_mgrs = MGRSCoordinate(
            grid_zone="52S",
            square_id="CB",
            easting=12345,
            northing=67890,
            precision=MGRSPrecision.TEN_M
        )
        
        target = StaticTarget(
            target_id="T_DMG",
            position_mgrs=position_mgrs,
            target_type=TargetType.STRUCTURE,
            status=TargetStatus.ACTIVE,
            priority=1,
            size_category="large",
            concealment_level=0.2,
            hardness_rating=4,
            threat_radius=0.0,
            description="Reinforced bunker",
            created_time=datetime.now(),
            last_updated=datetime.now()
        )
        
        thresholds = target.calculate_damage_threshold()
        
        assert "suppress" in thresholds
        assert "damage" in thresholds
        assert "destroy" in thresholds
        
        # Destroy threshold should be highest
        assert thresholds["destroy"] > thresholds["damage"]
        assert thresholds["damage"] > thresholds["suppress"]
        assert thresholds["suppress"] > 0


class TestTargetManager:
    """Test the sacred target management system."""
    
    def test_manager_initialization(self):
        """The Omnissiah blesses proper manager construction."""
        map_meta = IMapMeta(
            version="1.0",
            name="Test Map",
            image="test_map.png",
            pixelSize=(1024, 768),
            scale=10.0,
            origin=(37.5, 127.0),
            collision={"gridSize": 32, "blockedCells": []}
        )
        mgrs_converter = MGRSConverter(map_meta)
        manager = TargetManager(mgrs_converter, rng_seed=12345)
        
        assert manager.mgrs_converter is not None
        assert manager.rng is not None
    
    def test_scenario_creation(self):
        """Test scenario creation blessed by tactical doctrine."""
        map_meta = IMapMeta(
            version="1.0",
            name="Test Map",
            image="test_map.png",
            pixelSize=(1024, 768),
            scale=10.0,
            origin=(37.5, 127.0),
            collision={"gridSize": 32, "blockedCells": []}
        )
        mgrs_converter = MGRSConverter(map_meta)
        manager = TargetManager(mgrs_converter, rng_seed=12345)
        
        # Create basic scenario
        scenario = manager.create_scenario(
            ScenarioType.BASIC_FIRE,
            DifficultyLevel.RECRUIT,
            (100, 100, 900, 700)  # Bounds
        )
        
        assert isinstance(scenario, TrainingScenario)
        assert scenario.scenario_type == ScenarioType.BASIC_FIRE
        assert scenario.difficulty == DifficultyLevel.RECRUIT
        assert len(scenario.targets) > 0


class TestEnumerations:
    """Test enumeration values blessed by classification."""
    
    def test_target_status_values(self):
        """Test target status enumeration."""
        assert TargetStatus.ACTIVE.value == "active"
        assert TargetStatus.SUPPRESSED.value == "suppressed"
        assert TargetStatus.DESTROYED.value == "destroyed"
        assert TargetStatus.OBSCURED.value == "obscured"
        assert TargetStatus.REPOSITIONED.value == "repositioned"
    
    def test_scenario_type_values(self):
        """Test scenario type enumeration."""
        assert ScenarioType.BASIC_FIRE.value == "basic_fire"
        assert ScenarioType.MIXED_TARGETS.value == "mixed_targets"
        assert ScenarioType.DANGER_CLOSE.value == "danger_close"
        assert ScenarioType.URBAN_OPS.value == "urban_ops"
    
    def test_difficulty_level_values(self):
        """Test difficulty level enumeration."""
        assert DifficultyLevel.RECRUIT.value == "recruit"
        assert DifficultyLevel.QUALIFIED.value == "qualified"
        assert DifficultyLevel.VETERAN.value == "veteran"
        assert DifficultyLevel.EXPERT.value == "expert"


# Sacred module blessing
if __name__ == "__main__":
    pytest.main([__file__, "-v"])