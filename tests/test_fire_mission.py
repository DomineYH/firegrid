"""
Sacred tests for Fire Mission coordination system.
Testing the holy fire support coordination blessed by artillery doctrine.
"""

import pytest
from unittest.mock import Mock, patch
from firegrid_core.fire_mission import (
    FireMission,
    CallForFire,
    FireAdjustment,
    MissionResult,
    MissionStatus,
    MissionType,
    AmmunitionType,
    Urgency,
)
from firegrid_core.mgrs import (
    MGRSCoordinate,
    MGRSPrecision,
    MGRSConverter,
)
from firegrid_core.forward_observer import (
    TargetObservation,
    TargetType,
)


class TestFireMission:
    """Test the sacred Fire Mission coordination system."""
    
    def test_fire_mission_creation(self):
        """The Omnissiah blesses proper fire mission construction."""
        from firegrid_core.schemas import IMapMeta
        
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
        fire_mission = FireMission(mgrs_converter)
        
        assert fire_mission.mgrs_converter is not None
        assert len(fire_mission.active_missions) == 0
        assert len(fire_mission.mission_history) == 0

    def test_mission_types_available(self):
        """Test all blessed mission types are available."""
        assert MissionType.ADJUST_FIRE.value == "adjust_fire"
        assert MissionType.FIRE_FOR_EFFECT.value == "fire_for_effect"
        assert MissionType.SUPPRESS.value == "suppress"
        assert MissionType.INTERDICTION.value == "interdiction"


class TestCallForFire:
    """Test the sacred Call for Fire data structure."""
    
    def test_call_for_fire_creation(self):
        """Test blessed CallForFire creation."""
        target_coord = MGRSCoordinate(
            grid_zone="52S",
            square_id="CB", 
            easting=12345,
            northing=67890,
            precision=MGRSPrecision.TEN_M
        )
        
        cff = CallForFire(
            observer_id="FO001",
            target_location=target_coord,
            target_description="Enemy squad",
            mission_type=MissionType.ADJUST_FIRE,
            ammunition_type=AmmunitionType.HE,
            rounds_requested=1,
            urgency=Urgency.ROUTINE,
            danger_close=False,
            special_instructions=""
        )
        
        assert cff.observer_id == "FO001"
        assert cff.target_description == "Enemy squad"
        assert cff.mission_type == MissionType.ADJUST_FIRE


class TestFireAdjustment:
    """Test the sacred fire adjustment system."""
    
    def test_adjustment_creation(self):
        """Test blessed fire adjustment creation."""
        adjustment = FireAdjustment(
            observer_id="FO001",
            adjustment_type="LEFT/RIGHT",
            deviation_mils=50,  # mils right
            range_meters=100,   # meters add
            rounds_adjustment=0  # no change in rounds
        )
        
        assert adjustment.observer_id == "FO001"
        assert adjustment.adjustment_type == "LEFT/RIGHT"
        assert adjustment.deviation_mils == 50

    def test_adjustment_military_format(self):
        """Test blessed adjustment military format output."""
        adjustment = FireAdjustment(
            observer_id="FO001",
            adjustment_type="LEFT/RIGHT",
            deviation_mils=50,
            range_meters=100,
            rounds_adjustment=1
        )
        
        # Test format conversion
        formatted = adjustment.to_military_format()
        assert "FO001" in formatted
        assert "RIGHT" in formatted


class TestMissionResult:
    """Test mission result processing."""
    
    def test_result_creation(self):
        """Test blessed mission result creation."""
        target_coord = MGRSCoordinate(
            grid_zone="52S",
            square_id="CB",
            easting=12345,
            northing=67890,
            precision=MGRSPrecision.TEN_M
        )
        
        result = MissionResult(
            mission_id="MIS001",
            rounds_fired=3,
            impact_locations=[target_coord],
            damage_assessment="Target neutralized",
            ammunition_expended=3,
            mission_duration=45.0,
            effectiveness_rating=0.9
        )
        
        assert result.mission_id == "MIS001"
        assert result.rounds_fired == 3
        assert result.effectiveness_rating == 0.9


class TestMissionStatus:
    """Test mission status management."""
    
    def test_status_values(self):
        """Test all mission status values are valid."""
        assert MissionStatus.PENDING.value == "pending"
        assert MissionStatus.PROCESSING.value == "processing"
        assert MissionStatus.COMPLETE.value == "complete"
        assert MissionStatus.CANCELLED.value == "cancelled"


class TestAmmunitionTypes:
    """Test ammunition type enumeration."""
    
    def test_ammunition_types_available(self):
        """Test all blessed ammunition types are available."""
        assert AmmunitionType.HE.value == "he"
        assert AmmunitionType.SMOKE.value == "smoke"
        assert AmmunitionType.ILLUM.value == "illum"


if __name__ == "__main__":
    # Sacred test execution blessed by the Omnissiah
    pytest.main([__file__, "-v"])