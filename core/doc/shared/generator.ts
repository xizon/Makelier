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

function renderNavigation(
    items: ReturnType<typeof createNavigation>,
): string {
    return items.map((item) => `
        <li class="nav-item">
            <a class="nav-link" href="#${escapeHtml(item.id)}">
                ${escapeHtml(item.title)}
            </a>

            ${item.children?.length ? `
                <ul class="nav flex-column ms-3">
                    ${renderNavigation(item.children)}
                </ul>
            ` : ''}
        </li>
    `).join('');
}

function escapeHtml(value: unknown): string {
    return String(value ?? '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
    })[char]!);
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

    const assets = copyDocumentationAssets(
        projectRoot,
        outputDir,
    );

    const navigation = createNavigation(
        config.sections,
        context.customizerPages,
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
    <title>${escapeHtml(context.theme.title)} - Documentation</title>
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

        .doc-section {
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

        .doc-customizer-page {
            scroll-margin-top: 2rem;
        }

        .doc-content p {
            line-height: 1.75;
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

        .doc-customizer-content > section {
            width: 100%;
            min-width: 0;
        }

        .doc-customizer-content .card {
            max-width: 100%;
            overflow-wrap: anywhere;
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
                            ${escapeHtml(config.title)}
                        </h1>
                        <span class="badge text-bg-dark">
                            Version ${escapeHtml(context.theme.version)}
                        </span>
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
                            Documentation for ${escapeHtml(context.theme.title)}.
                        </p>
                    </footer>
                </article>
            </main>
        </div>
    </div>
</body>
</html>
`;

    fs.writeFileSync(
        path.join(outputDir, 'index.html'),
        html,
        'utf8',
    );
}