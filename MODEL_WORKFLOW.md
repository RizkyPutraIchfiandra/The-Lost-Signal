# Model workflow for OpenCode + DeepSeek

## Expectations
A model's name does not guarantee quality. The workflow is designed to reduce mistakes and make output auditable. It cannot guarantee parity with Claude/Astra on every task.

## Recommended workflow
1. **Plan:** ask for repo inspection, requirements, task breakdown, risk analysis; no edits initially.
2. **Small change:** implement one milestone or a small cohesive feature only.
3. **Tests:** ask for unit tests of pure logic and execute checks.
4. **Review:** request a self-review against requirements and inspect diffs.
5. **Independent review:** if available, use another model for review of architecture, puzzle correctness, persistence, and bugs; do not blindly accept review suggestions.
6. **Manual playtest:** browser-game interactions and feel cannot be validated solely by unit tests.
7. **Checkpoint:** commit working milestones in Git before large changes.

## Prompt discipline
- Always require the agent to inspect relevant source files before editing.
- Ask for a plan before large changes.
- Keep scope to one task.
- Require actual commands/results.
- If the agent gets stuck, provide exact logs and ask it to diagnose before proposing a rewrite.
- Never ask it to "make everything perfect" without acceptance criteria.

## DeepSeek usage
Start with DeepSeek V4.1 Flash for the repository audit and scaffold. Evaluate its ability to follow instructions, preserve architecture, make coherent diffs, and run tests. If quality degrades on complex refactors, consider using a stronger model for that specific task if available in OpenCode. Keep the model selection flexible.

## Git checkpoints
Suggested checkpoints:
- `docs-baseline`
- `foundation-working`
- `controller-working`
- `chapter1-environment`
- `puzzle-system`
- `narrative-vertical-slice`
- `demo-ready`

Do not commit secrets, generated credentials, or copyrighted assets without appropriate rights.
