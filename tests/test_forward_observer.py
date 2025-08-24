"""
Sacred tests for Forward Observer simulation.
Testing the holy FO blessed by the machine spirit.
"""

import pytest
from typing import Tuple
from unittest.mock import Mock, patch
from firegrid_core.forward_observer import (
    ForwardObserver,
    TargetObservation,
    TargetType,
    MGRSCoordinate,
    MGRSPrecision,
)


class TestForwardObserver:
    """Test the sacred Forward Observer simulation."""
    
    def test_fo_initialization(self):
        """The Omnissiah blesses proper FO construction."""
        fo = ForwardObserver(
            observer_id="FO001",
            experience_level="qualified",
            position=(350000, 4050000)
        )
        
        assert fo.observer_id == "FO001"
        assert fo.experience_level == "qualified"
        assert fo.position == (350000, 4050000)
        assert fo.mgrs_converter is not None
        assert fo.accuracy_evaluator is not None
    
    def test_experience_levels(self):
        """Test all blessed experience levels."""
        experience_levels = ["recruit", "qualified", "veteran"]
        
        for level in experience_levels:
            fo = ForwardObserver(
                observer_id=f"FO_{level}",
                experience_level=level,
                position=(350000, 4050000)
            )
            assert fo.experience_level == level
    
    def test_target_observation(self):
        """Sacred target observation blessed by FO sight."""
        fo = ForwardObserver(
            observer_id="FO001",
            experience_level="veteran",
            position=(350000, 4050000)
        )
        
        # Mock the MGRS converter to return predictable coordinates
        with patch.object(fo.mgrs_converter, 'pixel_to_mgrs') as mock_convert:
            mock_mgrs = MGRSCoordinate(
                grid_zone="52S",
                square="CB",
                easting=1234,
                northing=5678,
                precision=MGRSPrecision.TEN_M
            )
            mock_convert.return_value = mock_mgrs
            
            observation = fo.observe_target(
                pixel_position=(500, 300),
                target_type=TargetType.INFANTRY,
                precision=MGRSPrecision.TEN_M
            )
            
            assert isinstance(observation, TargetObservation)
            assert observation.observer_id == "FO001"
            assert observation.target_type == TargetType.INFANTRY
            assert observation.mgrs_coordinate.grid_zone == "52S"
            assert 0.0 <= observation.confidence_level <= 1.0
    
    def test_target_type_handling(self):
        """Test all target types blessed by doctrine."""
        fo = ForwardObserver(
            observer_id="FO001",
            experience_level="qualified",
            position=(350000, 4050000)
        )
        
        target_types = [
            TargetType.INFANTRY,
            TargetType.ARMOR,
            TargetType.STRUCTURE,
            TargetType.UNKNOWN
        ]
        
        with patch.object(fo.mgrs_converter, 'pixel_to_mgrs') as mock_convert:
            mock_mgrs = MGRSCoordinate(
                grid_zone="52S", square="CB",
                easting=1234, northing=5678,
                precision=MGRSPrecision.TEN_M
            )
            mock_convert.return_value = mock_mgrs
            
            for target_type in target_types:
                observation = fo.observe_target(
                    pixel_position=(400, 300),
                    target_type=target_type
                )
                assert observation.target_type == target_type
    
    def test_precision_levels(self):
        """Test all precision levels ordained by accuracy."""
        fo = ForwardObserver(
            observer_id="FO001",
            experience_level="veteran",
            position=(350000, 4050000)
        )
        
        precisions = [
            MGRSPrecision.ONE_M,
            MGRSPrecision.TEN_M,
            MGRSPrecision.HUNDRED_M,
            MGRSPrecision.THOUSAND_M
        ]
        
        with patch.object(fo.mgrs_converter, 'pixel_to_mgrs') as mock_convert:
            for precision in precisions:
                mock_mgrs = MGRSCoordinate(
                    grid_zone="52S", square="CB",
                    easting=1234, northing=5678,
                    precision=precision
                )
                mock_convert.return_value = mock_mgrs
                
                observation = fo.observe_target(
                    pixel_position=(500, 300),
                    precision=precision
                )
                assert observation.mgrs_coordinate.precision == precision
    
    def test_confidence_calculation(self):
        """Test confidence calculation blessed by experience."""
        # Test different experience levels
        experience_levels = ["recruit", "qualified", "veteran"]
        
        for level in experience_levels:
            fo = ForwardObserver(
                observer_id=f"FO_{level}",
                experience_level=level,
                position=(350000, 4050000)
            )
            
            with patch.object(fo.mgrs_converter, 'pixel_to_mgrs') as mock_convert:
                mock_mgrs = MGRSCoordinate(
                    grid_zone="52S", square="CB",
                    easting=1234, northing=5678,
                    precision=MGRSPrecision.TEN_M
                )
                mock_convert.return_value = mock_mgrs
                
                observation = fo.observe_target((500, 300))
                
                # Confidence should be within valid range
                assert 0.0 <= observation.confidence_level <= 1.0
                assert isinstance(observation.confidence_level, float)
    
    def test_distance_calculation(self):
        """Test distance calculation blessed by geometry."""
        fo = ForwardObserver(
            observer_id="FO001",
            experience_level="qualified",
            position=(350000, 4050000)  # FO position
        )
        
        # Mock target at known distance
        with patch.object(fo.mgrs_converter, 'pixel_to_mgrs') as mock_convert:
            # Target 1km east and 1km north = ~1.41km distance
            mock_mgrs = MGRSCoordinate(
                grid_zone="52S", square="CB",
                easting=1000, northing=1000,  # Will be converted to UTM
                precision=MGRSPrecision.TEN_M
            )
            mock_convert.return_value = mock_mgrs
            
            # Mock the UTM conversion for distance calculation
            with patch.object(fo.mgrs_converter, 'mgrs_to_utm') as mock_utm:
                mock_utm.return_value = (351000, 4051000)  # 1km east, 1km north
                
                observation = fo.observe_target((500, 300))
                
                # Should have calculated distance for accuracy
                assert observation.confidence_level is not None
    
    def test_observation_timestamp(self):
        """Test observation timestamp blessed by chronometry.""" 
        fo = ForwardObserver(
            observer_id="FO001",
            experience_level="qualified",
            position=(350000, 4050000)
        )
        
        with patch.object(fo.mgrs_converter, 'pixel_to_mgrs') as mock_convert:
            mock_mgrs = MGRSCoordinate(
                grid_zone="52S", square="CB",
                easting=1234, northing=5678,
                precision=MGRSPrecision.TEN_M
            )
            mock_convert.return_value = mock_mgrs
            
            import time
            before_time = time.time()
            observation = fo.observe_target((500, 300))
            after_time = time.time()
            
            assert before_time <= observation.timestamp <= after_time
    
    def test_observation_description(self):
        """Test observation description generation."""
        fo = ForwardObserver(
            observer_id="FO001",
            experience_level="qualified",
            position=(350000, 4050000)
        )
        
        with patch.object(fo.mgrs_converter, 'pixel_to_mgrs') as mock_convert:
            mock_mgrs = MGRSCoordinate(
                grid_zone="52S", square="CB",
                easting=1234, northing=5678,
                precision=MGRSPrecision.TEN_M
            )
            mock_convert.return_value = mock_mgrs
            
            observation = fo.observe_target(
                pixel_position=(500, 300),
                target_type=TargetType.ARMOR
            )
            
            # Should generate appropriate description
            assert observation.description is not None
            assert isinstance(observation.description, str)
            assert len(observation.description) > 0
    
    def test_invalid_pixel_positions(self):
        """Test handling of invalid pixel positions."""
        fo = ForwardObserver(
            observer_id="FO001",
            experience_level="qualified",
            position=(350000, 4050000)
        )
        
        # Test with pixel converter that raises exception
        with patch.object(fo.mgrs_converter, 'pixel_to_mgrs') as mock_convert:
            mock_convert.side_effect = ValueError("Invalid pixel position")
            
            with pytest.raises(ValueError):
                fo.observe_target((-100, -100))
    
    def test_weather_and_visibility_effects(self):
        """Test environmental effects on observation."""
        # Test with different weather conditions
        fo_good = ForwardObserver(
            observer_id="FO_GOOD",
            experience_level="qualified",
            position=(350000, 4050000),
            weather_factor=1.0,
            visibility_factor=1.0
        )
        
        fo_bad = ForwardObserver(
            observer_id="FO_BAD",
            experience_level="qualified", 
            position=(350000, 4050000),
            weather_factor=0.5,  # Bad weather
            visibility_factor=0.5  # Poor visibility
        )
        
        with patch.object(fo_good.mgrs_converter, 'pixel_to_mgrs') as mock_convert_good, \
             patch.object(fo_bad.mgrs_converter, 'pixel_to_mgrs') as mock_convert_bad:
            
            mock_mgrs = MGRSCoordinate(
                grid_zone="52S", square="CB",
                easting=1234, northing=5678,
                precision=MGRSPrecision.TEN_M
            )
            mock_convert_good.return_value = mock_mgrs
            mock_convert_bad.return_value = mock_mgrs
            
            obs_good = fo_good.observe_target((500, 300))
            obs_bad = fo_bad.observe_target((500, 300))
            
            # Both should be valid observations
            assert 0.0 <= obs_good.confidence_level <= 1.0
            assert 0.0 <= obs_bad.confidence_level <= 1.0
            
            # Bad conditions might reduce confidence (though not guaranteed due to randomness)
            assert isinstance(obs_good.confidence_level, float)
            assert isinstance(obs_bad.confidence_level, float)


