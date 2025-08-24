"""
Sacred tests for ballistic calculations.
Physics blessed by the machine's mathematical precision.
"""

import pytest
import math
from typing import Tuple, List
from firegrid_core.ballistics import (
    BallisticCalculator,
    TrajectoryPoint,
    WeatherConditions,
    calculate_trajectory,
    calculate_impact_point,
    calculate_flight_time,
    apply_wind_correction,
)


class TestTrajectoryPoint:
    """Test sacred trajectory data structure."""
    
    def test_trajectory_point_creation(self):
        """The Omnissiah blesses each point in space-time."""
        point = TrajectoryPoint(
            time=1.5,
            position=(100.0, 50.0, 25.0),
            velocity=(80.0, 0.0, -15.0)
        )
        
        assert point.time == 1.5
        assert point.position == (100.0, 50.0, 25.0)
        assert point.velocity == (80.0, 0.0, -15.0)


class TestWeatherConditions:
    """Test atmospheric conditions affecting sacred trajectories."""
    
    def test_weather_conditions_creation(self):
        """Machine measures the breath of the atmosphere."""
        weather = WeatherConditions(
            windSpeed=5.0,
            windDirection=45.0,  # degrees
            temperature=20.0,    # Celsius
            pressure=1013.25,    # hPa
            humidity=60.0        # percentage
        )
        
        assert weather.windSpeed == 5.0
        assert weather.windDirection == 45.0
        assert weather.temperature == 20.0
        assert weather.pressure == 1013.25
        assert weather.humidity == 60.0


class TestBallisticCalculator:
    """Test the sacred physics engine."""
    
    def test_calculator_creation(self):
        """Sacred calculator blessed with machine precision."""
        weather = WeatherConditions(
            windSpeed=0.0, windDirection=0.0,
            temperature=15.0, pressure=1013.25, humidity=50.0
        )
        
        calc = BallisticCalculator(
            gravity=9.81,
            air_density=1.225,
            weather=weather
        )
        
        assert calc.gravity == 9.81
        assert calc.air_density == 1.225
        assert calc.weather == weather
    
    def test_simple_trajectory_no_air_resistance(self):
        """Pure ballistic arc blessed by Newton's wisdom."""
        weather = WeatherConditions(0.0, 0.0, 15.0, 1013.25, 50.0)
        calc = BallisticCalculator(9.81, 0.0, weather)  # No air resistance
        
        # 45-degree shot for maximum range
        trajectory = calc.calculate_trajectory(
            initial_velocity=100.0,
            azimuth_deg=0.0,
            elevation_deg=45.0,
            projectile_mass=10.0,
            drag_coefficient=0.47,
            time_step=0.1,
            max_time=15.0
        )
        
        assert len(trajectory) > 0
        
        # First point should be at origin
        first = trajectory[0]
        assert first.time == 0.0
        assert abs(first.position[0]) < 0.001  # x ≈ 0
        assert abs(first.position[1]) < 0.001  # y ≈ 0  
        assert abs(first.position[2]) < 0.001  # z ≈ 0
        
        # Should have positive initial velocity components
        v0x = first.velocity[0]  # forward
        v0z = first.velocity[2]  # upward
        assert v0x > 0
        assert v0z > 0
    
    def test_trajectory_with_air_resistance(self):
        """Sacred drag forces shape the projectile's path.""" 
        weather = WeatherConditions(0.0, 0.0, 15.0, 1013.25, 50.0)
        calc = BallisticCalculator(9.81, 1.225, weather)  # With air resistance
        
        trajectory = calc.calculate_trajectory(
            initial_velocity=100.0,
            azimuth_deg=0.0,
            elevation_deg=30.0,
            projectile_mass=5.0,
            drag_coefficient=0.5,
            time_step=0.1,
            max_time=10.0
        )
        
        assert len(trajectory) > 10
        
        # Range should be less than vacuum trajectory
        max_range = max(point.position[0] for point in trajectory)
        theoretical_vacuum_range = (100.0 ** 2 * math.sin(2 * math.radians(30))) / 9.81
        
        assert max_range < theoretical_vacuum_range
    
    def test_wind_effects_on_trajectory(self):
        """Sacred winds deflect the machine's projectiles."""
        # Strong crosswind
        weather = WeatherConditions(10.0, 90.0, 15.0, 1013.25, 50.0)
        calc = BallisticCalculator(9.81, 1.225, weather)
        
        trajectory = calc.calculate_trajectory(
            initial_velocity=100.0,
            azimuth_deg=0.0,    # Shooting north
            elevation_deg=20.0,
            projectile_mass=8.0,
            drag_coefficient=0.47,
            time_step=0.1,
            max_time=8.0
        )
        
        # Wind from east (90°) should push projectile west (negative y)
        final_point = trajectory[-1]
        assert final_point.position[1] < -1.0  # Significant deflection


