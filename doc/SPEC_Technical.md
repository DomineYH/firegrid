# 기술 스펙(SPEC) v2.0 - FO Training System

## 1. 아키텍처 원칙
- **Python-first**: FastAPI 웹 애플리케이션, FO 시뮬레이션 로직
- **서버사이드 렌더링**: Jinja2 템플릿 + Bootstrap 5 반응형 UI
- **MGRS 좌표계**: 정밀한 군사용 좌표 시스템 구현

## 2. 모듈 구성
- `firegrid_core/mgrs.py`: MGRS 좌표계 시스템 (UTM 변환, 정밀도 제어)
- `firegrid_core/forward_observer.py`: FO 관측 및 정확도 시뮬레이션
- `firegrid_core/fire_mission.py`: 화력 요청 및 Call for Fire 시스템
- `firegrid_core/ai_fdc.py`: AI 화력지휘소 탄도 계산 엔진
- `firegrid_core/target_manager.py`: 정적 타겟 및 시나리오 관리
- `firegrid_core/fo_scoring.py`: FO 성과 평가 시스템 (정확도+효과성)
- `firegrid_core/schemas.py`: FO 전용 Pydantic 데이터 모델
- `server/`: FastAPI 웹 애플리케이션 (라우팅, 템플릿, API)

## 3. FO 훈련 워크플로
타겟 관측 → MGRS 좌표 획득 → Call for Fire → AI FDC 계산 → 탄착 관측 → 수정 절차 → Fire for Effect → 성과 평가

## 4. 성능 예산
- 페이지 로딩 < 2.5초 (P95), API 응답 < 200ms (P95)
- MGRS 변환 < 50ms (실시간), 탄도 계산 < 100ms (정확도)
- 메모리 사용 < 100MB (서버), 동시 세션 ≥ 50개

## 5. 핵심 데이터 모델(발췌)
```python
class MGRSCoordinate(BaseModel):
    grid_zone: str
    square: str
    easting: int
    northing: int
    precision: MGRSPrecision

class CallForFire(BaseModel):
    observer_id: str
    target_grid: MGRSCoordinate
    target_description: str
    method_of_engagement: str
    method_of_fire_control: str
```

## 6. 수용 기준(AC)
- ✅ **FO 시뮬레이션 시스템 완성**: MGRS, FO, Fire Mission, AI FDC 구현
- ✅ **웹 애플리케이션 완성**: FastAPI + Jinja2 + Bootstrap 5 통합
- ✅ **성과 평가 시스템**: 정확도+효과성 50:50 모델 구현
- 🔄 **다음 단계**: 테스트 코드 업데이트, 고급 시나리오 추가
- 🔄 **품질 보증**: 군사 교육 전문가 검토, 실제 절차 검증
