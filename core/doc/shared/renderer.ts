
import type {
    DocContext,
    DocContentBlock,
    DocDynamicAttribute,
    DocDynamicPage,
    DocDynamicComponent,
} from '../../utils/types.ts';

import { ADMIN_PATHS, HIGHLIGHT_STR } from '../../utils/const.ts';
import { 
    escapeHtml, 
    humanizeLabel,
    escapeRegExp
} from '../../utils/helper.ts';

function interpolate(
    value: unknown,
    context: DocContext,
): string {
    if (typeof value !== 'string') {
        return String(value ?? '');
    }

    return value.replace(
        /\{\{([\w.]+)\}\}/g,
        (_, key: string) => {
            const result = key.split('.').reduce<unknown>(
                (current, part) => {
                    if (
                        current &&
                        typeof current === 'object' &&
                        part in current
                    ) {
                        return (current as Record<string, unknown>)[part];
                    }

                    return '';
                },
                context,
            );

            return String(result ?? '');
        },
    );
}

function renderAdminPath(value: string): string {
    return value
        .split(/\s*→\s*/)
        .map((part) => `<code>${escapeHtml(part)}</code>`)
        .join(' → ');
}



/** Longest first, so "Appearance → Editor → Styles" wins over "Appearance → Editor". */
const INLINE_PATTERN = new RegExp(
    `(${[...ADMIN_PATHS, ...HIGHLIGHT_STR]
        .filter(Boolean)
        .sort((a, b) => b.length - a.length)
        .map(escapeRegExp)
        .join('|')})`,
    'g',
);

function renderHighlight(value: string): string {
    return `<code>${escapeHtml(value)}</code>`;
}

function renderInline(
    value: unknown,
    context: DocContext,
): string {
    const text = interpolate(value, context);

    return text
        .split(INLINE_PATTERN)
        .map((part) => {
            if (ADMIN_PATHS.includes(part)) {
                return renderAdminPath(part);
            }

            if (HIGHLIGHT_STR.includes(part)) {
                return renderHighlight(part);
            }

            return escapeHtml(part);
        })
        .join('');
}

function renderLinks(
    items: unknown,
    context: DocContext,
): string {
    if (!Array.isArray(items)) {
        return '';
    }

    return `
        <ul class="list-unstyled doc-links">
            ${items.map((item) => {
                const link = item as Record<string, unknown>;
                const url = String(link.url ?? '');

                return `
                    <li class="mb-2">
                        <a
                            href="${escapeHtml(url)}"
                            target="_blank"
                            rel="noopener noreferrer"
                        >${renderInline(link.label, context)}</a>
                    </li>
                `;
            }).join('')}
        </ul>
    `;
}

