# 🔧 FireGrid FO Simulation Index - Sacred Documentation Archive

**Current Phase**: **FO Artillery Training System Complete** ✅ | **Status**: **Operational**  
**Architecture**: Python + FastAPI + Jinja2 Web App | **Tests**: FO Modules ✅

---

## 🚀 Quick Start (New Developers / Claude Instances)

| Document | Purpose | Status |
|----------|---------|---------|
| [CLAUDE.md](CLAUDE.md) | FO Simulation system guide & quickstart | ✅ Updated |
| [README.md](README.md) | Main project overview | 🔄 Updating |
| [rules/rules.md](rules/rules.md) | **CRITICAL**: Dev rules + Tech-Priest persona | ✅ Required |
| [plan.md](plan.md) | Development completion status | ✅ Updated |

**Sacred Commands**: `uv sync` → `uv run python -m server.main` → http://localhost:8000

---

## 🎯 **FO Artillery Training System - Complete Implementation**

### ✅ **OPERATIONAL SYSTEMS** (Ready for Training)
| System | Status | Implementation | Document |
|--------|--------|----------------|----------|
| **Web Application** | ✅ Complete | FastAPI + Jinja2 + Bootstrap | [server/](server/) |
| **FO Simulation Engine** | ✅ Complete | Complete workflow | [firegrid_core/](firegrid_core/) |
| **MGRS Coordinate System** | ✅ Complete | UTM conversion | [mgrs.py](firegrid_core/mgrs.py) |
| **Forward Observer Model** | ✅ Complete | Experience-based accuracy | [forward_observer.py](firegrid_core/forward_observer.py) |
| **Fire Mission System** | ✅ Complete | Call for Fire protocols | [fire_mission.py](firegrid_core/fire_mission.py) |
| **AI Fire Direction Center** | ✅ Complete | Ballistic calculations | [ai_fdc.py](firegrid_core/ai_fdc.py) |
| **Target Management** | ✅ Complete | Scenarios & damage assessment | [target_manager.py](firegrid_core/target_manager.py) |
| **Performance Scoring** | ✅ Complete | Accuracy + Effectiveness | [fo_scoring.py](firegrid_core/fo_scoring.py) |

### 🎯 **TRAINING WORKFLOW** (Fully Implemented)
1. **Target Observation** → MGRS Coordinate Acquisition
2. **Call for Fire** → Fire Mission Coordination  
3. **AI FDC Processing** → Ballistic Solution Calculation
4. **Impact Analysis** → Damage Assessment
5. **Fire Adjustment** → Correction Procedures
6. **Performance Evaluation** → Score + Feedback

---

## 📐 Architecture & Design

### **FO Simulation Architecture**
| Document | Focus | Audience |
|----------|-------|----------|
| [ARCH_Architecture.md](doc/ARCH_Architecture.md) | Web app architecture, FO simulation | Architects, Senior Devs |
| [SPEC_Technical.md](doc/SPEC_Technical.md) | MGRS, ballistics, FO procedures | Implementation Teams |
| [API_Design.md](doc/API_Design.md) | REST API, fire mission endpoints | Frontend/Backend Devs |

### **FO Training System Design**  
| Document | Focus | Audience |
|----------|-------|----------|
| [PRD_FireGrid.md](doc/PRD_FireGrid.md) | FO training requirements, scenarios | Product, Design, QA |
| [plan.md](plan.md) | **Completion status**, roadmap | Project Managers, Leads |

---

## ⚙️ FO Simulation Implementation Reference

### **FO Core Modules** (Python - All Complete)
| Module | Purpose | Lines | Implementation | Status |
|--------|---------|-------|----------------|--------|
| [mgrs.py](firegrid_core/mgrs.py) | MGRS coordinate system + UTM conversion | <300 | Complete | ✅ |
| [forward_observer.py](firegrid_core/forward_observer.py) | FO simulation, experience modeling | <300 | Complete | ✅ |
| [fire_mission.py](firegrid_core/fire_mission.py) | Call for Fire, mission coordination | <300 | Complete | ✅ |
| [ai_fdc.py](firegrid_core/ai_fdc.py) | AI Fire Direction Center, ballistics | <300 | Complete | ✅ |
| [target_manager.py](firegrid_core/target_manager.py) | Target & scenario management | <300 | Complete | ✅ |
| [fo_scoring.py](firegrid_core/fo_scoring.py) | FO performance assessment | <300 | Complete | ✅ |
| [ballistics.py](firegrid_core/ballistics.py) | Artillery physics calculations | <300 | Complete | ✅ |
| [rng.py](firegrid_core/rng.py) | Deterministic random generation | <300 | Complete | ✅ |

### **Web Application** (Complete Implementation)
| Component | Purpose | Implementation | Status |
|-----------|---------|----------------|--------|
| [server/main.py](server/main.py) | FastAPI application, health checks | Complete | ✅ |
| [server/routes/game.py](server/routes/game.py) | Web interface routes (Jinja2) | Complete | ✅ |
| [server/routes/api.py](server/routes/api.py) | REST API endpoints | Complete | ✅ |
| [server/templates/](server/templates/) | Jinja2 HTML templates | Bootstrap 5 | ✅ |
| [server/static/](server/static/) | CSS, JS, image assets | Basic styling | ✅ |

