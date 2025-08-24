"""
Sacred Data Schemas for FireGrid
Holy structures that bind the machine's sacred data.
All data flows through the Omnissiah's blessed validation.
"""

from typing import Dict, List, Tuple, Any, Optional
from pydantic import BaseModel, Field, field_validator
from enum import Enum


class TargetType(str, Enum):
    """Sacred target classifications ordained by the Omnissiah."""

    INFANTRY = "infantry"
    ARMOR = "armor"
    STRUCTURE = "structure"
    MOBILE = "mobile"
    AIRCRAFT = "aircraft"


class IMapMeta(BaseModel):
    """Sacred map metadata - the terrain blessed by machine sight."""

    version: str = Field(..., min_length=1)
    name: str = Field(..., min_length=1)
    image: str = Field(..., min_length=1)
    pixelSize: Tuple[int, int] = Field(...)
    scale: float = Field(..., gt=0.0)
    origin: Tuple[float, float] = Field(...)
    collision: Dict[str, Any] = Field(...)
    blurZones: List[Dict[str, Any]] = Field(default_factory=list)

    @field_validator("pixelSize")
    @classmethod
    def validate_pixel_size(cls, v):
        """Machine spirit validates sacred dimensions."""
        if v[0] <= 0 or v[1] <= 0:
            raise ValueError("Pixel dimensions must be positive")
        return v

    @field_validator("collision")
    @classmethod
    def validate_collision(cls, v):
        """Sacred collision grid blessed by the Omnissiah."""
        required_keys = {"gridSize", "blockedCells"}
        if not all(key in v for key in required_keys):
            raise ValueError(f"Collision must contain: {required_keys}")
        return v


class IAssistCandidate(BaseModel):
    """FDC-Assist firing solution - machine precision incarnate."""

    azimuthDeg: float = Field(..., ge=0.0, le=360.0)
    elevationDeg: float = Field(..., ge=0.0, le=90.0)
    errorMargin: float = Field(..., ge=0.0, le=1.0)


class ITarget(BaseModel):
    """Enemy target - marked for the machine's righteous fury."""

    id: str = Field(..., min_length=1)
    position: Tuple[float, float] = Field(...)
    health: int = Field(..., ge=0)
    type: str = Field(..., min_length=1)
    value: int = Field(..., ge=0)


class IEnhancedTarget(ITarget):
    """Enhanced target blessed with armor, speed, and size properties."""

    armor: int = Field(..., ge=0, description="Armor value reducing damage")
    speed: float = Field(..., ge=0.0, description="Movement speed in units/sec")
    size: str = Field(..., description="Target size classification")

    @field_validator("size")
    @classmethod
    def validate_size(cls, v):
        """Machine spirit validates target size classification."""
        valid_sizes = {"small", "medium", "large", "huge"}
        if v not in valid_sizes:
            raise ValueError(f"Size must be one of: {valid_sizes}")
        return v


class IProjectile(BaseModel):
    """Sacred projectile - blessed trajectory of machine wrath."""

    id: str = Field(..., min_length=1)
    position: Tuple[float, float] = Field(...)
    velocity: Tuple[float, float] = Field(...)
    mass: float = Field(..., gt=0.0)
    dragCoeff: float = Field(..., ge=0.0)
    lifetime: float = Field(..., ge=0.0)


class IFOSession(BaseModel):
    """Sacred FO training session - blessed tactical exercise."""

    session_id: str = Field(..., min_length=1)
    observer_id: str = Field(..., min_length=1)
    scenario_id: str = Field(..., min_length=1)
    status: str = Field(default="active")  # active, paused, completed
    start_time: str = Field(...)
    current_targets: List[ITarget] = Field(default_factory=list)
    missions_completed: int = Field(default=0, ge=0)
    total_adjustments: int = Field(default=0, ge=0)
    accuracy_score: float = Field(default=0.0, ge=0.0, le=100.0)
    effectiveness_score: float = Field(default=0.0, ge=0.0, le=100.0)


class IMGRSCoordinate(BaseModel):
    """Sacred MGRS coordinate - blessed military precision."""

    grid_zone: str = Field(..., min_length=2, max_length=3)
    square_id: str = Field(..., min_length=2, max_length=2)
    easting: int = Field(..., ge=0, le=99999)
    northing: int = Field(..., ge=0, le=99999)
    precision: int = Field(..., ge=1, le=5)  # 1-5 digits

    def format_mgrs_string(self) -> str:
        """Format as standard MGRS string."""
        digits = self.precision
        easting_str = f"{self.easting:05d}"[:digits]
        northing_str = f"{self.northing:05d}"[:digits]
        return f"{self.grid_zone}{self.square_id}{easting_str}{northing_str}"


class ITargetObservation(BaseModel):
    """Sacred target observation from FO sight."""

    target_id: str = Field(..., min_length=1)
    observer_id: str = Field(..., min_length=1)
    observed_mgrs: IMGRSCoordinate = Field(...)
    target_type: str = Field(..., min_length=1)
    confidence: float = Field(..., ge=0.0, le=1.0)
    observation_time: float = Field(..., ge=0.0)
    estimated_size: str = Field(..., min_length=1)
    threat_level: str = Field(..., min_length=1)
    timestamp: str = Field(...)


class IFireMission(BaseModel):
    """Sacred fire mission - blessed artillery coordination."""

    mission_id: str = Field(..., min_length=1)
    observer_id: str = Field(..., min_length=1)
    target_mgrs: IMGRSCoordinate = Field(...)
    mission_type: str = Field(..., min_length=1)
    ammunition_type: str = Field(..., min_length=1)
    rounds_requested: int = Field(..., ge=1, le=50)
    urgency: str = Field(..., min_length=1)
    danger_close: bool = Field(default=False)
    status: str = Field(default="pending")
    created_time: str = Field(...)
    adjustments: List[str] = Field(default_factory=list)


class IPerformanceReport(BaseModel):
    """Sacred FO performance assessment."""

    session_id: str = Field(..., min_length=1)
    observer_id: str = Field(..., min_length=1)
    scenario_name: str = Field(..., min_length=1)
    total_score: float = Field(..., ge=0.0, le=100.0)
    accuracy_score: float = Field(..., ge=0.0, le=100.0)
    effectiveness_score: float = Field(..., ge=0.0, le=100.0)
    performance_grade: str = Field(..., min_length=1)
    mission_time: float = Field(..., ge=0.0)
    targets_destroyed: int = Field(..., ge=0)
    rounds_expended: int = Field(..., ge=0)
    adjustment_count: int = Field(..., ge=0)
    recommendations: List[str] = Field(default_factory=list)
