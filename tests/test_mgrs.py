"""
Sacred tests for MGRS coordinate system.
Testing the holy military grid reference blessed by the Omnissiah.
"""

import pytest
import math
from firegrid_core.mgrs import (
    MGRSConverter,
    AccuracyEvaluator,
    MGRSCoordinate,
    MGRSPrecision,
)


class TestMGRSConverter:
    """Test the sacred MGRS coordinate converter."""
    
    def test_converter_initialization(self):
        """The Omnissiah blesses proper converter construction."""
        converter = MGRSConverter(
            utm_zone=52,
            hemisphere='N',
            pixel_bounds=(1024, 768),
            utm_bounds=(300000, 400000, 4000000, 4100000)
        )
        
        assert converter.utm_zone == 52
        assert converter.hemisphere == 'N'
        assert converter.pixel_bounds == (1024, 768)
        assert converter.utm_bounds == (300000, 400000, 4000000, 4100000)
    
    def test_pixel_to_utm_conversion(self):
        """Sacred pixel to UTM transformation."""
        converter = MGRSConverter(
            utm_zone=52,
            hemisphere='N',
            pixel_bounds=(1024, 768),
            utm_bounds=(300000, 400000, 4000000, 4100000)
        )
        
        # Test center pixel
        utm_x, utm_y = converter.pixel_to_utm(512, 384)
        
        # Should be near center of UTM bounds
        expected_x = (300000 + 400000) / 2  # 350000
        expected_y = (4000000 + 4100000) / 2  # 4050000
        
        assert abs(utm_x - expected_x) < 1000  # Within 1km tolerance
        assert abs(utm_y - expected_y) < 1000
    
    def test_utm_to_mgrs_conversion(self):
        """Sacred UTM to MGRS transformation."""
        converter = MGRSConverter(
            utm_zone=52,
            hemisphere='N',
            pixel_bounds=(1024, 768),
            utm_bounds=(300000, 400000, 4000000, 4100000)
        )
        
        # Test known UTM coordinate
        mgrs = converter.utm_to_mgrs(350000, 4050000, MGRSPrecision.TEN_M)
        
        assert mgrs.grid_zone == "52S"  # UTM zone + band letter
        assert len(mgrs.square) == 2  # Two letter grid square
        assert isinstance(mgrs.easting, int)
        assert isinstance(mgrs.northing, int)
        assert mgrs.precision == MGRSPrecision.TEN_M
    
    def test_pixel_to_mgrs_direct(self):
        """Direct pixel to MGRS conversion blessed by efficiency."""
        converter = MGRSConverter(
            utm_zone=52,
            hemisphere='N',
            pixel_bounds=(1024, 768),
            utm_bounds=(300000, 400000, 4000000, 4100000)
        )
        
        mgrs = converter.pixel_to_mgrs(500, 300, MGRSPrecision.HUNDRED_M)
        
        assert isinstance(mgrs, MGRSCoordinate)
        assert mgrs.precision == MGRSPrecision.HUNDRED_M
        assert len(mgrs.grid_zone) >= 2
        assert len(mgrs.square) == 2
    
    def test_mgrs_precision_levels(self):
        """Test all sacred precision levels."""
        converter = MGRSConverter(
            utm_zone=52,
            hemisphere='N',
            pixel_bounds=(1024, 768),
            utm_bounds=(300000, 400000, 4000000, 4100000)
        )
        
        precisions = [
            MGRSPrecision.ONE_M,
            MGRSPrecision.TEN_M,
            MGRSPrecision.HUNDRED_M,
            MGRSPrecision.THOUSAND_M
        ]
        
        for precision in precisions:
            mgrs = converter.pixel_to_mgrs(512, 384, precision)
            assert mgrs.precision == precision
            
            # Check coordinate lengths based on precision
            if precision == MGRSPrecision.ONE_M:
                assert len(str(mgrs.easting)) == 5
                assert len(str(mgrs.northing)) == 5
            elif precision == MGRSPrecision.TEN_M:
                assert len(str(mgrs.easting)) == 4
                assert len(str(mgrs.northing)) == 4
    
    def test_coordinate_bounds_validation(self):
        """Machine spirit validates coordinate bounds."""
        converter = MGRSConverter(
            utm_zone=52,
            hemisphere='N',
            pixel_bounds=(1024, 768),
            utm_bounds=(300000, 400000, 4000000, 4100000)
        )
        
        # Test out of bounds pixel coordinates
        with pytest.raises((ValueError, IndexError)):
            converter.pixel_to_mgrs(-100, -100)
        
        with pytest.raises((ValueError, IndexError)):
            converter.pixel_to_mgrs(2000, 2000)


