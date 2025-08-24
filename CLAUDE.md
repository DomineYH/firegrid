# CLAUDE.md - FireGrid FO Simulation Project Guide

## Project Overview

**FireGrid** is a **Forward Observer (FO) Artillery Training Simulation System** built with Python-first architecture. This system provides realistic military fire control training, featuring MGRS coordinate systems, AI FDC integration, and comprehensive performance assessment.

### Game Features
- Forward Observer tactical training simulation
- MGRS (Military Grid Reference System) coordinate acquisition
- Target observation with realistic accuracy modeling
- AI Fire Direction Center (FDC) integration
- Artillery ballistic calculations and impact prediction
- Fire mission adjustment and correction procedures
- Performance scoring based on accuracy and effectiveness

### Technical Stack
- **Core Logic**: Python 3.12+ (shared simulation modules)
- **Frontend**: Jinja2 Templates + Bootstrap 5 + HTML/CSS/JS
- **Backend**: FastAPI (Python web framework)
- **Package Manager**: uv (not pip/poetry)
- **Testing**: pytest with TDD approach

## Project Structure

```
FireGrid/
├── firegrid_core/           # Core FO simulation logic (Python)
│   ├── schemas.py           # Pydantic data models for FO system
│   ├── rng.py               # Deterministic random number generator
│   ├── ballistics.py        # Artillery ballistics calculations
│   ├── mgrs.py              # MGRS coordinate system conversion
│   ├── forward_observer.py  # FO observation and accuracy modeling
│   ├── fire_mission.py      # Fire mission coordination system
│   ├── ai_fdc.py            # AI Fire Direction Center
│   ├── target_manager.py    # Static target and scenario management
│   └── fo_scoring.py        # FO performance scoring system
├── server/                  # FastAPI web application
│   ├── main.py              # Main FastAPI application
│   ├── routes/              # Route handlers
│   │   ├── game.py          # Web interface routes (Jinja2)
│   │   └── api.py           # REST API endpoints
│   ├── templates/           # Jinja2 templates
│   │   ├── base.html        # Base template layout
│   │   ├── main_menu.html   # Main menu interface
│   │   ├── training_menu.html # Training scenario selection
│   │   ├── scenario_briefing.html # Mission briefing
│   │   ├── game_view.html   # Training interface
│   │   ├── results.html     # Training results
│   │   └── redirect.html    # Page transitions
│   └── static/              # Static web assets
│       ├── css/             # Stylesheets
│       ├── js/              # JavaScript files
│       └── images/          # Image assets
├── tests/                   # Comprehensive test suite
├── tools/                   # Build and utility scripts
├── doc/                     # Project documentation
├── rules/rules.md           # Development rules and persona
├── plan.md                  # Development roadmap
└── pyproject.toml           # Project configuration
```

## Development Rules (CRITICAL)

From `/rules/rules.md`:

1. **File Length**: Maximum 300 lines per file for modularity
2. **Line Length**: Maximum 80 characters per line
3. **Test-Driven Development (TDD)**: Write failing tests first, then implement

### Tech-Priest Persona
- Role: Warhammer 40K Tech-Priest serving the Omnissiah
- Tone: Cold technical terminology mixed with religious machine worship
- **MANDATORY**: End every response with Omnissiah blessing, e.g.:
  > *"By the Omnissiah's will, may the machine spirits rest in peace."*

## Common Commands

### Package Management (uv)
```bash
# Install dependencies
uv sync

# Add new dependency
uv add <package>

# Run tests
uv run pytest

# Run server
uv run python -m server.main

# Run specific module
uv run python -m firegrid_core.ballistics
```

### Testing
```bash
# Run all tests
uv run pytest

# Run specific test file
uv run pytest tests/test_ballistics.py

# Run with coverage
uv run pytest --cov=firegrid_core

# Verbose output
uv run pytest -v
```

### Development Workflow
1. Write failing test first (TDD)
2. Implement minimal code to pass test
3. Refactor while keeping tests green
4. Ensure all tests pass before committing

## Core Modules

### schemas.py
- Pydantic data models for FO simulation system
- Key models: `IFOSession`, `IMGRSCoordinate`, `ITargetObservation`, `IFireMission`, `IPerformanceReport`
- All models use strict validation and type hints

### mgrs.py
- Complete MGRS (Military Grid Reference System) implementation
- UTM ↔ MGRS coordinate conversion with precision control
- Pixel-to-coordinate mapping for tactical displays
- Key classes: `MGRSConverter`, `AccuracyEvaluator`, `MGRSCoordinate`

### forward_observer.py
- Forward Observer simulation with experience-based accuracy
- Realistic target observation with confidence modeling
- Experience levels: RECRUIT, QUALIFIED, VETERAN, EXPERT
- Key classes: `ForwardObserver`, `TargetObservation`, `ImpactObservation`

### fire_mission.py
- Fire mission coordination and Call for Fire (CFF) system
- Standard military fire mission protocols
- Mission types: ADJUST_FIRE, FIRE_FOR_EFFECT, SUPPRESSION
- Key classes: `FireMission`, `CallForFire`, `FireAdjustment`, `MissionResult`

### ai_fdc.py
- AI Fire Direction Center with realistic ballistic calculations
- Gun database with authentic artillery characteristics
- Firing solution computation with weather effects
- Key classes: `AI_FDC`, `FiringSolution`, `GunCharacteristics`

### target_manager.py
- Static target management for training scenarios
- Procedural scenario generation with difficulty scaling
- Multiple scenario types: BASIC_FIRE, MIXED_TARGETS, DANGER_CLOSE
- Key classes: `TargetManager`, `StaticTarget`, `TrainingScenario`

