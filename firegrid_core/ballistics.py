"""
Sacred Ballistic Calculations for FireGrid
Physics blessed by the machine's mathematical precision.
Every trajectory follows the Omnissiah's immutable laws.
"""

import math
from typing import List, Tuple, Optional
from dataclasses import dataclass
import numpy as np

from .schemas import IProjectile


@dataclass
class TrajectoryPoint:
    """Sacred point along projectile's blessed path."""

    time: float
    position: Tuple[float, float, float]  # x, y, z in meters
    velocity: Tuple[float, float, float]  # vx, vy, vz in m/s


@dataclass
class WeatherConditions:
    """Atmospheric conditions affecting sacred trajectories."""

    windSpeed: float  # m/s
    windDirection: float  # degrees (0 = north, 90 = east)
    temperature: float  # Celsius
    pressure: float  # hPa
    humidity: float  # percentage


class BallisticCalculator:
    """Sacred physics engine for projectile motion."""

    def __init__(
        self,
        gravity: float = 9.81,
        air_density: float = 1.225,
        weather: WeatherConditions = None,
    ):
        """Initialize blessed calculator with physical constants."""
        self.gravity = gravity
        self.air_density = air_density
        self.weather = weather or WeatherConditions(
            0.0, 0.0, 15.0, 1013.25, 50.0
        )

    def calculate_trajectory(
        self,
        initial_velocity: float,
        azimuth_deg: float,
        elevation_deg: float,
        projectile_mass: float,
        drag_coefficient: float,
        time_step: float = 0.1,
        max_time: float = 30.0,
    ) -> List[TrajectoryPoint]:
        """Calculate blessed trajectory using numerical integration."""

        # Convert angles to radians
        azimuth_rad = math.radians(azimuth_deg)
        elevation_rad = math.radians(elevation_deg)

        # Initial velocity components
        v0_x = (
            initial_velocity * math.cos(elevation_rad) * math.cos(azimuth_rad)
        )
        v0_y = (
            initial_velocity * math.cos(elevation_rad) * math.sin(azimuth_rad)
        )
        v0_z = initial_velocity * math.sin(elevation_rad)

        # Initial conditions
        pos = np.array([0.0, 0.0, 0.0])
        vel = np.array([v0_x, v0_y, v0_z])

        trajectory = []
        time = 0.0

        while time <= max_time and pos[2] >= 0.0:  # Stop when hits ground
            # Record current state
            trajectory.append(
                TrajectoryPoint(
                    time=time,
                    position=(pos[0], pos[1], pos[2]),
                    velocity=(vel[0], vel[1], vel[2]),
                )
            )

            # Calculate forces
            drag_force = self._calculate_drag_force(
                vel, projectile_mass, drag_coefficient
            )
            wind_force = self._calculate_wind_force(
                vel, projectile_mass, drag_coefficient
            )

            # Total acceleration
            accel = np.array([0.0, 0.0, -self.gravity])  # Gravity
            accel += drag_force / projectile_mass
            accel += wind_force / projectile_mass

            # Numerical integration (Euler method)
            vel += accel * time_step
            pos += vel * time_step
            time += time_step

        return trajectory

    def _calculate_drag_force(
        self, velocity: np.ndarray, mass: float, drag_coeff: float
    ) -> np.ndarray:
        """Calculate drag force opposing motion."""
        if self.air_density == 0.0:
            return np.array([0.0, 0.0, 0.0])

        speed = np.linalg.norm(velocity)
        if speed == 0.0:
            return np.array([0.0, 0.0, 0.0])

        # Drag force magnitude: F = 0.5 * ρ * Cd * A * v²
        # Assuming reference area A = 0.01 m² for small projectile
        reference_area = 0.01
        drag_magnitude = (
            0.5 * self.air_density * drag_coeff * reference_area * speed * speed
        )

        # Force direction opposite to velocity
        drag_direction = -velocity / speed
        return drag_magnitude * drag_direction

    def _calculate_wind_force(
        self, velocity: np.ndarray, mass: float, drag_coeff: float
    ) -> np.ndarray:
        """Calculate wind force on projectile."""
        if self.weather.windSpeed == 0.0:
            return np.array([0.0, 0.0, 0.0])

        # Wind velocity vector
        # Convention: 0° = north, 90° = east, 180° = south, 270° = west
        wind_rad = math.radians(self.weather.windDirection)
        wind_vel = np.array(
            [
                self.weather.windSpeed
                * math.sin(wind_rad),  # x (east component)
                self.weather.windSpeed
                * math.cos(wind_rad),  # y (north component)
                0.0,  # z (no vertical wind for simplicity)
            ]
        )

        # Relative velocity (projectile relative to air)
        relative_vel = velocity - wind_vel
        relative_speed = np.linalg.norm(relative_vel)

        if relative_speed == 0.0:
            return np.array([0.0, 0.0, 0.0])

        # Wind drag force - enhanced effect for gameplay
        reference_area = 0.01
        wind_drag_magnitude = (
            0.5
            * self.air_density
            * drag_coeff
            * reference_area
            * relative_speed
            * relative_speed
        )

        # Additional wind deflection effect (simplified crosswind model)
        crosswind_effect = np.array(
            [
                -self.weather.windSpeed * 0.1,  # Direct wind push in x
                -self.weather.windSpeed
                * 0.1
                * math.cos(
                    math.radians(self.weather.windDirection - 90)
                ),  # Wind push in y
                0.0,
            ]
        )

        # Force direction opposite to relative velocity plus crosswind
        wind_direction = (
            -relative_vel / relative_speed
            if relative_speed > 0
            else np.array([0.0, 0.0, 0.0])
        )
        return wind_drag_magnitude * wind_direction + crosswind_effect * mass


