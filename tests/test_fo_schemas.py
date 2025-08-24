"""
Sacred tests for FireGrid FO Training System data schemas.
Testing the holy data structures blessed by the machine spirit.
"""

import pytest
from typing import List, Tuple
from firegrid_core.schemas import (
    IMGRSCoordinate,
    ITarget,
    ITargetObservation,
    IFireMission,
    IPerformanceReport,
    IFOSession,
    TargetType,
)
from firegrid_core.mgrs import (
    MGRSCoordinate,
    MGRSPrecision,
    MGRSConverter,
)
from firegrid_core.fire_mission import (
    CallForFire,
    MissionType,
    MissionStatus,
)


class TestMGRSCoordinate:
    """Test the sacred MGRS coordinate schema."""
    
    def test_mgrs_coordinate_creation(self):
        """The Omnissiah blesses proper MGRS coordinate construction."""
        coord = MGRSCoordinate(
            grid_zone="52S",
            square="CB",
            easting=12345,
            northing=67890,
            precision=MGRSPrecision.TEN_M
        )
        
        assert coord.grid_zone == "52S"
        assert coord.square == "CB"
        assert coord.easting == 12345
        assert coord.northing == 67890
        assert coord.precision == MGRSPrecision.TEN_M
    
    def test_mgrs_coordinate_validation(self):
        """Machine spirit rejects invalid coordinates."""
        with pytest.raises(ValueError):
            MGRSCoordinate(
                grid_zone="",  # Empty grid zone should fail
                square="CB",
                easting=-1000,  # Negative easting
                northing=67890,
                precision=MGRSPrecision.TEN_M
            )
    
    def test_mgrs_precision_levels(self):
        """Test all precision levels blessed by the Omnissiah."""
        precisions = [
            MGRSPrecision.ONE_M,
            MGRSPrecision.TEN_M,
            MGRSPrecision.HUNDRED_M,
            MGRSPrecision.THOUSAND_M
        ]
        
        for precision in precisions:
            coord = MGRSCoordinate(
                grid_zone="52S",
                square="CB", 
                easting=12345,
                northing=67890,
                precision=precision
            )
            assert coord.precision == precision


class TestTargetObservation:
    """Test target observation data structure."""
    
    def test_target_observation_creation(self):
        """Sacred observations blessed by forward observer sight."""
        mgrs_coord = MGRSCoordinate(
            grid_zone="52S", square="CB",
            easting=12345, northing=67890,
            precision=MGRSPrecision.TEN_M
        )
        
        observation = TargetObservation(
            observer_id="FO001",
            mgrs_coordinate=mgrs_coord,
            target_type=TargetType.INFANTRY,
            confidence_level=0.85,
            timestamp=1234567890.0,
            description="Enemy infantry squad in building"
        )
        
        assert observation.observer_id == "FO001"
        assert observation.mgrs_coordinate.grid_zone == "52S"
        assert observation.target_type == TargetType.INFANTRY
        assert observation.confidence_level == 0.85
        assert observation.description == "Enemy infantry squad in building"
    
    def test_target_types_validation(self):
        """Machine spirit validates all target classifications."""
        mgrs_coord = MGRSCoordinate(
            grid_zone="52S", square="CB", 
            easting=12345, northing=67890,
            precision=MGRSPrecision.TEN_M
        )
        
        valid_types = [
            TargetType.INFANTRY,
            TargetType.ARMOR,
            TargetType.STRUCTURE,
            TargetType.UNKNOWN
        ]
        
        for target_type in valid_types:
            observation = TargetObservation(
                observer_id="FO001",
                mgrs_coordinate=mgrs_coord,
                target_type=target_type,
                confidence_level=0.8,
                timestamp=1234567890.0
            )
            assert observation.target_type == target_type


class TestCallForFire:
    """Test Call for Fire request schema."""
    
    def test_call_for_fire_creation(self):
        """Sacred fire requests blessed by artillery coordination."""
        target_grid = MGRSCoordinate(
            grid_zone="52S", square="CB",
            easting=12345, northing=67890, 
            precision=MGRSPrecision.TEN_M
        )
        
        cff = CallForFire(
            observer_id="FO001",
            target_grid=target_grid,
            target_description="Enemy infantry squad",
            method_of_engagement="Immediate suppression",
            method_of_fire_control="Fire when ready",
            mission_type=MissionType.ADJUST_FIRE
        )
        
        assert cff.observer_id == "FO001"
        assert cff.target_grid.grid_zone == "52S"
        assert cff.target_description == "Enemy infantry squad"
        assert cff.mission_type == MissionType.ADJUST_FIRE
    
    def test_mission_types(self):
        """Test all mission types ordained by fire doctrine."""
        target_grid = MGRSCoordinate(
            grid_zone="52S", square="CB",
            easting=12345, northing=67890,
            precision=MGRSPrecision.TEN_M
        )
        
        mission_types = [
            MissionType.ADJUST_FIRE,
            MissionType.FIRE_FOR_EFFECT,
            MissionType.IMMEDIATE_SUPPRESSION,
            MissionType.PLANNED_MISSION
        ]
        
        for mission_type in mission_types:
            cff = CallForFire(
                observer_id="FO001",
                target_grid=target_grid,
                target_description="Test target",
                method_of_engagement="Standard",
                method_of_fire_control="Fire when ready",
                mission_type=mission_type
            )
            assert cff.mission_type == mission_type


