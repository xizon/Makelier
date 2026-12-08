
import fs from 'node:fs';
import path from 'node:path';

import {
    createNavigation,
} from './navigation.ts';

import {
    copyDocumentationAssets,
} from './assets.ts';

import {
    renderContent,
} from './renderer.ts';

import type {
    DocConfig,
    GenerateDocumentationOptions,
} from '../../utils/types.ts';

import { 
    escapeHtml,
    humanizeLabel
 } from '../../utils/helper.ts';


function renderNavigation(
    items: ReturnType<typeof createNavigation>,
): string {
    return items.map((item) => `
        <li class="nav-item">
            <a class="nav-link" href="#${escapeHtml(item.id)}">
                ${escapeHtml(humanizeLabel(item.title))}
            </a>

            ${item.children?.length ? `
                <ul class="nav flex-column ms-3">
                    ${renderNavigation(item.children)}
                </ul>
            ` : ''}
        </li>
    `).join('');
}


export async function generateDocumentation(
    options: GenerateDocumentationOptions,
): Promise<void> {
    const {
        outputDir,
        projectRoot,
        configPath,
        context,
    } = options;

    const config = JSON.parse(
        fs.readFileSync(configPath, 'utf8'),
    ) as DocConfig;

    fs.rmSync(outputDir, {
        recursive: true,
        force: true,
    });

    fs.mkdirSync(outputDir, {
        recursive: true,
    });

    copyDocumentationAssets(
        projectRoot,
        outputDir,
    );

    const dynamicPages =
        context.dynamicPages ??
        context.customizerPages ??
        [];

    const documentTitle =
        context.document?.title ??
        context.theme?.title ??
        context.site.title;

    const documentVersion =
        context.document?.version ??
        context.theme?.version ??
        context.site.version;

    const navigation = createNavigation(
        config.sections,
        context.dynamicPages ?? context.customizerPages ?? [],
    );

    const sectionsHtml = config.sections.map((section, index) => `
        <section
            id="${escapeHtml(section.id)}"
            class="doc-section mb-5"
        >
            <h2 class="h3 border-bottom pb-3 mb-4">
                <span class="text-body-secondary me-2">
                    ${index + 1}.
                </span>
                ${escapeHtml(section.title)}
            </h2>

            ${renderContent(section.content, context)}
        </section>
    `).join('\n');

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="description" content="${escapeHtml(context.site.description)}">
    <title>${escapeHtml(documentTitle)} - Documentation</title>
    <link rel="stylesheet" href="assets/css/bootstrap.min.css">
    <style>
  :root {
      scroll-behavior: smooth;
      scroll-padding-top: 2rem;
  }

  body {
      background: #f8f9fa;
      color: #212529;
  }

  .doc-sidebar {
      position: sticky;
      top: 2rem;
      max-height: calc(100vh - 4rem);
      overflow-y: auto;
  }

  .doc-sidebar .nav-link {
      color: #6c757d;
      padding: .35rem .75rem;
      font-size: .9rem;
  }

  .doc-sidebar .nav-link:hover,
  .doc-sidebar .nav-link:focus {
      color: #212529;
  }

  .doc-content {
      background: #fff;
      border: 1px solid #dee2e6;
      border-radius: .75rem;
      padding: clamp(1.5rem, 4vw, 3rem);
  }

  .doc-section,
  .doc-dynamic-page,
  .doc-dynamic-component {
      scroll-margin-top: 2rem;
  }

  .doc-step-number {
      display: flex;
      flex: 0 0 2rem;
      width: 2rem;
      height: 2rem;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      background: #212529;
      color: #fff;
      font-weight: 600;
      font-size: .85rem;
  }

  .doc-content p {
      line-height: 1.75;
  }

  .doc-code-block-wrapper {
      width: 100%;
      max-width: 100%;
      overflow: hidden;
      border: 1px solid #dee2e6;
      border-radius: .5rem;
      background: #f8f9fa;
  }

  .doc-code-block {
      display: block;
      width: 100%;
      max-height: 36rem;
      margin: 0;
      padding: 1rem 1.25rem;
      overflow: auto;
      color: #212529;
      font-family: var(--bs-font-monospace);
      font-size: .825rem;
      line-height: 1.65;
      white-space: pre;
      overflow-wrap: normal;
      tab-size: 4;
  }

  .doc-code-block code {
      color: inherit;
      font: inherit;
  }

  @media (max-width: 991.98px) {
      .doc-sidebar {
          position: static;
          max-height: none;
      }
  }

  .doc-customizer-content {
      display: block;
      width: 100%;
      min-width: 0;
  }

  .doc-customizer-content>section {
      width: 100%;
      min-width: 0;
  }

  .doc-customizer-content .card {
      max-width: 100%;
      overflow-wrap: anywhere;
  }

  /*!
  Theme: a11y-light
  Author: @ericwbailey
  Maintainer: @ericwbailey

  Based on the Tomorrow Night Eighties theme: https://github.com/isagalaev/highlight.js/blob/master/src/styles/tomorrow-night-eighties.css
*/

  .hljs {
      background: #fefefe;
      color: #545454;
  }

  /* Comment */
  .hljs-comment,
  .hljs-quote {
      color: #696969;
  }

  /* Red */
  .hljs-variable,
  .hljs-template-variable,
  .hljs-tag,
  .hljs-name,
  .hljs-selector-id,
  .hljs-selector-class,
  .hljs-regexp,
  .hljs-deletion {
      color: #d91e18;
  }

  /* Orange */
  .hljs-number,
  .hljs-built_in,
  .hljs-literal,
  .hljs-type,
  .hljs-params,
  .hljs-meta,
  .hljs-link {
      color: #aa5d00;
  }

  /* Yellow */
  .hljs-attribute {
      color: #aa5d00;
  }

  /* Green */
  .hljs-string,
  .hljs-symbol,
  .hljs-bullet,
  .hljs-addition {
      color: #008000;
  }

  /* Blue */
  .hljs-title,
  .hljs-section {
      color: #007faa;
  }

  /* Purple */
  .hljs-keyword,
  .hljs-selector-tag {
      color: #7928a1;
  }

  .hljs-emphasis {
      font-style: italic;
  }

  .hljs-strong {
      font-weight: bold;
  }

  @media screen and (-ms-high-contrast: active) {

      .hljs-addition,
      .hljs-attribute,
      .hljs-built_in,
      .hljs-bullet,
      .hljs-comment,
      .hljs-link,
      .hljs-literal,
      .hljs-meta,
      .hljs-number,
      .hljs-params,
      .hljs-string,
      .hljs-symbol,
      .hljs-type,
      .hljs-quote {
          color: highlight;
      }

      .hljs-keyword,
      .hljs-selector-tag {
          font-weight: bold;
      }
  }


  
/* Code line numbers */
.doc-code-block {
    padding-left: 0;
}

.doc-code-block code {
    display: block;
    counter-reset: code-line;
    background: transparent;
}

.doc-code-block .hljs-ln-line {
    display: block;
    min-height: 1.65em;
}

.doc-code-block .hljs-ln-line::before {
    counter-increment: code-line;
    content: counter(code-line);
    display: inline-block;
    box-sizing: border-box;
    width: 3.5rem;
    padding-right: 1rem;
    margin-right: 1rem;
    border-right: 1px solid #dee2e6;
    color: #adb5bd;
    text-align: right;
    user-select: none;
}
    </style>
</head>
<body>
    <div class="container py-5">
        <div class="row g-5">
            <aside class="col-lg-3">
                <div class="doc-sidebar">
                    <div class="mb-4">
                        <h1 class="h5 mb-2">
                            ${escapeHtml(humanizeLabel(config.title))}
                        </h1>

                        ${documentVersion ? `
                            <span class="badge text-bg-dark">
                                Version ${escapeHtml(documentVersion)}
                            </span>
                        ` : ''}
                    </div>

                    <nav aria-label="Documentation">
                        <ul class="nav flex-column">
                            ${renderNavigation(navigation)}
                        </ul>
                    </nav>
                </div>
            </aside>

            <main class="col-lg-9">
                <article class="doc-content">
                    ${sectionsHtml}

                    <footer class="border-top pt-4 mt-5">
                        <p class="small text-body-secondary mb-0">
                            Documentation for ${escapeHtml(documentTitle)}.
                        </p>
                    </footer>
                </article>
            </main>
        </div>
    </div>
    <script src="assets/js/highlight.min.js"></script>
    <script>
        (() => {
            function highlightCode() {
                if (!window.hljs) return;

                document.querySelectorAll('.doc-code-block code').forEach((element) => {
                    const language = [...element.classList]
                        .find((name) => name.startsWith('language-'))
                        ?.replace('language-', '');

                    const code = element.textContent || '';
                    const lines = code.replace(/\\n$/, '').split('\\n');

                    element.innerHTML = lines
                        .map((line) => {
                            const highlighted = language
                                ? window.hljs.highlight(line || ' ', { language }).value
                                : window.hljs.highlightAuto(line || ' ').value;

                            return "<span class=\\"hljs-ln-line\\">" + highlighted + "</span>";
                        })
                        .join('');
                });
            }

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', highlightCode);
            } else {
                highlightCode();
            }
        })();
    </script>
</body>
</html>
`;

    fs.writeFileSync(
        path.join(outputDir, 'index.html'),
        html,
        'utf8',
    );
}
