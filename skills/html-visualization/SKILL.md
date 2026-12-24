---
name: html-visualization
description: Explain architecture, workflows, comparisons, performance or a technical decision with a self-contained interactive HTML page. Use when exploring relationships or changing a parameter helps more than text.
---

# Interactive HTML explanations

Build one self-contained HTML file with inline CSS and JavaScript. Use a responsive layout for desktop and mobile widths, accessible controls and the host's theme variables where it has them. Label estimates and measurements as such.

Show it with whatever the host supports:

- **T3 Code:** check it with `html_preview` (screenshot, content height, console errors), fix problems, then display it with `html_render`.
- **Claude with artifacts:** create a private artifact.
- **Anything else:** write the HTML file and give its path.

Do not start a development server only to display it.

Render supplied text with textContent. Keep private data, remote assets and active content from inputs out of the file. Test keyboard access and provide a text summary of the conclusion.
