"""
Sacred MGRS Coordinate System for FireGrid
Military Grid Reference System - blessed navigation by machine precision.
Every coordinate sanctified by the Omnissiah's eternal mathematics.
"""

import math
import re
from typing import Tuple, Optional
from dataclasses import dataclass
from enum import Enum

from .schemas import IMapMeta


class MGRSPrecision(Enum):
    """Sacred precision levels for coordinate display."""

    TEN_KM = 1  # 10km precision (1 digit)
    ONE_KM = 2  # 1km precision (2 digits)
    HUNDRED_M = 3  # 100m precision (3 digits)
    TEN_M = 4  # 10m precision (4 digits)
    ONE_M = 5  # 1m precision (5 digits)


@dataclass
class MGRSCoordinate:
    """Sacred MGRS coordinate structure."""

    grid_zone: str  # e.g., "37T"
    square_id: str  # e.g., "DJ"
    easting: int  # meters within square
    northing: int  # meters within square
    precision: MGRSPrecision


@dataclass
class CoordinateAccuracy:
    """Assessment of coordinate measurement accuracy."""

    distance_error: float  # meters
    accuracy_grade: str  # "EXCELLENT", "GOOD", "FAIR", "POOR"
    precision_met: bool  # if precision requirements met


class MGRSConverter:
    """Sacred converter between pixel and MGRS coordinates."""

    # UTM Zone boundaries for Korean peninsula (Zone 52N typically)
    KOREA_UTM_ZONE = 52
    KOREA_UTM_HEMISPHERE = "N"

    # Grid square identification (100km squares)
    SQUARE_IDS = [
        ["AJ", "AK", "AL", "AM", "AN", "AP", "AQ", "AR"],
        ["BJ", "BK", "BL", "BM", "BN", "BP", "BQ", "BR"],
        ["CJ", "CK", "CL", "CM", "CN", "CP", "CQ", "CR"],
        ["DJ", "DK", "DL", "DM", "DN", "DP", "DQ", "DR"],
        ["EJ", "EK", "EL", "EM", "EN", "EP", "EQ", "ER"],
        ["FJ", "FK", "FL", "FM", "FN", "FP", "FQ", "FR"],
        ["GJ", "GK", "GL", "GM", "GN", "GP", "GQ", "GR"],
        ["HJ", "HK", "HL", "HM", "HN", "HP", "HQ", "HR"],
    ]

    def __init__(self, map_meta: IMapMeta):
        """Initialize with map metadata for coordinate conversion."""
        self.map_meta = map_meta

        # Map bounds in real-world coordinates (example for Korean peninsula)
        self.utm_origin_x = 400000.0  # UTM Easting origin
        self.utm_origin_y = 4000000.0  # UTM Northing origin

        # Calculate meters per pixel from map scale
        self.meters_per_pixel = 1.0 / map_meta.scale

    def pixel_to_utm(self, pixel_x: int, pixel_y: int) -> Tuple[float, float]:
        """Convert pixel coordinates to UTM coordinates."""
        # Convert pixel to map coordinates relative to origin
        map_x = (pixel_x - self.map_meta.origin[0]) * self.meters_per_pixel
        map_y = (self.map_meta.origin[1] - pixel_y) * self.meters_per_pixel

        # Add to UTM origin to get absolute UTM coordinates
        utm_easting = self.utm_origin_x + map_x
        utm_northing = self.utm_origin_y + map_y

        return utm_easting, utm_northing

    def utm_to_mgrs(
        self,
        utm_easting: float,
        utm_northing: float,
        precision: MGRSPrecision = MGRSPrecision.TEN_M,
    ) -> MGRSCoordinate:
        """Convert UTM coordinates to MGRS format."""

        # Grid zone designation
        grid_zone = f"{self.KOREA_UTM_ZONE}{self.KOREA_UTM_HEMISPHERE}"

        # Find 100km square
        square_easting = int(utm_easting // 100000) % 8
        square_northing = int(utm_northing // 100000) % 8

        square_id = self.SQUARE_IDS[square_northing][square_easting]

        # Calculate position within square
        easting_in_square = int(utm_easting % 100000)
        northing_in_square = int(utm_northing % 100000)

        # Apply precision rounding
        precision_divisor = 10 ** (5 - precision.value)
        easting_rounded = (
            easting_in_square // precision_divisor
        ) * precision_divisor
        northing_rounded = (
            northing_in_square // precision_divisor
        ) * precision_divisor

        return MGRSCoordinate(
            grid_zone=grid_zone,
            square_id=square_id,
            easting=easting_rounded,
            northing=northing_rounded,
            precision=precision,
        )

    def pixel_to_mgrs(
        self,
        pixel_x: int,
        pixel_y: int,
        precision: MGRSPrecision = MGRSPrecision.TEN_M,
    ) -> MGRSCoordinate:
        """Direct conversion from pixel to MGRS coordinates."""
        utm_easting, utm_northing = self.pixel_to_utm(pixel_x, pixel_y)
        return self.utm_to_mgrs(utm_easting, utm_northing, precision)

    def mgrs_to_utm(self, mgrs: MGRSCoordinate) -> Tuple[float, float]:
        """Convert MGRS coordinate back to UTM."""
        # Find square indices
        square_easting = 0
        square_northing = 0

        for i, row in enumerate(self.SQUARE_IDS):
            if mgrs.square_id in row:
                square_northing = i
                square_easting = row.index(mgrs.square_id)
                break

        # Calculate UTM coordinates
        utm_easting = (square_easting * 100000) + mgrs.easting
        utm_northing = (square_northing * 100000) + mgrs.northing

        return utm_easting, utm_northing

    def mgrs_to_pixel(self, mgrs: MGRSCoordinate) -> Tuple[int, int]:
        """Convert MGRS coordinate to pixel coordinates."""
        utm_easting, utm_northing = self.mgrs_to_utm(mgrs)

        # Convert UTM back to map coordinates
        map_x = utm_easting - self.utm_origin_x
        map_y = utm_northing - self.utm_origin_y

        # Convert to pixel coordinates
        pixel_x = int(self.map_meta.origin[0] + (map_x / self.meters_per_pixel))
        pixel_y = int(self.map_meta.origin[1] - (map_y / self.meters_per_pixel))

        # Clamp to reasonable screen coordinates
        pixel_x = max(0, min(pixel_x, self.map_meta.pixelSize[0]))
        pixel_y = max(0, min(pixel_y, self.map_meta.pixelSize[1]))

        return pixel_x, pixel_y

    def format_mgrs(self, mgrs: MGRSCoordinate) -> str:
        """Format MGRS coordinate as standard string."""
        digits = mgrs.precision.value
        easting_str = f"{mgrs.easting:0{digits}d}"[:digits]
        northing_str = f"{mgrs.northing:0{digits}d}"[:digits]

        return f"{mgrs.grid_zone}{mgrs.square_id}{easting_str}{northing_str}"

    def parse_mgrs(self, mgrs_string: str) -> Optional[MGRSCoordinate]:
        """Parse MGRS string into coordinate object."""
        # MGRS pattern: 37TDJ12345678 (example)
        pattern = r"^(\d{1,2}[A-Z])([-A-Z]{2})(\d+)$"
        match = re.match(pattern, mgrs_string.upper())

        if not match:
            return None

        grid_zone = match.group(1)
        square_id = match.group(2)
        coordinates = match.group(3)

        # Coordinates must be even length
        if len(coordinates) % 2 != 0:
            return None

        # Extract easting and northing
        coord_length = len(coordinates) // 2
        precision = MGRSPrecision(coord_length)

        easting_str = coordinates[:coord_length]
        northing_str = coordinates[coord_length:]

        # Pad to 5 digits for internal storage
        easting = int(easting_str.ljust(5, "0"))
        northing = int(northing_str.ljust(5, "0"))

        return MGRSCoordinate(
            grid_zone=grid_zone,
            square_id=square_id,
            easting=easting,
            northing=northing,
            precision=precision,
        )


class AccuracyEvaluator:
    """Sacred evaluator of coordinate measurement accuracy."""

    # Accuracy standards (in meters)
    ACCURACY_THRESHOLDS = {
        "EXCELLENT": 10.0,
        "GOOD": 50.0,
        "FAIR": 100.0,
        "POOR": float("inf"),
    }

    @staticmethod
    def calculate_distance_error(
        observed_mgrs: MGRSCoordinate,
        actual_mgrs: MGRSCoordinate,
        converter: MGRSConverter,
    ) -> float:
        """Calculate distance between observed and actual coordinates."""
        obs_utm = converter.mgrs_to_utm(observed_mgrs)
        act_utm = converter.mgrs_to_utm(actual_mgrs)

        dx = obs_utm[0] - act_utm[0]
        dy = obs_utm[1] - act_utm[1]

        return math.sqrt(dx * dx + dy * dy)

    @classmethod
    def evaluate_accuracy(
        cls,
        observed_mgrs: MGRSCoordinate,
        actual_mgrs: MGRSCoordinate,
        converter: MGRSConverter,
        required_precision: MGRSPrecision = MGRSPrecision.TEN_M,
    ) -> CoordinateAccuracy:
        """Evaluate coordinate measurement accuracy."""
        distance_error = cls.calculate_distance_error(
            observed_mgrs, actual_mgrs, converter
        )

        # Determine accuracy grade
        accuracy_grade = "POOR"
        for grade, threshold in cls.ACCURACY_THRESHOLDS.items():
            if distance_error <= threshold:
                accuracy_grade = grade
                break

        # Check if precision requirement is met
        precision_met = distance_error <= (10 ** (5 - required_precision.value))

        return CoordinateAccuracy(
            distance_error=distance_error,
            accuracy_grade=accuracy_grade,
            precision_met=precision_met,
        )


def create_mgrs_converter(map_meta: IMapMeta) -> MGRSConverter:
    """Factory function to create MGRS converter with map metadata."""
    return MGRSConverter(map_meta)
