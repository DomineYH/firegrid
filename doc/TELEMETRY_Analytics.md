# 텔레메트리/분석

## 필수 이벤트
- `tutorial_start/end`, `wave_start/end{wave_id,result}`, `shot_fired`, `hit`, `miss`, `session_end{reason}`, `crash`
- (Beta) `ad_exposed/complete`

## 예시 페이로드
```json
{"session_id":"S1","event_type":"shot_fired",
 "payload":{"map_id":"M01","origin":[412,768],"aim":[900,520],"assist_used":true,"latency_ms":34},
 "ts":1724300000}
```

## KPI 맵핑
- Alpha: FPS, 크래시율, 튜토리얼 완료율
- Beta: D1, 평균 세션 길이, 광고 완료율
