# THE LOST SIGNAL — OpenCode CLI Project Pack

A browser-based cinematic first-person 3D mystery puzzle game, developed with OpenCode CLI.

## Getting started
1. Extract this folder.
2. Open a terminal in this project root.
3. Start OpenCode (`opencode`).
4. Select your configured DeepSeek V4.1 Flash model.
5. Send Prompt 00 from `PROMPTS.md` before asking it to code.
6. Review its plan. Then proceed one milestone at a time.

## Project quality strategy
This pack is designed to improve output quality across models by requiring:
- explicit project instructions (`AGENTS.md`)
- small milestones and plans
- requirements and acceptance criteria
- modular architecture
- typechecking, tests, build, and browser checks
- independent code review
- no claims of test success without actual command output

No prompt guarantees Claude/Astra-level results from any model. This workflow helps reduce avoidable errors and improves consistency.

## Files
- `PROJECT_BRIEF.md`: concept, creative direction, scope
- `AGENTS.md`: persistent instructions for OpenCode
- `PROMPTS.md`: staged prompts to copy into OpenCode
- `MODEL_WORKFLOW.md`: model and quality workflow
- `docs/requirements/`: feature requirements
- `docs/architecture/`: architecture and system design
- `docs/story/`: narrative outline and story rules
- `docs/quality/`: acceptance checklist
- `opencode.json`: minimal project configuration template

## Scope guard
The MVP is Chapter 1 only: compact environment, first-person movement, interactions, three puzzles, evidence journal/connection, narrative reveal, settings, persistence, and a playable browser build. Chapters 2–4 are outlined but not built until MVP is stable.
