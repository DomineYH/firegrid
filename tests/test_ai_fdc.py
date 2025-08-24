"""
Sacred tests for AI Fire Direction Center system.
Testing the holy artificial intelligence blessed by the machine spirit.
"""

import pytest
from typing import List, Dict, Tuple
from unittest.mock import Mock, patch
from firegrid_core.ai_fdc import (
    AI_FDC,
    FDCProficiency,
    GunType,
    GunCharacteristics,
    FiringSolution,
    FireOrder,
)
from firegrid_core.ballistics import (
    BallisticCalculator,
    WeatherConditions,
    TrajectoryPoint,
)
from firegrid_core.schemas import (
    IMGRSCoordinate,
    IFOSession,
    ITargetObservation,
    IFireMission,
    IPerformanceReport,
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
    FireAdjustment,
    MissionResult,
)


class TestGunDatabase:
    """Test the sacred artillery database."""
    
    def test_gun_database_initialization(self):
        """The Omnissiah blesses proper gun database construction."""
        gun_db = GunDatabase()
        
        # Should have standard artillery pieces loaded
        assert len(gun_db.guns) > 0
        assert "M777A2" in gun_db.guns
        assert "K9Thunder" in gun_db.guns
    
    def test_gun_characteristics(self):
        """Test gun characteristics blessed by ballistics."""
        gun_db = GunDatabase()
        
        # Test M777A2 characteristics
        m777 = gun_db.get_gun("M777A2")
        assert m777 is not None
        assert m777.caliber_mm == 155
        assert m777.max_range_km > 20
        assert m777.min_range_km > 0
        assert len(m777.ammunition_types) > 0
    
    def test_ammunition_types(self):
        """Test ammunition database blessed by ordnance."""
        gun_db = GunDatabase()
        
        # Get standard ammunition types
        he_ammo = gun_db.get_ammunition("HE")
        assert he_ammo is not None
        assert he_ammo.type_name == "HE"
        assert he_ammo.muzzle_velocity > 0
        assert he_ammo.drag_coefficient > 0
        
        # Test smoke ammunition
        smoke_ammo = gun_db.get_ammunition("SMOKE")
        assert smoke_ammo is not None
        assert smoke_ammo.type_name == "SMOKE"
    
    def test_range_validation(self):
        """Test gun range validation blessed by safety."""
        gun_db = GunDatabase()
        m777 = gun_db.get_gun("M777A2")
        
        # Test valid range
        assert gun_db.is_range_valid("M777A2", 15000.0) is True
        
        # Test too close (danger close)
        assert gun_db.is_range_valid("M777A2", 100.0) is False
        
        # Test too far (beyond max range)
        assert gun_db.is_range_valid("M777A2", 50000.0) is False


class TestBallisticsCalculator:
    """Test the sacred ballistics calculation engine."""
    
    def test_calculator_initialization(self):
        """Sacred ballistics calculator construction."""
        calculator = BallisticsCalculator()
        
        assert calculator is not None
        assert calculator.gravity == 9.81
        assert calculator.air_density > 0
    
    def test_basic_trajectory_calculation(self):
        """Test basic trajectory calculation blessed by physics."""
        calculator = BallisticsCalculator()
        
        # Test parameters
        gun_position = (123000.0, 456000.0, 100.0)  # x, y, elevation
        target_position = (125000.0, 458000.0, 80.0)
        muzzle_velocity = 800.0  # m/s
        
        # Calculate firing solution
        solution = calculator.calculate_firing_angle(
            gun_position=gun_position,
            target_position=target_position,
            muzzle_velocity=muzzle_velocity
        )
        
        assert 0 < solution.elevation_degrees < 90
        assert 0 <= solution.azimuth_degrees < 360
        assert solution.time_of_flight > 0
        assert solution.charge_number > 0
    
    def test_wind_effect_calculation(self):
        """Test wind effect calculation blessed by meteorology."""
        calculator = BallisticsCalculator()
        
        weather = WeatherConditions(
            wind_speed_ms=10.0,
            wind_direction_deg=90.0,  # East wind
            temperature_c=15.0,
            humidity_percent=60.0,
            pressure_hpa=1013.25
        )
        
        # Calculate with wind effects
        gun_pos = (123000.0, 456000.0, 100.0)
        target_pos = (125000.0, 458000.0, 80.0)
        
        solution_no_wind = calculator.calculate_firing_angle(
            gun_position=gun_pos,
            target_position=target_pos,
            muzzle_velocity=800.0
        )
        
        solution_with_wind = calculator.calculate_firing_angle(
            gun_position=gun_pos,
            target_position=target_pos,
            muzzle_velocity=800.0,
            weather=weather
        )
        
        # Wind should affect the solution
        assert solution_no_wind.azimuth_degrees != solution_with_wind.azimuth_degrees
    
    def test_charge_calculation(self):
        """Test propellant charge calculation blessed by chemistry."""
        calculator = BallisticsCalculator()
        
        # Test different ranges requiring different charges
        gun_pos = (123000.0, 456000.0, 100.0)
        
        # Short range target
        target_short = (124000.0, 457000.0, 80.0)
        solution_short = calculator.calculate_firing_angle(
            gun_position=gun_pos,
            target_position=target_short,
            muzzle_velocity=600.0
        )
        
        # Long range target
        target_long = (128000.0, 462000.0, 80.0)
        solution_long = calculator.calculate_firing_angle(
            gun_position=gun_pos,
            target_position=target_long,
            muzzle_velocity=800.0
        )
        
        # Different ranges should require different charges
        assert 1 <= solution_short.charge_number <= 7
        assert 1 <= solution_long.charge_number <= 7
    
    def test_impact_prediction(self):
        """Test impact point prediction blessed by trajectory."""
        calculator = BallisticsCalculator()
        
        # Calculate where shot will land
        gun_pos = (123000.0, 456000.0, 100.0)
        azimuth = 45.0
        elevation = 15.0
        muzzle_velocity = 750.0
        
        impact_point = calculator.predict_impact_point(
            gun_position=gun_pos,
            azimuth_degrees=azimuth,
            elevation_degrees=elevation,
            muzzle_velocity=muzzle_velocity
        )
        
        assert len(impact_point) == 2  # x, y coordinates
        assert impact_point[0] > gun_pos[0]  # Should be downrange
        assert impact_point[1] > gun_pos[1]  # Should be cross-range
    
    def test_deviation_analysis(self):
        """Test shot deviation analysis blessed by accuracy."""
        calculator = BallisticsCalculator()
        
        target_pos = (125000.0, 458000.0)
        impact_pos = (125050.0, 458100.0)  # 50m right, 100m long
        observer_pos = (123000.0, 456000.0)
        
        analysis = calculator.analyze_shot_deviation(
            target_position=target_pos,
            impact_position=impact_pos,
            observer_position=observer_pos
        )
        
        assert analysis.deviation_distance > 0
        assert "RIGHT" in analysis.direction_error.upper()
        assert "LONG" in analysis.range_error.upper() or "OVER" in analysis.range_error.upper()
        assert 0.0 <= analysis.accuracy_score <= 1.0