class TestFiringSolution:
    """Test FDC firing solution schema."""
    
    def test_firing_solution_creation(self):
        """Sacred solutions blessed by AI Fire Direction Center."""
        solution = FiringSolution(
            azimuth_degrees=45.5,
            elevation_degrees=12.3,
            charge_number=3,
            time_of_flight=18.7,
            gun_position=(123000.0, 456000.0),
            predicted_impact=(123500.0, 456500.0)
        )
        
        assert solution.azimuth_degrees == 45.5
        assert solution.elevation_degrees == 12.3
        assert solution.charge_number == 3
        assert solution.time_of_flight == 18.7
        assert solution.gun_position == (123000.0, 456000.0)
    
    def test_firing_solution_validation(self):
        """Machine rejects invalid firing solutions."""
        with pytest.raises(ValueError):
            FiringSolution(
                azimuth_degrees=400.0,  # Invalid azimuth > 360
                elevation_degrees=-5.0,  # Negative elevation
                charge_number=0,  # Invalid charge
                time_of_flight=-1.0,  # Negative time
                gun_position=(0.0, 0.0),
                predicted_impact=(0.0, 0.0)
            )


class TestImpactAnalysis:
    """Test impact analysis and correction schema."""
    
    def test_impact_analysis_creation(self):
        """Sacred analysis blessed by ballistic calculation."""
        analysis = ImpactAnalysis(
            deviation_distance=45.2,
            direction_error="200m LEFT",
            range_error="50m OVER", 
            accuracy_score=0.78,
            recommended_corrections={
                "azimuth_correction": -2.3,
                "elevation_correction": 0.5,
                "charge_adjustment": 0
            }
        )
        
        assert analysis.deviation_distance == 45.2
        assert analysis.direction_error == "200m LEFT"
        assert analysis.range_error == "50m OVER"
        assert analysis.accuracy_score == 0.78
        assert analysis.recommended_corrections["azimuth_correction"] == -2.3
    
    def test_accuracy_score_bounds(self):
        """Accuracy scores must be within blessed bounds."""
        with pytest.raises(ValueError):
            ImpactAnalysis(
                deviation_distance=10.0,
                direction_error="ON TARGET",
                range_error="ON TARGET",
                accuracy_score=1.5,  # Invalid score > 1.0
                recommended_corrections={}
            )


class TestFOScore:
    """Test Forward Observer performance scoring."""
    
    def test_fo_score_creation(self):
        """Sacred performance evaluation by the machine spirit."""
        score = FOScore(
            session_id="session_001",
            observer_id="FO001",
            accuracy_score=0.82,
            effectiveness_score=0.74,
            total_corrections=3,
            time_to_first_hit=45.6,
            final_score=0.78
        )
        
        assert score.session_id == "session_001"
        assert score.observer_id == "FO001" 
        assert score.accuracy_score == 0.82
        assert score.effectiveness_score == 0.74
        assert score.total_corrections == 3
        assert score.final_score == 0.78
    
    def test_score_calculation(self):
        """Final score must reflect accuracy and effectiveness balance."""
        score = FOScore(
            session_id="test",
            observer_id="FO001",
            accuracy_score=0.8,
            effectiveness_score=0.6, 
            total_corrections=2,
            time_to_first_hit=30.0,
            final_score=0.7  # (0.8 + 0.6) / 2 = 0.7
        )
        
        # Test 50:50 balance
        expected = (score.accuracy_score + score.effectiveness_score) / 2
        assert abs(score.final_score - expected) < 0.01


class TestIFOSession:
    """Test FO training session schema."""
    
    def test_fo_session_creation(self):
        """Sacred training sessions blessed by tactical doctrine."""
        session = IFOSession(
            session_id="session_001",
            observer_id="FO001",
            scenario_id="basic_infantry",
            start_time=1234567890.0,
            status="active",
            current_targets=["target_001", "target_002"],
            fire_missions_completed=0
        )
        
        assert session.session_id == "session_001"
        assert session.observer_id == "FO001"
        assert session.scenario_id == "basic_infantry"
        assert session.status == "active"
        assert len(session.current_targets) == 2
        assert session.fire_missions_completed == 0
    
    def test_session_status_validation(self):
        """Session status must be within blessed states."""
        valid_statuses = ["active", "paused", "completed", "failed"]
        
        for status in valid_statuses:
            session = IFOSession(
                session_id="test",
                observer_id="FO001",
                scenario_id="test_scenario", 
                start_time=1234567890.0,
                status=status,
                current_targets=[],
                fire_missions_completed=0
            )
            assert session.status == status


class TestITargetScenario:
    """Test training scenario schema."""
    
    def test_target_scenario_creation(self):
        """Sacred scenarios blessed by tactical planning."""
        scenario = ITargetScenario(
            scenario_id="urban_assault",
            name="Urban Assault Training",
            description="Practice urban fire support procedures",
            difficulty="veteran",
            estimated_time="15-20 minutes",
            target_positions=[
                (123456, 654321),
                (123500, 654400)  
            ],
            objectives=[
                "Neutralize enemy positions",
                "Minimize civilian casualties", 
                "Complete within time limit"
            ]
        )
        
        assert scenario.scenario_id == "urban_assault"
        assert scenario.name == "Urban Assault Training"
        assert scenario.difficulty == "veteran"
        assert len(scenario.target_positions) == 2
        assert len(scenario.objectives) == 3
    
    def test_difficulty_validation(self):
        """Difficulty levels must follow training doctrine."""
        valid_difficulties = ["recruit", "qualified", "veteran"]
        
        for difficulty in valid_difficulties:
            scenario = ITargetScenario(
                scenario_id="test",
                name="Test Scenario",
                description="Test description",
                difficulty=difficulty,
                estimated_time="10 minutes",
                target_positions=[(0, 0)],
                objectives=["Complete test"]
            )
            assert scenario.difficulty == difficulty


# Sacred module blessing
if __name__ == "__main__":
    pytest.main([__file__])