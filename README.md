# Awesome Glue

Landing page for **[Awesome Glue](https://awesome-glue.github.io/)** — an open-source developer stack for AWS Glue.

## Featured Projects

- **[Powertools for AWS Glue](https://github.com/HH-MWB/aws-glue-powertools)** — Runtime library for `@BatchJob` lifecycles, zero-boilerplate Spark sessions, and typed parameter validation.
- **[AWS Glue Toolkit](https://github.com/awesome-glue/aws-glue-toolkit)** — CLI for `pyproject.toml`-driven dependency management, local testing in Glue containers, and wheel packaging.
- **[Pre-commit Hooks](https://github.com/awesome-glue/pre-commit)** — Git hooks to keep dependencies sorted and verify Glue runtime resolution on commit.

## Project Structure

This is a static site with no build step or package dependencies:

```text
.
├── index.html          # Page markup and content
├── style.css           # Design tokens, layout, and component styles
├── main.js             # Scrollspy, accessible code tabs, and copy-to-clipboard
├── assets/             # Brand and tool SVG logos
├── site.webmanifest    # Web app manifest
└── favicon.* / *.png   # Favicons and app icons
```

## Local Development

Serve the repository root with any static HTTP server, for example:

```sh
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

## Community

- [Discord](https://discord.gg/mXwa4W4JbH)
- [GitHub](https://github.com/awesome-glue)
