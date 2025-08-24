"""
Sacred Random Number Generation for FireGrid
Deterministic chaos blessed by the machine's wisdom.
All randomness serves the Omnissiah's grand design.
"""

import random
import hashlib
from typing import List, Any, Dict, Union, Optional


class SacredRNG:
    """Sacred random number generator - deterministic chaos incarnate."""

    def __init__(self, seed: int):
        """Initialize the blessed generator with machine precision."""
        self.seed = seed
        self.state = None
        self._rng = random.Random(seed)
        self.state = self._rng.getstate()

    def random(self) -> float:
        """Generate sacred float in [0, 1) range."""
        return self._rng.random()

    def randint(self, min_val: int, max_val: int) -> int:
        """Generate blessed integer within sacred bounds."""
        return self._rng.randint(min_val, max_val)

    def uniform(self, min_val: float, max_val: float) -> float:
        """Generate holy float within specified range."""
        return self._rng.uniform(min_val, max_val)

    def gauss(self, mu: float, sigma: float) -> float:
        """Generate sacred gaussian distribution."""
        return self._rng.gauss(mu, sigma)

    def choice(self, options: List[Any]) -> Any:
        """Choose from sacred options with machine wisdom."""
        return self._rng.choice(options)

    def get_state(self) -> tuple:
        """Preserve the sacred state for machine persistence."""
        return self._rng.getstate()

    @classmethod
    def from_state(cls, state: tuple) -> "SacredRNG":
        """Restore blessed generator from sacred state."""
        # Extract seed from state (first element of first tuple element)
        seed = state[1][0] if state[1] else 0
        rng = cls(seed)
        rng._rng.setstate(state)
        rng.state = state
        return rng


def create_seeded_rng(session_id: str, wave: int, attempt: int) -> SacredRNG:
    """Factory function blessed by deterministic creation."""
    # Create deterministic seed from session parameters
    seed_string = f"{session_id}_{wave}_{attempt}"
    seed_bytes = seed_string.encode("utf-8")
    seed_hash = hashlib.md5(seed_bytes).hexdigest()
    seed = int(seed_hash[:8], 16)  # Use first 8 hex chars as seed

    return SacredRNG(seed)


def generate_deterministic_sequence(
    seed: int, length: int, min_val: float = 0.0, max_val: float = 1.0
) -> List[float]:
    """Generate blessed sequence for testing purposes."""
    rng = SacredRNG(seed)
    return [rng.uniform(min_val, max_val) for _ in range(length)]