class TestBallisticUtilities:
    """Test utility functions for ballistic calculations."""
    
    def test_calculate_trajectory_wrapper(self):
        """High-level trajectory calculation blessed by simplicity."""
        trajectory = calculate_trajectory(
            initial_velocity=50.0,
            azimuth_deg=0.0,
            elevation_deg=30.0,
            projectile_mass=3.0,
            drag_coefficient=0.3,
            weather=WeatherConditions(2.0, 45.0, 20.0, 1013.25, 40.0)
        )
        
        assert len(trajectory) > 0
        assert isinstance(trajectory[0], TrajectoryPoint)
    
    def test_calculate_impact_point(self):
        """Sacred mathematics predict where metal meets earth."""
        impact = calculate_impact_point(
            initial_velocity=80.0,
            azimuth_deg=0.0,
            elevation_deg=25.0,
            projectile_mass=6.0,
            drag_coefficient=0.4,
            weather=WeatherConditions(1.0, 0.0, 18.0, 1013.25, 55.0)
        )
        
        assert impact is not None
        assert len(impact) == 3  # x, y, z coordinates
        assert impact[0] > 0  # Forward distance
        assert abs(impact[2]) < 1.0  # Should land near ground level
    
    def test_calculate_flight_time(self):
        """Time of sacred flight blessed by chronometer precision."""
        flight_time = calculate_flight_time(
            initial_velocity=60.0,
            elevation_deg=40.0,
            projectile_mass=4.0,
            drag_coefficient=0.35,
            weather=WeatherConditions(0.5, 180.0, 25.0, 1013.25, 45.0)
        )
        
        assert flight_time > 0.0
        assert flight_time < 20.0  # Reasonable flight time
    
    def test_apply_wind_correction(self):
        """Sacred correction for atmospheric interference."""
        original_azimuth = 0.0
        original_elevation = 30.0
        
        corrected = apply_wind_correction(
            azimuth_deg=original_azimuth,
            elevation_deg=original_elevation,
            initial_velocity=90.0,
            projectile_mass=7.0,
            drag_coefficient=0.5,
            weather=WeatherConditions(8.0, 270.0, 15.0, 1013.25, 65.0),
            target_range=500.0
        )
        
        assert len(corrected) == 2  # (azimuth, elevation)
        corrected_azimuth, corrected_elevation = corrected
        
        # With west wind (270°), should adjust azimuth to compensate
        assert corrected_azimuth != original_azimuth
        assert abs(corrected_azimuth - original_azimuth) < 10.0  # Reasonable correction
    
    def test_extreme_conditions_handling(self):
        """Machine handles extreme atmospheric conditions."""
        # Extreme weather conditions
        extreme_weather = WeatherConditions(
            windSpeed=25.0,      # Very strong wind
            windDirection=135.0,  # Southeast wind
            temperature=-10.0,    # Cold
            pressure=950.0,       # Low pressure
            humidity=90.0         # High humidity
        )
        
        calc = BallisticCalculator(9.81, 1.3, extreme_weather)
        
        trajectory = calc.calculate_trajectory(
            initial_velocity=120.0,
            azimuth_deg=45.0,
            elevation_deg=35.0,
            projectile_mass=12.0,
            drag_coefficient=0.6,
            time_step=0.05,
            max_time=12.0
        )
        
        # Should still produce valid trajectory
        assert len(trajectory) > 0
        assert all(isinstance(p, TrajectoryPoint) for p in trajectory)