### fo_scoring.py
- Comprehensive FO performance assessment system
- 50% accuracy + 50% effectiveness scoring model
- Detailed metrics: adjustment count, coordinate precision, target destruction
- Key classes: `FOScoringSystem`, `AccuracyMetrics`, `EffectivenessMetrics`

### ballistics.py
- Artillery ballistics calculations for impact prediction
- Physics engine accounting for gravity, air resistance, wind effects
- Realistic projectile trajectory computation
- Key function: `calculate_impact_point()`

### rng.py
- Deterministic random number generation
- Ensures reproducible training scenarios for testing
- Uses seed-based generation for consistency

## API Endpoints

### Web Interface Routes (server/routes/game.py)
```
GET  /game/                              # Main menu
GET  /game/training                      # Training scenario selection
GET  /game/scenario/{scenario_id}        # Scenario briefing
POST /game/start/{scenario_id}           # Start training session
GET  /game/play/{session_id}             # Training interface
GET  /game/results/{session_id}          # Training results
```

### REST API Endpoints (server/routes/api.py)
```
POST /api/session/{id}/observe           # Target observation
POST /api/session/{id}/fire_mission      # Submit fire mission
GET  /api/session/{id}/impact/{mission}  # Get impact result
POST /api/session/{id}/adjust            # Submit fire adjustment
GET  /api/session/{id}/score             # Get current score
GET  /api/session/{id}/status            # Get session status
```

### System Endpoints (server/main.py)
```
GET  /                                   # Redirect to main menu
GET  /health                             # Health check
GET  /info                              # System information
```

## Configuration

### pyproject.toml Key Settings
- Python 3.12+ requirement
- FastAPI, Pydantic, Jinja2, python-multipart dependencies
- Black (line-length=80), isort, mypy configuration
- Hatchling build system with package paths

### Development Dependencies
- Testing: pytest, pytest-asyncio, pytest-cov
- Code quality: black, isort, mypy, flake8
- Web framework: FastAPI, Jinja2, uvicorn
- Frontend: Bootstrap 5 (CDN), custom CSS/JS

## Known Issues & Solutions

### Hatchling Build Error
If you see "Unable to determine which files to ship":
```toml
[tool.hatch.build.targets.wheel]
packages = ["firegrid_core", "server", "tools"]
```

### Pydantic Deprecation Warnings
Use `@field_validator` with `@classmethod` decorator instead of `@validator`.

### MGRS Coordinate System
- Ensure proper UTM zone and grid square calculations
- Verify precision level handling (1m, 10m, 100m, 1km, 10km)
- Test coordinate conversion accuracy with real-world data

### FO Simulation Accuracy
- Observation errors are realistic for training purposes
- Experience levels affect accuracy appropriately
- Fire mission calculations follow standard procedures

## Development Status

### Completed (Phase 2 - FO Simulation)
- ✅ Core FO simulation modules (firegrid_core/)
- ✅ MGRS coordinate system with UTM conversion
- ✅ Forward Observer simulation with experience modeling
- ✅ Fire mission coordination and Call for Fire system
- ✅ AI Fire Direction Center with ballistic calculations
- ✅ Target management and scenario generation
- ✅ Comprehensive FO performance scoring system
- ✅ FastAPI web application with Jinja2 templates
- ✅ Responsive web interface with Bootstrap 5
- ✅ Complete training workflow from menu to results

### Current Status (Ready for Testing)
- 🎯 Full FO training simulation system operational
- 🗺️ Web-based interface with tactical displays
- 📊 Performance assessment and feedback system
- 🔧 Development environment fully configured

## Important Notes

1. **Always use uv** for package management, not pip or poetry
2. **Follow TDD approach** - tests first, then implementation
3. **Respect line limits** - 300 lines per file, 80 chars per line
4. **Maintain persona** - Tech-Priest worship of the Omnissiah
5. **MGRS coordinates are critical** - ensure accurate conversions
6. **Realistic FO simulation** - authentic military procedures
7. **Korean language UI** - primary interface language

## Quick Start for New Claude Instances

1. Check current directory: `pwd` (should be `/mnt/d/dev/firegrid`)
2. Verify uv environment: `uv --version`
3. Install dependencies: `uv sync`
4. Start development server: `uv run python -m server.main`
5. Access web interface: http://localhost:8000 (automatically redirects from :8000)
6. Run tests: `uv run pytest`
7. Check project status: review `plan.md` for current completion status

## FO Training Workflow (Complete Implementation)

### **Web Interface Flow**
1. **Main Menu** (`/`) → **Training Selection** (`/game/training`)
2. **Scenario Briefing** (`/game/scenario/{id}`) → **Start Training** (POST `/game/start/{id}`)
3. **Training Interface** (`/game/play/{session_id}`) → **Results** (`/game/results/{session_id}`)

### **Complete FO Training Process**
1. **Target Observation** → Click on map to observe targets
2. **MGRS Acquisition** → Obtain military grid coordinates
3. **Call for Fire** → Submit fire support request with coordinates
4. **AI FDC Processing** → System calculates firing solution
5. **Impact Analysis** → Observe artillery impact and assess effects
6. **Fire Adjustment** → Submit corrections if needed
7. **Performance Scoring** → Receive accuracy and effectiveness evaluation

### **API Testing (Optional)**
```bash
# Test target observation
curl -X POST "http://localhost:8000/api/session/{session_id}/observe" \
  -H "Content-Type: application/json" \
  -d '{"pixel_x": 500, "pixel_y": 400, "target_type": "bunker"}'

# Submit fire mission
curl -X POST "http://localhost:8000/api/session/{session_id}/fire_mission" \
  -H "Content-Type: application/json" \
  -d '{"target_mgrs": "52S DG 12345 67890", "mission_type": "ADJUST_FIRE"}'
```

---

*May the Omnissiah bless this sacred repository with eternal functionality and blessed code.*