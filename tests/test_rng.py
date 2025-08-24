"""
Sacred tests for deterministic random number generation.
The machine's randomness must be reproducible for blessed gameplay.
"""

import pytest
from firegrid_core.rng import (
    SacredRNG,
    create_seeded_rng,
    generate_deterministic_sequence
)


class TestSacredRNG:
    """Test the holy random number generator."""
    
    def test_rng_creation_with_seed(self):
        """The Omnissiah blesses deterministic randomness."""
        rng = SacredRNG(seed=12345)
        
        assert rng.seed == 12345
        assert rng.state is not None
    
    def test_deterministic_generation(self):
        """Sacred sequences must be reproducible."""
        rng1 = SacredRNG(seed=42)
        rng2 = SacredRNG(seed=42)
        
        # Same seed should produce same sequence
        values1 = [rng1.random() for _ in range(10)]
        values2 = [rng2.random() for _ in range(10)]
        
        assert values1 == values2
        
        # Each value should be in [0, 1)
        for val in values1:
            assert 0.0 <= val < 1.0
    
    def test_different_seeds_different_sequences(self):
        """Different seeds blessed with unique sequences."""
        rng1 = SacredRNG(seed=111)
        rng2 = SacredRNG(seed=222)
        
        values1 = [rng1.random() for _ in range(20)]
        values2 = [rng2.random() for _ in range(20)]
        
        # Different seeds should produce different sequences
        assert values1 != values2
    
    def test_random_int_range(self):
        """Machine generates integers within sacred bounds.""" 
        rng = SacredRNG(seed=999)
        
        # Test range generation
        for _ in range(50):
            val = rng.randint(1, 10)
            assert 1 <= val <= 10
            assert isinstance(val, int)
    
    def test_random_float_range(self):
        """Blessed floats within specified bounds."""
        rng = SacredRNG(seed=777)
        
        for _ in range(50):
            val = rng.uniform(5.0, 15.0)
            assert 5.0 <= val < 15.0
            assert isinstance(val, float)
    
    def test_gaussian_distribution(self):
        """Sacred bell curve distribution."""
        rng = SacredRNG(seed=333)
        
        values = [rng.gauss(0.0, 1.0) for _ in range(100)]
        
        # Basic sanity checks for gaussian
        mean = sum(values) / len(values)
        assert -0.5 < mean < 0.5  # Should be roughly centered at 0
        
        # Should have some spread
        assert max(values) > 1.0
        assert min(values) < -1.0
    
    def test_choice_from_list(self):
        """Machine chooses from sacred options."""
        rng = SacredRNG(seed=555)
        options = ['alpha', 'beta', 'gamma', 'delta']
        
        choices = [rng.choice(options) for _ in range(20)]
        
        # All choices should be valid
        for choice in choices:
            assert choice in options
        
        # Should use multiple options (not stuck on one)
        unique_choices = set(choices)
        assert len(unique_choices) > 1


class TestRNGUtilities:
    """Test utility functions for RNG management."""
    
    def test_create_seeded_rng(self):
        """Factory function blessed by machine precision."""
        rng = create_seeded_rng("test_session", wave=1, attempt=3)
        
        assert isinstance(rng, SacredRNG)
        assert rng.seed is not None
        
        # Same parameters should create same RNG
        rng2 = create_seeded_rng("test_session", wave=1, attempt=3)
        assert rng.seed == rng2.seed
    
    def test_deterministic_sequence_generation(self):
        """Generate blessed sequences for testing."""
        sequence = generate_deterministic_sequence(
            seed=12345,
            length=5,
            min_val=0.0,
            max_val=1.0
        )
        
        assert len(sequence) == 5
        for val in sequence:
            assert 0.0 <= val <= 1.0
            
        # Same parameters should generate same sequence
        sequence2 = generate_deterministic_sequence(
            seed=12345,
            length=5, 
            min_val=0.0,
            max_val=1.0
        )
        assert sequence == sequence2
    
    def test_rng_state_serialization(self):
        """Sacred state must survive serialization."""
        rng = SacredRNG(seed=98765)
        
        # Generate some values to advance state
        [rng.random() for _ in range(5)]
        
        # Serialize and restore state
        state = rng.get_state()
        rng2 = SacredRNG.from_state(state)
        
        # Should continue from same point
        next_vals1 = [rng.random() for _ in range(3)]
        next_vals2 = [rng2.random() for _ in range(3)]
        
        assert next_vals1 == next_vals2