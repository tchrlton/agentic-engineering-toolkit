# Contributing

Use Node.js 22 or later and Git. `.nvmrc` pins 24 for day-to-day development, and CI tests 22, 24 and 26 on Linux and Windows. Clone your fork and create a branch for one change. No dependency installation is needed.

1. Read [the repository rules](AGENTS.md) and the guide or module you plan to change.
2. Keep examples portable. Remove private paths, credentials and session details. For installer changes use a disposable project and temporary home directory.
3. Edit the Markdown source and run `npm run guide` when the guide changes. Include the generated HTML in your commit.
4. Run `npm test`. In the pull request, describe the user-visible change, how you verified it and any limitations.

Use scoped commit messages such as `docs(workflow): clarify handoff requirements`. For third-party material, include the source, revision, license and changes in [the notices](THIRD-PARTY.md). Submit only work you have permission to share.

For typed modules and numerical comparisons, follow [the build instructions](docs/architecture.md).
