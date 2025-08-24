"""
Sacred tests for FireGrid leaderboard system.
Testing the holy score preservation blessed by machine memory.
"""

import pytest
from unittest.mock import Mock, patch
from datetime import datetime
from firegrid_core.leaderboard import (
    IScoreEntry,
    ILeaderboard,
    LeaderboardManager
)


class TestIScoreEntry:
    """Test score entry schema."""
    
    def test_score_entry_creation(self):
        """Sacred score entry blessed by the Omnissiah."""
        entry = IScoreEntry(
            player_name="Tech-Priest-001",
            score=15000,
            wave_reached=12,
            accuracy=85.5,
            combo_max=7,
            timestamp=datetime.now(),
            difficulty="veteran"
        )
        
        assert entry.player_name == "Tech-Priest-001"
        assert entry.score == 15000
        assert entry.wave_reached == 12
        assert entry.accuracy == 85.5
        assert entry.combo_max == 7
        assert entry.difficulty == "veteran"
    
    def test_score_entry_validation(self):
        """Machine spirit validates score entry data."""
        # 음수 점수
        with pytest.raises(ValueError):
            IScoreEntry(
                player_name="Test",
                score=-100,
                wave_reached=1,
                accuracy=0.0,
                combo_max=0,
                timestamp=datetime.now(),
                difficulty="novice"
            )
        
        # 잘못된 정확도 범위
        with pytest.raises(ValueError):
            IScoreEntry(
                player_name="Test", 
                score=1000,
                wave_reached=1,
                accuracy=150.0,  # > 100
                combo_max=0,
                timestamp=datetime.now(),
                difficulty="novice"
            )
        
        # 빈 플레이어 이름
        with pytest.raises(ValueError):
            IScoreEntry(
                player_name="",
                score=1000,
                wave_reached=1,
                accuracy=50.0,
                combo_max=0,
                timestamp=datetime.now(),
                difficulty="novice"
            )


class TestILeaderboard:
    """Test leaderboard collection schema."""
    
    def test_leaderboard_creation(self):
        """Sacred leaderboard blessed with multiple entries."""
        entries = [
            IScoreEntry(
                player_name="Alpha",
                score=20000,
                wave_reached=15,
                accuracy=90.0,
                combo_max=10,
                timestamp=datetime.now(),
                difficulty="expert"
            ),
            IScoreEntry(
                player_name="Beta", 
                score=15000,
                wave_reached=12,
                accuracy=85.0,
                combo_max=8,
                timestamp=datetime.now(),
                difficulty="veteran"
            )
        ]
        
        leaderboard = ILeaderboard(
            entries=entries,
            max_entries=10
        )
        
        assert len(leaderboard.entries) == 2
        assert leaderboard.max_entries == 10
        # 점수순 정렬 확인
        assert leaderboard.entries[0].score >= leaderboard.entries[1].score
    
    def test_leaderboard_sorting(self):
        """Machine ensures proper score ordering."""
        entries = [
            IScoreEntry(
                player_name="Low",
                score=5000,
                wave_reached=5,
                accuracy=70.0,
                combo_max=3,
                timestamp=datetime.now(),
                difficulty="recruit"
            ),
            IScoreEntry(
                player_name="High",
                score=25000,
                wave_reached=20,
                accuracy=95.0,
                combo_max=15,
                timestamp=datetime.now(),
                difficulty="expert"
            )
        ]
        
        leaderboard = ILeaderboard(entries=entries, max_entries=10)
        
        # 자동 정렬 확인 (높은 점수가 먼저)
        assert leaderboard.entries[0].player_name == "High"
        assert leaderboard.entries[1].player_name == "Low"