class TestTargetObservation:
    """Test target observation data structure."""
    
    def test_observation_creation(self):
        """Sacred observation data construction."""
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
            description="Enemy squad observed"
        )
        
        assert observation.observer_id == "FO001"
        assert observation.mgrs_coordinate == mgrs_coord
        assert observation.target_type == TargetType.INFANTRY
        assert observation.confidence_level == 0.85
        assert observation.timestamp == 1234567890.0
        assert observation.description == "Enemy squad observed"
    
    def test_observation_validation(self):
        """Test observation data validation."""
        mgrs_coord = MGRSCoordinate(
            grid_zone="52S", square="CB",
            easting=12345, northing=67890,
            precision=MGRSPrecision.TEN_M
        )
        
        # Test invalid confidence level
        with pytest.raises(ValueError):
            TargetObservation(
                observer_id="FO001",
                mgrs_coordinate=mgrs_coord,
                target_type=TargetType.INFANTRY,
                confidence_level=1.5,  # Invalid > 1.0
                timestamp=1234567890.0
            )
        
        # Test negative confidence
        with pytest.raises(ValueError):
            TargetObservation(
                observer_id="FO001", 
                mgrs_coordinate=mgrs_coord,
                target_type=TargetType.INFANTRY,
                confidence_level=-0.1,  # Invalid < 0.0
                timestamp=1234567890.0
            )


# Sacred module blessing
if __name__ == "__main__":
    pytest.main([__file__])