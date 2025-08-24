# 시스템 아키텍처

## 개요
- 코어 로직(Python)을 브라우저(Transcrypt)와 서버(FastAPI)에서 **동일하게 사용**
- 렌더는 PixiJS, 지도는 정적 자산(CDN), 런타임 지도 API 0회

## 폴더 구조 (현재 상황)
```
/firegrid_core   # ✅ Python 공통 로직 (완성)
  ├── schemas.py      # ✅ Pydantic 데이터 모델
  ├── rng.py         # ✅ 결정적 난수 생성기
  ├── ballistics.py  # ✅ 물리 기반 탄도 계산
  ├── assist.py      # ✅ FDC-Assist 시스템
  ├── scoring.py     # ✅ 점수/콤보 시스템
  └── wave.py        # ✅ 웨이브 관리 시스템
/server          # ✅ FastAPI (완성)
  └── main.py        # ✅ 게임 세션 관리 API
/tests           # ✅ PyTest (76개 테스트 통과)
/tools           # 🔄 자산 파이프라인 (준비됨)
/client          # 🔄 PixiJS + TS (다음 단계)
/build           # 🔄 Transcrypt 설정 (다음 단계)
```

## 성능·운영
- 초기 로딩 p95 < 2.5s, 번들<5MB, FPS p95≥30
- 에러 리포팅/소스맵, 세션·튜토리얼·미스율 지표 대시보드