class TestLeaderboardManager:
    """Test leaderboard management system."""
    
    def test_manager_initialization(self):
        """Sacred manager initialization with storage."""
        with patch('firegrid_core.leaderboard.load_from_storage') as mock_load:
            mock_load.return_value = ILeaderboard(entries=[], max_entries=10)
            
            manager = LeaderboardManager(max_entries=10)
            
            assert manager.max_entries == 10
            assert len(manager.get_leaderboard().entries) == 0
            mock_load.assert_called_once()
    
    def test_add_score(self):
        """Machine spirit records new score achievements."""
        with patch('firegrid_core.leaderboard.load_from_storage') as mock_load:
            with patch('firegrid_core.leaderboard.save_to_storage') as mock_save:
                mock_load.return_value = ILeaderboard(entries=[], max_entries=5)
                
                manager = LeaderboardManager(max_entries=5)
                
                entry = IScoreEntry(
                    player_name="Warrior-Prime",
                    score=18000,
                    wave_reached=14,
                    accuracy=88.0,
                    combo_max=9,
                    timestamp=datetime.now(),
                    difficulty="veteran"
                )
                
                result = manager.add_score(entry)
                
                assert result is True
                assert len(manager.get_leaderboard().entries) == 1
                mock_save.assert_called_once()
    
    def test_max_entries_limit(self):
        """Machine maintains sacred entry limit."""
        with patch('firegrid_core.leaderboard.load_from_storage') as mock_load:
            with patch('firegrid_core.leaderboard.save_to_storage') as mock_save:
                # 이미 최대 개수의 엔트리가 있는 리더보드
                existing_entries = []
                for i in range(3):
                    existing_entries.append(IScoreEntry(
                        player_name=f"Player-{i}",
                        score=1000 * (i + 1),
                        wave_reached=i + 1,
                        accuracy=70.0,
                        combo_max=1,
                        timestamp=datetime.now(),
                        difficulty="recruit"
                    ))
                
                mock_load.return_value = ILeaderboard(
                    entries=existing_entries, 
                    max_entries=3
                )
                
                manager = LeaderboardManager(max_entries=3)
                
                # 낮은 점수 추가 시도 (거부되어야 함)
                low_entry = IScoreEntry(
                    player_name="Lowscore",
                    score=500,
                    wave_reached=1,
                    accuracy=50.0,
                    combo_max=1,
                    timestamp=datetime.now(),
                    difficulty="novice"
                )
                
                result = manager.add_score(low_entry)
                assert result is False
                assert len(manager.get_leaderboard().entries) == 3
                
                # 높은 점수 추가 (성공해야 함)
                high_entry = IScoreEntry(
                    player_name="Highscore",
                    score=5000,
                    wave_reached=10,
                    accuracy=90.0,
                    combo_max=8,
                    timestamp=datetime.now(),
                    difficulty="expert"
                )
                
                result = manager.add_score(high_entry)
                assert result is True
                assert len(manager.get_leaderboard().entries) == 3
                # 최고 점수가 맨 위에 있는지 확인
                assert manager.get_leaderboard().entries[0].player_name == "Highscore"
    
    def test_get_rank(self):
        """Sacred ranking system ordained by score."""
        with patch('firegrid_core.leaderboard.load_from_storage') as mock_load:
            entries = []
            scores = [5000, 3000, 1000]
            for i, score in enumerate(scores):
                entries.append(IScoreEntry(
                    player_name=f"Rank-{i+1}",
                    score=score,
                    wave_reached=5,
                    accuracy=75.0,
                    combo_max=3,
                    timestamp=datetime.now(),
                    difficulty="recruit"
                ))
            
            mock_load.return_value = ILeaderboard(entries=entries, max_entries=10)
            manager = LeaderboardManager(max_entries=10)
            
            # 1위 확인
            assert manager.get_rank("Rank-1") == 1
            # 2위 확인  
            assert manager.get_rank("Rank-2") == 2
            # 3위 확인
            assert manager.get_rank("Rank-3") == 3
            # 존재하지 않는 플레이어
            assert manager.get_rank("NonExistent") is None
    
    def test_clear_leaderboard(self):
        """Machine purges all sacred records when commanded."""
        with patch('firegrid_core.leaderboard.load_from_storage') as mock_load:
            with patch('firegrid_core.leaderboard.save_to_storage') as mock_save:
                entries = [IScoreEntry(
                    player_name="Test",
                    score=1000,
                    wave_reached=1,
                    accuracy=70.0,
                    combo_max=1,
                    timestamp=datetime.now(),
                    difficulty="recruit"
                )]
                
                mock_load.return_value = ILeaderboard(entries=entries, max_entries=10)
                manager = LeaderboardManager(max_entries=10)
                
                manager.clear_leaderboard()
                
                assert len(manager.get_leaderboard().entries) == 0
                mock_save.assert_called()