# API 명세 (FO Training System) - 구현 완료

## ✅ 웹 인터페이스 라우트 (server/routes/game.py)

### GET /game/
- 메인 메뉴 페이지
- 응답: main_menu.html 템플릿

### GET /game/training
- 훈련 선택 메뉴
- 응답: training_menu.html 템플릿 (시나리오 목록 포함)

### GET /game/briefing/{scenario_id}
- 시나리오 브리핑 페이지
- 응답: scenario_briefing.html 템플릿

### POST /game/start/{scenario_id}
- 훈련 시작 및 세션 생성
- 응답: game_view.html 템플릿

### GET /game/results/{session_id}
- 훈련 결과 페이지
- 응답: results.html 템플릿

## ✅ FO Training API (server/routes/api.py)

### POST /api/observe
- 타겟 관측 및 MGRS 좌표 획득
- 요청: `{ pixel_x, pixel_y, target_type, precision }`
- 응답: `{ observation: TargetObservation }`

### POST /api/fire_mission
- Call for Fire 생성
- 요청: `{ observer_id, target_observation, mission_type }`
- 응답: `{ call_for_fire: CallForFire }`

### POST /api/firing_solution
- AI FDC 화력 해결책 계산
- 요청: `{ call_for_fire, gun_position }`
- 응답: `{ firing_solution: FiringSolution }`

### POST /api/impact_analysis
- 탄착 분석 및 수정 계산
- 요청: `{ firing_solution, actual_impact }`
- 응답: `{ impact_analysis: ImpactAnalysis }`

### POST /api/score_mission
- FO 성과 평가
- 요청: `{ session_id, fire_requests, accuracy_data }`
- 응답: `{ fo_score: FOScore }`

### GET /health
- 시스템 상태 확인
- 응답: `{ status, active_sessions, machine_spirit }`

## 🔄 계획된 추가 API (Beta)

### POST /api/session/save
- 훈련 세션 저장
- 요청: `{ session_id, training_data, performance_metrics }`
- 응답: `{ saved: true, session_record_id }`

### GET /api/statistics/{user_id}
- 개인 훈련 통계
- 응답: `{ accuracy_trends, improvement_rate, recommendations }`

### POST /api/scenario/custom
- 커스텀 시나리오 생성
- 요청: `{ name, targets, objectives, difficulty }`
- 응답: `{ scenario_id, validation_status }`

## 데이터 모델
```python
TargetObservation = { mgrs_coord, target_type, confidence, timestamp }
CallForFire = { observer_id, target_grid, method_of_engagement }
FiringSolution = { azimuth, elevation, charge, time_of_flight }
ImpactAnalysis = { deviation_distance, accuracy_score, corrections }
FOScore = { accuracy_score, effectiveness_score, total_score }
```
