# Contributing to OxyGenX AER

Thanks for collaborating on **OxyGenX AER**!

## Development Workflow

1. Pull the latest `main` branch before starting work:
   ```powershell
   git pull origin main
   ```
2. Create a descriptive branch for your feature or fix:
   ```powershell
   git checkout -b feat/your-change
   ```
3. Keep secrets out of version control:
   - Store local credentials in `.env.local` (ignored by `.gitignore`).
   - Only commit `.env.example` when adding new placeholder environment keys.
4. Run all verification checks before opening a pull request:
   ```powershell
   npm run typecheck
   npm run lint
   npm run test
   npm run build
   ```
5. Push your branch and open a Pull Request against `main` for review:
   ```powershell
   git push -u origin feat/your-change
   ```