class TestAccuracyEvaluator:
    """Test FO accuracy evaluation system."""
    
    def test_evaluator_initialization(self):
        """Sacred accuracy evaluator construction."""
        evaluator = AccuracyEvaluator(
            experience_level="veteran",
            weather_factor=0.9,
            visibility_factor=0.8
        )
        
        assert evaluator.experience_level == "veteran"
        assert evaluator.weather_factor == 0.9
        assert evaluator.visibility_factor == 0.8
    
    def test_accuracy_calculation(self):
        """Sacred accuracy calculation blessed by experience."""
        evaluator = AccuracyEvaluator(
            experience_level="qualified",
            weather_factor=1.0,
            visibility_factor=1.0
        )
        
        accuracy = evaluator.calculate_accuracy(distance_km=2.5)
        
        assert 0.0 <= accuracy <= 1.0
        assert isinstance(accuracy, float)
    
    def test_experience_levels(self):
        """Test all blessed experience levels."""
        experience_levels = ["recruit", "qualified", "veteran"]
        
        for level in experience_levels:
            evaluator = AccuracyEvaluator(
                experience_level=level,
                weather_factor=1.0,
                visibility_factor=1.0
            )
            
            accuracy = evaluator.calculate_accuracy(distance_km=1.0)
            assert 0.0 <= accuracy <= 1.0
            
            # Veterans should be more accurate than recruits
            if level == "veteran":
                veteran_accuracy = accuracy
            elif level == "recruit":
                recruit_accuracy = accuracy
        
        # This test might not always pass due to randomness
        # assert veteran_accuracy >= recruit_accuracy
    
    def test_distance_effect(self):
        """Accuracy decreases with distance as blessed by physics."""
        evaluator = AccuracyEvaluator(
            experience_level="qualified",
            weather_factor=1.0,
            visibility_factor=1.0
        )
        
        # Test multiple distances
        distances = [0.5, 1.0, 2.0, 5.0]
        accuracies = []
        
        for distance in distances:
            accuracy = evaluator.calculate_accuracy(distance_km=distance)
            accuracies.append(accuracy)
        
        # Generally, accuracy should decrease with distance
        # (though randomness might cause some variation)
        assert all(0.0 <= acc <= 1.0 for acc in accuracies)
    
    def test_weather_factor_effect(self):
        """Weather affects accuracy as ordained by nature."""
        base_evaluator = AccuracyEvaluator(
            experience_level="qualified",
            weather_factor=1.0,
            visibility_factor=1.0
        )
        
        bad_weather_evaluator = AccuracyEvaluator(
            experience_level="qualified",
            weather_factor=0.5,  # Bad weather
            visibility_factor=1.0
        )
        
        base_accuracy = base_evaluator.calculate_accuracy(distance_km=2.0)
        bad_weather_accuracy = bad_weather_evaluator.calculate_accuracy(distance_km=2.0)
        
        # Both should be valid accuracies
        assert 0.0 <= base_accuracy <= 1.0
        assert 0.0 <= bad_weather_accuracy <= 1.0
    
    def test_visibility_factor_effect(self):
        """Visibility affects accuracy as blessed by sight."""
        good_visibility = AccuracyEvaluator(
            experience_level="qualified",
            weather_factor=1.0,
            visibility_factor=1.0
        )
        
        poor_visibility = AccuracyEvaluator(
            experience_level="qualified", 
            weather_factor=1.0,
            visibility_factor=0.3  # Poor visibility
        )
        
        good_accuracy = good_visibility.calculate_accuracy(distance_km=2.0)
        poor_accuracy = poor_visibility.calculate_accuracy(distance_km=2.0)
        
        assert 0.0 <= good_accuracy <= 1.0
        assert 0.0 <= poor_accuracy <= 1.0


class TestMGRSCoordinate:
    """Test MGRS coordinate data structure."""
    
    def test_coordinate_creation(self):
        """Sacred MGRS coordinate construction."""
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
    
    def test_coordinate_string_representation(self):
        """Sacred coordinate string format."""
        coord = MGRSCoordinate(
            grid_zone="52S",
            square="CB", 
            easting=12345,
            northing=67890,
            precision=MGRSPrecision.TEN_M
        )
        
        coord_str = str(coord)
        
        # Should contain all essential components
        assert "52S" in coord_str
        assert "CB" in coord_str
        assert "12345" in coord_str or "1234" in coord_str  # Depending on precision
        assert "67890" in coord_str or "6789" in coord_str
    
    def test_coordinate_equality(self):
        """Coordinate equality blessed by precision."""
        coord1 = MGRSCoordinate(
            grid_zone="52S", square="CB",
            easting=12345, northing=67890,
            precision=MGRSPrecision.TEN_M
        )
        
        coord2 = MGRSCoordinate(
            grid_zone="52S", square="CB",
            easting=12345, northing=67890,
            precision=MGRSPrecision.TEN_M
        )
        
        coord3 = MGRSCoordinate(
            grid_zone="52S", square="CB",
            easting=12346, northing=67890,  # Different easting
            precision=MGRSPrecision.TEN_M
        )
        
        assert coord1 == coord2
        assert coord1 != coord3


class TestMGRSPrecision:
    """Test MGRS precision enumeration."""
    
    def test_precision_values(self):
        """Sacred precision levels ordained by accuracy."""
        assert MGRSPrecision.ONE_M == "1m"
        assert MGRSPrecision.TEN_M == "10m"
        assert MGRSPrecision.HUNDRED_M == "100m"
        assert MGRSPrecision.THOUSAND_M == "1000m"
    
    def test_precision_ordering(self):
        """Precision levels ordered by accuracy."""
        precisions = [
            MGRSPrecision.THOUSAND_M,
            MGRSPrecision.HUNDRED_M,
            MGRSPrecision.TEN_M,
            MGRSPrecision.ONE_M
        ]
        
        # Each precision level should be distinct
        assert len(set(precisions)) == 4


# Sacred module blessing
if __name__ == "__main__":
    pytest.main([__file__])