class TestAIFireDirectionCenter:
    """Test the sacred AI Fire Direction Center."""
    
    def test_fdc_initialization(self):
        """The Omnissiah blesses proper AI FDC construction."""
        fdc = AIFireDirectionCenter(
            gun_database=GunDatabase(),
            ballistics_calculator=BallisticsCalculator()
        )
        
        assert fdc.gun_database is not None
        assert fdc.ballistics_calculator is not None
        assert len(fdc.active_missions) == 0
    
    def test_firing_solution_calculation(self):
        """Test firing solution calculation blessed by artillery science."""
        fdc = AIFireDirectionCenter(
            gun_database=GunDatabase(),
            ballistics_calculator=BallisticsCalculator()
        )
        
        # Set gun position and target
        gun_position = (123000.0, 456000.0, 100.0)
        target_grid = MGRSCoordinate(
            grid_zone="52S", square="CB",
            easting=25000, northing=58000,
            precision=MGRSPrecision.TEN_M
        )
        
        # Calculate firing solution
        solution = fdc.calculate_firing_solution(
            gun_type="M777A2",
            gun_position=gun_position,
            target_grid=target_grid,
            ammunition_type="HE"
        )
        
        assert isinstance(solution, FiringSolution)
        assert 0 < solution.elevation_degrees < 90
        assert 0 <= solution.azimuth_degrees < 360
        assert solution.time_of_flight > 0
        assert 1 <= solution.charge_number <= 7
        assert len(solution.gun_position) == 2
        assert len(solution.predicted_impact) == 2
    
    def test_call_for_fire_processing(self):
        """Test Call for Fire processing blessed by fire control."""
        fdc = AIFireDirectionCenter(
            gun_database=GunDatabase(),
            ballistics_calculator=BallisticsCalculator()
        )
        
        target_grid = MGRSCoordinate(
            grid_zone="52S", square="CB",
            easting=25000, northing=58000,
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
        
        # Process the call for fire
        fire_mission = fdc.process_call_for_fire(
            call_for_fire=cff,
            gun_type="M777A2",
            gun_position=(123000.0, 456000.0, 100.0),
            ammunition_type="HE"
        )
        
        assert fire_mission.observer_id == "FO001"
        assert fire_mission.firing_solution is not None
        assert fire_mission.status == "ready_to_fire"
        assert len(fdc.active_missions) == 1
    
    def test_impact_analysis(self):
        """Test impact analysis blessed by observation."""
        fdc = AIFireDirectionCenter(
            gun_database=GunDatabase(),
            ballistics_calculator=BallisticsCalculator()
        )
        
        # Create observed impact data
        target_position = (125000.0, 458000.0)
        observed_impact = (125075.0, 458125.0)  # 75m right, 125m long
        observer_position = (123000.0, 456000.0)
        
        analysis = fdc.analyze_impact(
            target_position=target_position,
            observed_impact=observed_impact,
            observer_position=observer_position
        )
        
        assert isinstance(analysis, ImpactAnalysis)
        assert analysis.deviation_distance > 0
        assert isinstance(analysis.direction_error, str)
        assert isinstance(analysis.range_error, str)
        assert 0.0 <= analysis.accuracy_score <= 1.0
        assert "azimuth_correction" in analysis.recommended_corrections
        assert "elevation_correction" in analysis.recommended_corrections
    
    def test_fire_adjustment_recommendation(self):
        """Test fire adjustment recommendation blessed by precision."""
        fdc = AIFireDirectionCenter(
            gun_database=GunDatabase(),
            ballistics_calculator=BallisticsCalculator()
        )
        
        # Simulate impact analysis results
        analysis = ImpactAnalysis(
            deviation_distance=100.0,
            direction_error="RIGHT 75",
            range_error="ADD 125",
            accuracy_score=0.65,
            recommended_corrections={
                "azimuth_correction": -2.5,
                "elevation_correction": 1.2,
                "charge_adjustment": 0
            }
        )
        
        # Generate adjustment recommendation
        adjustment = fdc.recommend_fire_adjustment(analysis)
        
        assert "RIGHT" in adjustment.direction_correction
        assert "ADD" in adjustment.range_correction
        assert 0.0 <= adjustment.confidence_level <= 1.0
        assert adjustment.deviation_distance > 0
    
    def test_weather_integration(self):
        """Test weather condition integration blessed by meteorology."""
        fdc = AIFireDirectionCenter(
            gun_database=GunDatabase(),
            ballistics_calculator=BallisticsCalculator()
        )
        
        # Set weather conditions
        weather = WeatherConditions(
            wind_speed_ms=15.0,
            wind_direction_deg=270.0,  # West wind
            temperature_c=25.0,
            humidity_percent=70.0,
            pressure_hpa=1020.0
        )
        
        fdc.set_weather_conditions(weather)
        
        # Calculate solution with weather
        gun_position = (123000.0, 456000.0, 100.0)
        target_grid = MGRSCoordinate(
            grid_zone="52S", square="CB",
            easting=25000, northing=58000,
            precision=MGRSPrecision.TEN_M
        )
        
        solution = fdc.calculate_firing_solution(
            gun_type="M777A2",
            gun_position=gun_position,
            target_grid=target_grid,
            ammunition_type="HE"
        )
        
        # Weather should be incorporated into solution
        assert solution.azimuth_degrees is not None
        assert solution.elevation_degrees is not None


class TestFireSolution:
    """Test fire solution data structure."""
    
    def test_solution_creation(self):
        """Sacred fire solution construction."""
        solution = FireSolution(
            mission_id="FM001",
            gun_type="M777A2",
            ammunition_type="HE",
            firing_solution=FiringSolution(
                azimuth_degrees=45.5,
                elevation_degrees=12.3,
                charge_number=3,
                time_of_flight=18.7,
                gun_position=(123000.0, 456000.0),
                predicted_impact=(125000.0, 458000.0)
            ),
            status="ready_to_fire"
        )
        
        assert solution.mission_id == "FM001"
        assert solution.gun_type == "M777A2"
        assert solution.ammunition_type == "HE"
        assert solution.firing_solution.azimuth_degrees == 45.5
        assert solution.status == "ready_to_fire"
    
    def test_solution_validation(self):
        """Test fire solution validation."""
        with pytest.raises(ValueError):
            FireSolution(
                mission_id="",  # Empty mission ID
                gun_type="M777A2",
                ammunition_type="HE",
                firing_solution=FiringSolution(
                    azimuth_degrees=45.5,
                    elevation_degrees=12.3,
                    charge_number=3,
                    time_of_flight=18.7,
                    gun_position=(123000.0, 456000.0),
                    predicted_impact=(125000.0, 458000.0)
                ),
                status="ready_to_fire"
            )


class TestWeatherConditions:
    """Test weather condition data structure."""
    
    def test_weather_creation(self):
        """Sacred weather condition construction."""
        weather = WeatherConditions(
            wind_speed_ms=12.5,
            wind_direction_deg=180.0,
            temperature_c=20.0,
            humidity_percent=65.0,
            pressure_hpa=1015.0
        )
        
        assert weather.wind_speed_ms == 12.5
        assert weather.wind_direction_deg == 180.0
        assert weather.temperature_c == 20.0
        assert weather.humidity_percent == 65.0
        assert weather.pressure_hpa == 1015.0
    
    def test_weather_validation(self):
        """Test weather condition validation."""
        with pytest.raises(ValueError):
            WeatherConditions(
                wind_speed_ms=-5.0,  # Negative wind speed
                wind_direction_deg=180.0,
                temperature_c=20.0,
                humidity_percent=65.0,
                pressure_hpa=1015.0
            )
        
        with pytest.raises(ValueError):
            WeatherConditions(
                wind_speed_ms=12.5,
                wind_direction_deg=400.0,  # Invalid direction > 360
                temperature_c=20.0,
                humidity_percent=65.0,
                pressure_hpa=1015.0
            )


# Sacred module blessing
if __name__ == "__main__":
    pytest.main([__file__])