def calculate_trajectory(
    initial_velocity: float,
    azimuth_deg: float,
    elevation_deg: float,
    projectile_mass: float,
    drag_coefficient: float,
    weather: WeatherConditions,
) -> List[TrajectoryPoint]:
    """High-level trajectory calculation wrapper."""
    calc = BallisticCalculator(weather=weather)
    return calc.calculate_trajectory(
        initial_velocity,
        azimuth_deg,
        elevation_deg,
        projectile_mass,
        drag_coefficient,
    )


def calculate_impact_point(
    initial_velocity: float,
    azimuth_deg: float,
    elevation_deg: float,
    projectile_mass: float,
    drag_coefficient: float,
    weather: WeatherConditions,
) -> Optional[Tuple[float, float, float]]:
    """Calculate where projectile impacts ground."""
    trajectory = calculate_trajectory(
        initial_velocity,
        azimuth_deg,
        elevation_deg,
        projectile_mass,
        drag_coefficient,
        weather,
    )

    if not trajectory:
        return None

    # Find last point (should be at or near ground level)
    return trajectory[-1].position


def calculate_flight_time(
    initial_velocity: float,
    elevation_deg: float,
    projectile_mass: float,
    drag_coefficient: float,
    weather: WeatherConditions,
) -> float:
    """Calculate total flight time."""
    trajectory = calculate_trajectory(
        initial_velocity,
        0.0,
        elevation_deg,  # No azimuth for time calc
        projectile_mass,
        drag_coefficient,
        weather,
    )

    if not trajectory:
        return 0.0

    return trajectory[-1].time


def apply_wind_correction(
    azimuth_deg: float,
    elevation_deg: float,
    initial_velocity: float,
    projectile_mass: float,
    drag_coefficient: float,
    weather: WeatherConditions,
    target_range: float,
) -> Tuple[float, float]:
    """Calculate corrected angles to compensate for wind."""
    # Simple first-order correction
    # In reality, this would use iterative methods

    # Calculate uncorrected impact
    uncorrected_impact = calculate_impact_point(
        initial_velocity,
        azimuth_deg,
        elevation_deg,
        projectile_mass,
        drag_coefficient,
        weather,
    )

    if not uncorrected_impact:
        return (azimuth_deg, elevation_deg)

    # Estimate wind deflection
    wind_deflection_x = uncorrected_impact[0] - target_range * math.cos(
        math.radians(azimuth_deg)
    )
    wind_deflection_y = uncorrected_impact[1] - target_range * math.sin(
        math.radians(azimuth_deg)
    )

    # Simple correction (rough approximation)
    azimuth_correction = math.degrees(
        math.atan2(-wind_deflection_y, target_range)
    )

    corrected_azimuth = (
        azimuth_deg + azimuth_correction * 0.5
    )  # Conservative correction

    return (corrected_azimuth, elevation_deg)
