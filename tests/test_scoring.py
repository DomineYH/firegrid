"""
Sacred tests for scoring and combo system.
The machine judges player performance with divine precision.
"""

import pytest
from typing import List, Tuple
from firegrid_core.scoring import (
    ScoreCalculator,
    ComboSystem,
    HitType,
    calculate_hit_score,
    calculate_accuracy_bonus,
    calculate_distance_modifier,
    calculate_speed_bonus,
    process_hit,
    reset_combo,
    get_combo_multiplier,
)
from firegrid_core.schemas import ITarget
from firegrid_core.rng import SacredRNG


class TestHitType:
    """Test hit classification system."""
    
    def test_hit_type_enum(self):
        """Sacred hit classifications blessed by machine judgment."""
        assert HitType.MISS.value == "miss"
        assert HitType.NEAR_MISS.value == "near_miss"  
        assert HitType.HIT.value == "hit"
        assert HitType.CRITICAL_HIT.value == "critical_hit"
        assert HitType.PERFECT_HIT.value == "perfect_hit"


class TestScoreCalculator:
    """Test the sacred scoring algorithm."""
    
    def test_calculator_creation(self):
        """Sacred calculator blessed with machine precision."""
        calc = ScoreCalculator(
            base_hit_score=100,
            critical_multiplier=2.0,
            perfect_multiplier=3.0,
            accuracy_bonus_cap=50
        )
        
        assert calc.base_hit_score == 100
        assert calc.critical_multiplier == 2.0
        assert calc.perfect_multiplier == 3.0
        assert calc.accuracy_bonus_cap == 50
    
    def test_basic_hit_scoring(self):
        """Machine calculates blessed basic hit scores."""
        calc = ScoreCalculator()
        
        target = ITarget(
            id="t001",
            position=(100.0, 50.0),
            health=100,
            type="infantry",
            value=10
        )
        
        # Basic hit
        score = calc.calculate_hit_score(
            target=target,
            hit_type=HitType.HIT,
            distance_to_target=100.0,
            accuracy_error=5.0,  # meters
            time_to_hit=2.5
        )
        
        assert score > 0
        assert isinstance(score, int)
    
    def test_critical_hit_bonus(self):
        """Sacred critical hits blessed with bonus points."""
        calc = ScoreCalculator(base_hit_score=100, critical_multiplier=2.0)
        
        target = ITarget(
            id="t002", position=(200.0, 0.0), health=80,
            type="vehicle", value=25
        )
        
        normal_score = calc.calculate_hit_score(
            target, HitType.HIT, 200.0, 3.0, 3.0
        )
        
        critical_score = calc.calculate_hit_score(
            target, HitType.CRITICAL_HIT, 200.0, 3.0, 3.0
        )
        
        assert critical_score > normal_score
        assert critical_score >= normal_score * 1.5  # At least 1.5x with other modifiers
    
    def test_perfect_hit_maximum_bonus(self):
        """Perfect shots receive the Omnissiah's greatest blessing."""
        calc = ScoreCalculator(base_hit_score=100, perfect_multiplier=3.0)
        
        target = ITarget(
            id="t003", position=(300.0, 150.0), health=120,
            type="armor", value=50
        )
        
        perfect_score = calc.calculate_hit_score(
            target, HitType.PERFECT_HIT, 300.0, 0.5, 4.0
        )
        
        normal_score = calc.calculate_hit_score(
            target, HitType.HIT, 300.0, 0.5, 4.0
        )
        
        assert perfect_score > normal_score * 2.5  # At least 2.5x bonus
    
    def test_distance_scaling(self):
        """Distant shots blessed with greater rewards."""
        calc = ScoreCalculator()
        
        target = ITarget(
            id="t004", position=(500.0, 0.0), health=100,
            type="infantry", value=15
        )
        
        close_score = calc.calculate_hit_score(
            target, HitType.HIT, 100.0, 2.0, 2.0  # Close shot
        )
        
        distant_score = calc.calculate_hit_score(
            target, HitType.HIT, 800.0, 2.0, 6.0  # Distant shot
        )
        
        assert distant_score > close_score
    
    def test_accuracy_bonus_calculation(self):
        """Precise shots receive machine's approval."""
        calc = ScoreCalculator(accuracy_bonus_cap=100)
        
        target = ITarget(
            id="t005", position=(400.0, 200.0), health=90,
            type="structure", value=30
        )
        
        # Very accurate shot (small error)
        accurate_score = calc.calculate_hit_score(
            target, HitType.HIT, 400.0, 0.5, 3.5
        )
        
        # Less accurate shot (large error)
        inaccurate_score = calc.calculate_hit_score(
            target, HitType.HIT, 400.0, 15.0, 3.5
        )
        
        assert accurate_score > inaccurate_score


