# Raqule Roadmap 🗺

A glimpse of ongoing work and planned features.

## 🎯 Next Release
- [x] Add a diff mode to only gather files changed since the last git commit instead of regenerating the full context every time.
---

## 💡 Future Ideas & Backlog
- Add a `-f` / `--focus` feature to analyze selected files, trace their imports using AST, and aggregate related data.
- Extend diff mode to also compare with the last run, not only the last git commit.
- Support multiple output formats (`--format json`, `--format markdown`) for easier piping into other tools.
- Relying on Bun as a faster and better alternative to Node.js
- Add a watch mode to run Raqule in the background and auto-regenerate the context file whenever source files change
- Add automatic update checking
---

## 🐛 Known Issues & Fixes
- None currently.
---

> 💡 Have a feature request or found a bug? Open an [Issue](../../issues)!

> 📌 This roadmap may change based on feedback and project priorities.
