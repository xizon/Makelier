# Security Policy

Please **do not** report security vulnerabilities through public GitHub issues, discussions, or pull requests.

Instead, report them privately via **GitHub Private Vulnerability Reporting** under the repository's **Security** tab (if enabled), and include a clear description, reproduction steps or PoC, and potential impact.

## Scope & Notes

Makelier runs locally (`Node.js >= 22.12.0`). Key areas of interest include:

- **CLI, Dev Server & Exports:** Issues in `dev`, `build`, `npx makelier add`, `export:*`,  and `plugins/`.
- **AI Agent & API Keys:** Accidental exposure or logging of user-configured cloud API keys or project context.

### User Responsibilities

- Review third-party templates, community `sites/`, and AI-generated code before deploying to production.
- When using BYOK cloud models, prompts and project context are sent to your chosen provider under their own privacy and security terms.