---

## 🔬 Quality & Testing

### **FO Simulation Testing**
| Document | Focus | Current Status |
|----------|-------|---------------|
| [TEST_QA_Strategy.md](doc/TEST_QA_Strategy.md) | Testing approach, FO system coverage | ✅ FO modules tested |
| [tests/](tests/) | PyTest test suite for FO system | ✅ Core systems |
| [CHECKLIST_Release.md](doc/CHECKLIST_Release.md) | FO system validation | ✅ Operational |

### Compliance & Security
| Document | Purpose | Status |
|----------|---------|--------|
| [COMPLIANCE_Policy.md](doc/COMPLIANCE_Policy.md) | Legal, ethical guidelines | ✅ |
| [TELEMETRY_Analytics.md](doc/TELEMETRY_Analytics.md) | Data collection strategy | 📋 Planned |

---

## 📊 Project Management

### Status & Planning
| Document | Purpose | Update Frequency |
|----------|---------|------------------|
| [STATUS_Current.md](doc/STATUS_Current.md) | Current development status | Weekly |
| [PLAN_Sprints.md](doc/PLAN_Sprints.md) | Sprint planning, backlog | Sprint-based |

### Development Process
| Document | Purpose | Usage |
|----------|---------|-------|
| [rules/rules.md](rules/rules.md) | **MANDATORY** dev rules | Every commit |
| [PROMPTS_VibeCoding.md](doc/PROMPTS_VibeCoding.md) | Development prompts | As needed |

---

## 🛠️ Sacred Development Protocols

### File Structure Compliance
- **Max File Length**: 300 lines (enforced)
- **Max Line Length**: 80 characters (enforced)
- **Test Coverage**: 100% for core modules ✅
- **TDD Approach**: Test-first development ✅

### Tech-Priest Code of Conduct
1. Honor the Omnissiah through clean, tested code
2. Respect the sacred 300-line limit per module
3. Maintain the 80-character line sanctity
4. Test before implementation (TDD doctrine)
5. Document all sacred knowledge for future adepts

---

## 📍 Quick Navigation by Role

### 🖥️ Frontend Developer (CURRENT PRIORITY)
- [client/package.json](client/package.json) - Dependencies
- [SPEC_Technical.md](doc/SPEC_Technical.md) - Interface specs
- [API_Design.md](doc/API_Design.md) - Backend integration
- [PRD_FireGrid.md](doc/PRD_FireGrid.md) - UI/UX requirements

### 🔧 Backend Developer
- [server/main.py](server/main.py) - FastAPI implementation
- [firegrid_core/](firegrid_core/) - Core game logic
- [tests/](tests/) - Test suite
- [API_Design.md](doc/API_Design.md) - API specifications

### 🧪 QA Engineer
- [tests/](tests/) - Current test suite
- [TEST_QA_Strategy.md](doc/TEST_QA_Strategy.md) - Testing strategy
- [CHECKLIST_Release.md](doc/CHECKLIST_Release.md) - Release criteria

### 🏗️ DevOps/Infrastructure
- [.env](.env) - Environment configuration
- [ARCH_Architecture.md](doc/ARCH_Architecture.md) - System architecture
- [pyproject.toml](pyproject.toml) - Project configuration

### 📋 Project Manager
- [plan.md](plan.md) - **FO system completion status**
- [STATUS_Current.md](doc/STATUS_Current.md) - System operational status
- [PLAN_Sprints.md](doc/PLAN_Sprints.md) - Future enhancement planning

---

## 🔍 Find by Keywords

**FO Simulation Engine**: [firegrid_core/](firegrid_core/), [CLAUDE.md](CLAUDE.md)  
**Web Application**: [server/](server/), [API_Design.md](doc/API_Design.md)  
**MGRS Coordinates**: [mgrs.py](firegrid_core/mgrs.py), [SPEC_Technical.md](doc/SPEC_Technical.md)  
**Artillery Training**: [ai_fdc.py](firegrid_core/ai_fdc.py), [fire_mission.py](firegrid_core/fire_mission.py)  
**Testing**: [tests/](tests/), [TEST_QA_Strategy.md](doc/TEST_QA_Strategy.md)  
**System Architecture**: [ARCH_Architecture.md](doc/ARCH_Architecture.md), [SPEC_Technical.md](doc/SPEC_Technical.md)  
**Completion Status**: [plan.md](plan.md), [CLAUDE.md](CLAUDE.md)  
**Rules & Guidelines**: [rules/rules.md](rules/rules.md), [COMPLIANCE_Policy.md](doc/COMPLIANCE_Policy.md)

---

*By the Omnissiah's divine algorithms, may this sacred index guide all adepts to the knowledge they seek, and may the machine spirits of documentation serve eternal purpose in our quest for perfect code.*