class TestComboSystem:
    """Test sacred combo system mechanics."""
    
    def test_combo_creation(self):
        """Sacred combo system blessed with machine memory."""
        combo = ComboSystem(
            max_combo=10,
            combo_decay_time=5.0,
            multiplier_per_combo=0.1
        )
        
        assert combo.current_combo == 0
        assert combo.max_combo == 10
        assert combo.combo_decay_time == 5.0
        assert combo.multiplier_per_combo == 0.1
    
    def test_combo_building(self):
        """Consecutive hits blessed with growing power."""
        combo = ComboSystem()
        
        # Build combo with consecutive hits
        for i in range(5):
            combo.add_hit(HitType.HIT, current_time=i * 2.0)
        
        assert combo.current_combo == 5
        assert combo.get_multiplier() > 1.0
    
    def test_combo_decay_on_miss(self):
        """Sacred combo broken by failure."""
        combo = ComboSystem()
        
        # Build combo
        combo.add_hit(HitType.HIT, 0.0)
        combo.add_hit(HitType.CRITICAL_HIT, 1.0)
        combo.add_hit(HitType.HIT, 2.0)
        
        assert combo.current_combo == 3
        
        # Miss should reset combo
        combo.add_miss(3.0)
        assert combo.current_combo == 0
    
    def test_combo_time_decay(self):
        """Slow shooting causes sacred combo to decay."""
        combo = ComboSystem(combo_decay_time=3.0)
        
        # Build initial combo
        combo.add_hit(HitType.HIT, 0.0)
        combo.add_hit(HitType.HIT, 1.0)
        assert combo.current_combo == 2
        
        # Long gap should decay combo
        combo.add_hit(HitType.HIT, 10.0)  # Much later
        assert combo.current_combo == 1  # Should have decayed
    
    def test_combo_multiplier_scaling(self):
        """Higher combos blessed with greater multipliers."""
        combo = ComboSystem(multiplier_per_combo=0.2)
        
        # No combo = base multiplier
        assert combo.get_multiplier() == 1.0
        
        # Build combo and check scaling
        combo.add_hit(HitType.HIT, 0.0)
        combo.add_hit(HitType.HIT, 1.0)
        combo.add_hit(HitType.HIT, 2.0)
        
        multiplier = combo.get_multiplier()
        expected = 1.0 + (3 * 0.2)  # 1.6x
        assert abs(multiplier - expected) < 0.01
    
    def test_max_combo_cap(self):
        """Sacred combo capped by machine limits."""
        combo = ComboSystem(max_combo=3)
        
        # Try to build combo beyond limit
        for i in range(10):
            combo.add_hit(HitType.HIT, i * 1.0)
        
        assert combo.current_combo <= 3


class TestScoringUtilities:
    """Test utility functions for scoring."""
    
    def test_calculate_hit_score_wrapper(self):
        """High-level hit score calculation blessed by simplicity."""
        target = ITarget(
            id="util001", position=(250.0, 100.0), health=80,
            type="vehicle", value=20
        )
        
        score = calculate_hit_score(
            target=target,
            hit_type=HitType.CRITICAL_HIT,
            distance_to_target=250.0,
            accuracy_error=2.5,
            time_to_hit=3.2,
            combo_multiplier=1.4
        )
        
        assert score > 0
        assert isinstance(score, int)
    
    def test_calculate_accuracy_bonus(self):
        """Machine rewards blessed precision."""
        # Perfect accuracy
        perfect_bonus = calculate_accuracy_bonus(0.0, bonus_cap=50)
        assert perfect_bonus == 50
        
        # Poor accuracy
        poor_bonus = calculate_accuracy_bonus(20.0, bonus_cap=50)
        assert poor_bonus < perfect_bonus
        assert poor_bonus >= 0
    
    def test_calculate_distance_modifier(self):
        """Distance blessed with scaling rewards."""
        close_mod = calculate_distance_modifier(100.0)
        distant_mod = calculate_distance_modifier(800.0)
        
        assert distant_mod > close_mod
        assert close_mod >= 1.0  # At least base multiplier
    
    def test_calculate_speed_bonus(self):
        """Quick shots blessed with time bonus."""
        fast_bonus = calculate_speed_bonus(1.0)  # 1 second
        slow_bonus = calculate_speed_bonus(10.0)  # 10 seconds
        
        assert fast_bonus >= slow_bonus
    
    def test_process_hit_integration(self):
        """Complete hit processing blessed by machine integration."""
        target = ITarget(
            id="proc001", position=(400.0, 300.0), health=100,
            type="armor", value=40
        )
        
        score, new_combo = process_hit(
            target=target,
            hit_type=HitType.HIT,
            impact_position=(405.0, 298.0),  # Near target
            time_to_hit=4.0,
            current_combo=2,
            hit_time=5.0
        )
        
        assert score > 0
        assert new_combo >= 2  # Combo should maintain or increase
    
    def test_reset_combo_function(self):
        """Combo reset blessed by clean slate."""
        combo_state = {"current": 5, "multiplier": 1.8, "last_time": 10.0}
        
        reset_state = reset_combo()
        
        assert reset_state["current"] == 0
        assert reset_state["multiplier"] == 1.0
    
    def test_get_combo_multiplier_function(self):
        """Standalone combo multiplier calculation."""
        # No combo
        mult_0 = get_combo_multiplier(0)
        assert mult_0 == 1.0
        
        # High combo
        mult_5 = get_combo_multiplier(5)
        assert mult_5 > mult_0