function renderSteps(
    items: unknown,
    context: DocContext,
): string {
    if (!Array.isArray(items)) {
        return '';
    }

    return `
        <div class="doc-steps">
            ${items.map((item, index) => {
                const step = item as Record<string, unknown>;

                return `
                    <div class="d-flex gap-3 mb-4">
                        <div class="doc-step-number">
                            ${index + 1}
                        </div>
                        <div>
                            <h4 class="h6 mb-2">
                                ${renderInline(step.title, context)}
                            </h4>
                            <p class="text-body-secondary mb-0">
                                ${renderInline(step.text, context)}
                            </p>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

function renderCallout(
    block: DocContentBlock,
    context: DocContext,
): string {
    const variant = ['info', 'warning', 'success'].includes(
        String(block.variant),
    )
        ? String(block.variant)
        : 'info';

    return `
        <div class="alert alert-${variant} my-4" role="note">
            ${block.title ? `
                <h4 class="h6 alert-heading">
                    ${renderInline(block.title, context)}
                </h4>
            ` : ''}
            <p class="mb-0">
                ${renderInline(block.text, context)}
            </p>
        </div>
    `;
}

function renderContact(context: DocContext): string {
    const author = context.site.author;

    if (!author) {
        return '';
    }

    const links: string[] = [];

    if (author.email) {
        links.push(`
            <li>
                Email:
                <a href="mailto:${escapeHtml(author.email)}">
                    ${escapeHtml(author.email)}
                </a>
            </li>
        `);
    }

    if (author.website) {
        links.push(`
            <li>
                Website:
                <a
                    href="${escapeHtml(author.website)}"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    ${escapeHtml(author.website)}
                </a>
            </li>
        `);
    }

    if (links.length === 0 && !author.name) {
        return '';
    }

    return `
        <div class="card card-body my-3">
            ${author.name ? `
                <strong>${escapeHtml(author.name)}</strong>
            ` : ''}
            ${links.length ? `
                <ul class="list-unstyled mt-2 mb-0">
                    ${links.join('')}
                </ul>
            ` : ''}
        </div>
    `;
}

function renderBlock(
    block: DocContentBlock,
    context: DocContext,
): string {
    switch (block.type) {
        case 'paragraph':
            return `
                <p>${renderInline(block.text, context)}</p>
            `;

        case 'heading': {
            const level = Math.min(
                4,
                Math.max(3, Number(block.level) || 3),
            );

            return `
                <h${level} class="mt-4 mb-3">
                    ${renderInline(block.text, context)}
                </h${level}>
            `;
        }

        case 'list':
            return `
                <ul class="mb-4">
                    ${Array.isArray(block.items)
                        ? block.items.map((item) => `
                            <li>${renderInline(item, context)}</li>
                        `).join('')
                        : ''}
                </ul>
            `;

        case 'steps':
            return renderSteps(block.items, context);

        case 'links':
            return renderLinks(block.items, context);

        case 'code': {
            const language = String(block.language || 'text')
                .replace(/[^a-z0-9_-]/gi, '');

            const code = String(block.text ?? '');

            return `
                <div class="doc-code-block-wrapper my-3">
                    <pre class="doc-code-block"><code class="language-${language}">${escapeHtml(code)}</code></pre>
                </div>
            `;
        }

        case 'callout':
            return renderCallout(block, context);

        case 'contact':
            return renderContact(context);

        default:
            return '';
    }
}

export function renderContent(
    content: DocContentBlock[] | '$content',
    context: DocContext,
): string {
    if (content === '$content') {
        return renderDynamicPages(
            context.dynamicPages ?? context.customizerPages ?? [],
            context,
        );
    }

    if (!Array.isArray(content)) {
        return '';
    }

    return content
        .map((block) => renderBlock(block, context))
        .join('\n');
}

function renderAttribute(
    attribute: DocDynamicAttribute,
    context: DocContext,
): string {
    const details: string[] = [];

    if (attribute.help) {
        details.push(`
            <p class="text-body-secondary small mb-2">
                ${renderInline(attribute.help, context)}
            </p>
        `);
    }

    if (attribute.options?.length) {
        details.push(`
            <p class="small mb-2">
                <strong>Available options:</strong>
                ${attribute.options.map((option) =>
                    renderInline(option, context),
                ).join(', ')}
            </p>
        `);
    }

    if (attribute.defaultValue !== undefined) {
        const value = typeof attribute.defaultValue === 'object'
            ? JSON.stringify(attribute.defaultValue)
            : String(attribute.defaultValue);

        details.push(`
            <p class="small text-body-secondary mb-2">
                <strong>Default:</strong>
                <code>${escapeHtml(value)}</code>
            </p>
        `);
    }

    if (attribute.properties?.length) {
        details.push(`
            <ul class="mb-2">
                ${attribute.properties.map((property) =>
                    renderAttribute(property, context),
                ).join('')}
            </ul>
        `);
    }

    if (attribute.items) {
        details.push(`
            <div class="ms-3">
                <span class="small fw-semibold">Item settings</span>
                ${renderAttribute(attribute.items, context)}
            </div>
        `);
    }

    return `
        <li class="mb-3">
            <strong>${renderInline(attribute.label, context)}</strong>
            ${details.join('')}
        </li>
    `;
}

function renderDynamicComponent(
    component: DocDynamicComponent,
    pageId: string,
): string {
    return `
        <section
            id="component-${escapeHtml(pageId)}-${escapeHtml(component.id)}"
            class="doc-dynamic-component mb-4"
        >
            <h4 class="h5 mb-2">
                ${escapeHtml(humanizeLabel(component.title))}
            </h4>

            ${component.description ? `
                <p class="text-body-secondary">
                    ${escapeHtml(component.description)}
                </p>
            ` : ''}

            ${component.html ? `
                <div class="doc-code-block-wrapper my-3">
                    <pre class="doc-code-block"><code class="language-html">${escapeHtml(component.html)}</code></pre>
                </div>
            ` : ''}
        </section>
    `;
}

function renderDynamicPages(
    pages: DocDynamicPage[],
    context: DocContext,
): string {
    if (!pages.length) {
        return `
            <p class="text-body-secondary">
                No additional content is available.
            </p>
        `;
    }

    return pages.map((page) => `
        <section
            id="page-${escapeHtml(page.id)}"
            class="doc-dynamic-page mb-5"
        >
            <h3 class="h4 mb-3">
                ${escapeHtml(page.title)}
            </h3>

            ${page.components.map((component) =>
                renderDynamicComponent(component, page.id),
            ).join('')}
        </section>
    `).join('');
}
