"""
Sacred Route Package for FireGrid FO Simulation
Blessed HTTP endpoints sanctified by the Omnissiah.
"""

from .game import router as game_router
from .api import router as api_router

__all__ = ["game_router", "api_router"]