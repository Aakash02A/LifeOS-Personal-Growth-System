# Contributing to LifeOS

Thank you for helping! 

1. Open an issue with your idea first and wait for feedback before writing code.
2. Fork the repo, create a branch (feature/short-name), and keep changes small.
3. Rules for code:
   - No backend, no tracking, no network calls with user data.
   - All data access goes through src/storage (never call localStorage directly).
   - Validate data with Zod and add a migration if the data shape changes.
   - Put logic in services with unit tests.
4. Run the tests and check the app on mobile width before opening a pull request.
5. Explain what changed and attach a screenshot for UI changes.