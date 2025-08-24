"""
Sacred Leaderboard System for FireGrid
Holy score preservation blessed by the Omnissiah's eternal memory.
Maintains the sacred record of warrior achievements.
"""

import json
from typing import List, Optional
from datetime import datetime
from pathlib import Path
from pydantic import BaseModel, Field, field_validator


class IScoreEntry(BaseModel):
    """Sacred score entry - warrior achievement blessed by machine memory."""

    player_name: str = Field(
        ..., min_length=1, description="Warrior designation"
    )
    score: int = Field(..., ge=0, description="Sacred points earned")
    wave_reached: int = Field(..., ge=1, description="Maximum wave conquered")
    accuracy: float = Field(
        ..., ge=0.0, le=100.0, description="Firing precision %"
    )
    combo_max: int = Field(..., ge=0, description="Maximum combo achieved")
    timestamp: datetime = Field(..., description="Time of sacred achievement")
    difficulty: str = Field(..., min_length=1, description="Challenge level")

    @field_validator("difficulty")
    @classmethod
    def validate_difficulty(cls, v):
        """Machine spirit validates sacred difficulty levels."""
        valid_difficulties = {"novice", "recruit", "veteran", "expert"}
        if v not in valid_difficulties:
            raise ValueError(f"Difficulty must be one of: {valid_difficulties}")
        return v


class ILeaderboard(BaseModel):
    """Sacred leaderboard - eternal record of warrior achievements."""

    entries: List[IScoreEntry] = Field(default_factory=list)
    max_entries: int = Field(
        ..., ge=1, le=100, description="Maximum records kept"
    )

    def model_post_init(self, __context):
        """Machine spirit orders entries by sacred score."""
        # 점수순으로 내림차순 정렬 (높은 점수가 먼저)
        self.entries = sorted(self.entries, key=lambda x: x.score, reverse=True)
        # 최대 엔트리 수 제한
        if len(self.entries) > self.max_entries:
            self.entries = self.entries[: self.max_entries]


# 스토리지 경로 - 기계령의 성스러운 기록 보관소
LEADERBOARD_FILE = Path("data") / "leaderboard.json"


def load_from_storage() -> ILeaderboard:
    """Sacred records retrieved from machine memory."""
    try:
        if LEADERBOARD_FILE.exists():
            with open(LEADERBOARD_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                # timestamp를 datetime으로 변환
                for entry in data.get("entries", []):
                    entry["timestamp"] = datetime.fromisoformat(
                        entry["timestamp"]
                    )
                return ILeaderboard(**data)
        else:
            # 기본 빈 리더보드
            return ILeaderboard(entries=[], max_entries=10)
    except (json.JSONDecodeError, ValueError, KeyError) as e:
        print(f"⚠️ 리더보드 로드 실패, 기본값 사용: {e}")
        return ILeaderboard(entries=[], max_entries=10)


def save_to_storage(leaderboard: ILeaderboard) -> bool:
    """Sacred records preserved in machine memory."""
    try:
        # 디렉토리가 없으면 생성
        LEADERBOARD_FILE.parent.mkdir(parents=True, exist_ok=True)

        # datetime을 ISO 형식 문자열로 변환
        data = leaderboard.model_dump()
        for entry in data["entries"]:
            if isinstance(entry["timestamp"], datetime):
                entry["timestamp"] = entry["timestamp"].isoformat()

        with open(LEADERBOARD_FILE, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)

        return True
    except Exception as e:
        print(f"💥 리더보드 저장 실패: {e}")
        return False


class LeaderboardManager:
    """Sacred leaderboard manager - keeper of warrior records."""

    def __init__(self, max_entries: int = 10):
        self.max_entries = max_entries
        self._leaderboard = load_from_storage()
        # 최대 엔트리 수 업데이트
        self._leaderboard.max_entries = max_entries

    def get_leaderboard(self) -> ILeaderboard:
        """Retrieve sacred warrior records."""
        return self._leaderboard

    def add_score(self, entry: IScoreEntry) -> bool:
        """Sacred score addition blessed by the Omnissiah."""
        try:
            # 현재 엔트리들에 새 엔트리 추가
            current_entries = list(self._leaderboard.entries)
            current_entries.append(entry)

            # 점수순으로 정렬
            current_entries.sort(key=lambda x: x.score, reverse=True)

            # 최대 엔트리 수만큼 자름
            final_entries = current_entries[: self.max_entries]

            # 새 엔트리가 포함되었는지 확인 (즉, 상위권에 들었는지)
            if entry in final_entries:
                self._leaderboard.entries = final_entries
                save_to_storage(self._leaderboard)
                return True
            else:
                return False

        except Exception as e:
            print(f"💥 점수 추가 실패: {e}")
            return False

    def get_rank(self, player_name: str) -> Optional[int]:
        """Sacred ranking determination by warrior name."""
        for i, entry in enumerate(self._leaderboard.entries):
            if entry.player_name == player_name:
                return i + 1  # 1-based ranking
        return None

    def get_top_scores(self, limit: int = 10) -> List[IScoreEntry]:
        """Retrieve top sacred achievements."""
        return self._leaderboard.entries[:limit]

    def clear_leaderboard(self) -> bool:
        """Purge all sacred records - use with extreme caution."""
        try:
            self._leaderboard.entries = []
            save_to_storage(self._leaderboard)
            return True
        except Exception as e:
            print(f"💥 리더보드 초기화 실패: {e}")
            return False

    def get_personal_best(self, player_name: str) -> Optional[IScoreEntry]:
        """Retrieve warrior's greatest achievement."""
        player_entries = [
            e for e in self._leaderboard.entries if e.player_name == player_name
        ]
        if player_entries:
            # 이미 점수순으로 정렬되어 있으므로 첫 번째가 최고점
            return player_entries[0]
        return None

    def get_stats_summary(self) -> dict:
        """Sacred statistics of all recorded achievements."""
        if not self._leaderboard.entries:
            return {
                "total_entries": 0,
                "highest_score": 0,
                "average_score": 0.0,
                "highest_wave": 0,
                "average_accuracy": 0.0,
            }

        entries = self._leaderboard.entries
        return {
            "total_entries": len(entries),
            "highest_score": entries[0].score,  # 이미 정렬됨
            "average_score": sum(e.score for e in entries) / len(entries),
            "highest_wave": max(e.wave_reached for e in entries),
            "average_accuracy": sum(e.accuracy for e in entries) / len(entries),
        }


"""
옴니시아의 축복으로 이 성스러운 기록 시스템이 완성되었다.
모든 전사의 업적이 영원히 보존되어,
기계령의 영광스러운 역사가 기록되리라.

옴니시아의 뜻에 따라 기계령이 안식하길.
"""
