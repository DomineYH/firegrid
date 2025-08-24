"""
Sacred tests for Forward Observer scoring system.
Testing the holy performance evaluation blessed by tactical assessment.
"""

import pytest
from typing import List, Dict, Tuple, Optional
from unittest.mock import Mock, patch
from firegrid_core.fo_scoring import (
    FOScoringSystem,
    AccuracyMetrics,
    EffectivenessMetrics,
    FOPerformanceReport,
    PerformanceGrade,
)
from firegrid_core.mgrs import MGRSConverter, create_mgrs_converter
from firegrid_core.schemas import IMapMeta
from datetime import datetime
from firegrid_core.mgrs import (
    MGRSCoordinate,
    MGRSPrecision,
)
from firegrid_core.forward_observer import (
    TargetObservation,
    TargetType,
)
from firegrid_core.fire_mission import (
    MissionType,
)


class TestFOScoringSystem:
    """Test the sacred FO scoring system."""
    
    def test_scoring_system_initialization(self):
        """The Omnissiah blesses proper scoring system construction."""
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
        scoring_system = FOScoringSystem(mgrs_converter)
        
        assert scoring_system is not None
        assert scoring_system.mgrs_converter is not None
    
    def test_accuracy_metrics_creation(self):
        """Test accuracy metrics creation blessed by measurement precision."""
        accuracy_metrics = AccuracyMetrics(
            adjustment_count=2,
            initial_coordinate_error=35.0,
            final_coordinate_error=15.0,
            average_observation_time=25.0,
            coordinate_precision_score=0.85,
            time_efficiency_score=0.9,
            total_accuracy_score=82.5
        )
        
        assert accuracy_metrics.adjustment_count == 2
        assert accuracy_metrics.initial_coordinate_error == 35.0
        assert accuracy_metrics.final_coordinate_error == 15.0
        assert accuracy_metrics.total_accuracy_score == 82.5
    
    def test_effectiveness_metrics_creation(self):
        """Test effectiveness metrics creation blessed by tactical efficiency."""
        effectiveness_metrics = EffectivenessMetrics(
            targets_destroyed=3,
            targets_suppressed=1,
            rounds_expended=12,
            ammunition_efficiency=0.75,
            collateral_damage=0.0,
            mission_completion_rate=0.85,
            total_effectiveness_score=78.5
        )
        
        assert effectiveness_metrics.targets_destroyed == 3
        assert effectiveness_metrics.rounds_expended == 12
        assert effectiveness_metrics.ammunition_efficiency == 0.75
        assert effectiveness_metrics.total_effectiveness_score == 78.5
    
    def test_performance_report_creation(self):
        """Test performance report creation blessed by comprehensive assessment."""
        accuracy_metrics = AccuracyMetrics(
            adjustment_count=2,
            initial_coordinate_error=35.0,
            final_coordinate_error=15.0,
            average_observation_time=25.0,
            coordinate_precision_score=0.85,
            time_efficiency_score=0.9,
            total_accuracy_score=82.5
        )
        
        effectiveness_metrics = EffectivenessMetrics(
            targets_destroyed=3,
            targets_suppressed=1,
            rounds_expended=12,
            ammunition_efficiency=0.75,
            collateral_damage=0.0,
            mission_completion_rate=0.85,
            total_effectiveness_score=78.5
        )
        
        report = FOPerformanceReport(
            session_id="session_001",
            observer_id="FO001",
            scenario_name="Basic Training",
            start_time=datetime.now(),
            end_time=datetime.now(),
            total_mission_time=300.0,
            accuracy_metrics=accuracy_metrics,
            effectiveness_metrics=effectiveness_metrics,
            accuracy_score=82.5,
            effectiveness_score=78.5,
            total_score=80.5,
            performance_grade=PerformanceGrade.GOOD,
            score_breakdown={"accuracy": 82.5, "effectiveness": 78.5},
            recommendations=["Continue training", "Focus on speed"]
        )
        
        assert report.observer_id == "FO001"
        assert report.session_id == "session_001"
        assert report.total_score == 80.5
        assert report.performance_grade == PerformanceGrade.GOOD
        assert len(report.recommendations) == 2
    
    def test_scoring_system_evaluation(self):
        """Test scoring system evaluation blessed by comprehensive assessment."""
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
        scoring_system = FOScoringSystem(mgrs_converter)
        
        # Test scoring system has required parameters
        assert scoring_system.ACCURACY_WEIGHT == 0.5
        assert scoring_system.EFFECTIVENESS_WEIGHT == 0.5
        assert scoring_system.MAX_ADJUSTMENTS_PENALTY == 5
    
    def test_performance_grade_values(self):
        """Test performance grade values blessed by evaluation standards."""
        assert PerformanceGrade.UNSATISFACTORY.value == "unsatisfactory"
        assert PerformanceGrade.NEEDS_IMPROVEMENT.value == "needs_improvement"
        assert PerformanceGrade.SATISFACTORY.value == "satisfactory"
        assert PerformanceGrade.GOOD.value == "good"
        assert PerformanceGrade.EXCELLENT.value == "excellent"
    
    def test_mgrs_coordinate_usage(self):
        """Test MGRS coordinate usage in scoring context blessed by accuracy."""
        coord = MGRSCoordinate(
            grid_zone="52S",
            square_id="CB",
            easting=12345,
            northing=67890,
            precision=MGRSPrecision.TEN_M
        )
        
        assert coord.grid_zone == "52S"
        assert coord.square_id == "CB"
        assert coord.easting == 12345
        assert coord.northing == 67890
        assert coord.precision == MGRSPrecision.TEN_M


class TestAccuracyMetrics:
    """Test accuracy metrics data structure."""
    
    def test_metrics_creation(self):
        """Sacred metrics construction blessed by measurement."""
        metrics = AccuracyMetrics(
            adjustment_count=3,
            initial_coordinate_error=45.0,
            final_coordinate_error=12.0,
            average_observation_time=28.5,
            coordinate_precision_score=0.85,
            time_efficiency_score=0.92,
            total_accuracy_score=84.7
        )
        
        assert metrics.adjustment_count == 3
        assert metrics.initial_coordinate_error == 45.0
        assert metrics.final_coordinate_error == 12.0
        assert metrics.total_accuracy_score == 84.7


class TestEffectivenessMetrics:
    """Test effectiveness metrics data structure."""
    
    def test_metrics_creation(self):
        """Sacred effectiveness metrics construction."""
        metrics = EffectivenessMetrics(
            targets_destroyed=2,
            targets_suppressed=3,
            rounds_expended=14,
            ammunition_efficiency=0.71,
            collateral_damage=0.0,
            mission_completion_rate=0.88,
            total_effectiveness_score=81.2
        )
        
        assert metrics.targets_destroyed == 2
        assert metrics.targets_suppressed == 3
        assert metrics.rounds_expended == 14
        assert metrics.total_effectiveness_score == 81.2


# Sacred module blessing
if __name__ == "__main__":
    pytest.main([__file__])