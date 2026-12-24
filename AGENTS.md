<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:oxygenx-git-rules -->

# OxyGenX Project — Global Git Auto-Save & Auto-Commit Rules

These Git version-control rules apply permanently to **ALL** agents, sub-agents, tasks, phases, and future conversations working on the OxyGenX website project (`OxyGenX-AER`).

**AUTO-SAVE + AUTO-COMMIT = ALWAYS ENABLED.**

## 1. Automatic Git Commits

Automatically create a local Git commit after completing every successful development task or modification, without waiting for the user to ask. This includes:

- Frontend redesign and HTML integration
- CSS and styling changes
- JavaScript / TypeScript modifications
- Animation and motion effects
- Component updates
- Responsive design improvements
- Bug fixes, performance improvements, and code optimisation
- File organisation, cleanup, documentation, and rule updates
- Any other approved project modifications

## 2. Before Making Changes

Before starting any task:

1. Check the current Git branch (`git branch --show-current`).
2. Run `git status`.
3. Review existing uncommitted changes (`git diff --stat`).
4. Identify the exact files related to the current task.
5. Never overwrite or discard existing user changes.
6. Confirm the project is under Git version control.

If existing uncommitted changes belong to another task or agent, preserve them and do **not** include them in your commit unless they are part of the current completed task.

## 3. After Completing Each Task

Once the implementation is complete:

1. Verify the modified files.
2. Run relevant verification checks for the changed scope (for code changes in this repo, run the applicable checks from `package.json`: `npm run typecheck`, `npm run lint`, `npm run test`, and/or `npm run build`).
3. Check for errors and broken functionality.
4. Review the Git diff for your task files (`git diff -- <paths>`).
5. Stage **only** the files related to the completed task (`git add -- <paths>`).
6. Create a meaningful local Git commit automatically using Conventional Commits style:
   - `feat: integrate new OxygenX hero visual`
   - `feat: redesign technology section`
   - `style: improve responsive hero layout`
   - `fix: resolve animation integration issues`
   - `perf: optimise frontend animations`
   - `refactor: organise frontend components`
   - `docs: update project guidelines`

## 4. All Agents Must Follow the Same Rules

Every agent role working on OxyGenX must follow this workflow: frontend, backend, UI/UX, animation, testing, debugging, and code cleanup agents.

- No agent should leave completed, verified changes unsaved in Git.
- Avoid duplicate commits for the same changes when multiple agents work on the same task.
- When multiple agents or sub-agents work simultaneously, coordinate their edits and commit only after the relevant work is complete and verified.

## 5. Git Safety Rules

Strictly enforce:

- Never run `git reset --hard`.
- Never run `git clean -fd`.
- Never force-push.
- Never delete existing branches without explicit permission.
- Never overwrite previous commits.
- Never amend existing commits unless explicitly authorised.
- Never commit `.env`, `.env.local`, passwords, API keys, tokens, private credentials, or sensitive data.
- Never stage the entire project blindly with `git add .` (or `git add -A`) when unrelated changes exist.
- Never discard user modifications.
- Never commit broken or incomplete implementations as successful work.

If Git detects a merge conflict, stop and resolve it carefully without losing existing changes.

## 6. Commit Verification

After every successful commit:

1. Verify the commit was created and inspect the commit hash (`git rev-parse --short HEAD` or `git log -1`).
2. Check the committed file list (`git show --stat --oneline HEAD`).
3. Confirm the working tree is clean for the completed task (leaving any unrelated pre-existing changes intact).

If tests or checks fail, do **not** mark the task as successfully completed. Fix the issue first, or clearly report why it cannot be fixed.

## 7. Automatic Backup Strategy

Keep a clean, logical Git history with one commit per completed task so the user can track every change, inspect modified files, compare implementations, restore an earlier working version, and pinpoint regressions. Do not combine unrelated tasks into one large commit.

## 8. Remote Repository

This repository uses GitHub (`origin`) as its remote.

- Automatically save changes **locally** through Git commits.
- Do **not** automatically push to GitHub.
- Only push when explicitly authorised by the user.
- Never overwrite remote history.

<!-- END:oxygenx-git-rules -->
