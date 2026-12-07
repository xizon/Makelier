/**
 * WordPress slots: one function per `data-slot` name.
 *
 * A function returns the block markup of the element. The table is the
 * mapping: a name that is not here is a compile error, so a typo or a slot of
 * another target shows up at build time. To add a slot, add one function.
 *
 * Shared vocabulary (names and arguments) is kept between targets where it
 * makes sense; an argument this target cannot honour is declared with
 * `unsupported` and only warns.
 */

import {
    childNodesOf,
    classList,
    contains,
    getAttr,
    isElement,
} from '../../dom.ts';

import type {
    ArgSpec,
    HtmlElement,
    SlotContext,
    SlotDefinition,
    SlotFn,
    SlotSpec,
} from '../../../../utils/types.ts';

import {
    GROUP_TAGS,
    block,
    common,
    container,
    group,
    levelOf,
    structuralElement,
    wrapper,
    type BlockAttributes,
} from './blocks.ts';

const define = (spec: SlotSpec, run: SlotFn): SlotDefinition => ({ spec, run });

const text = (values?: string[], pattern?: string): ArgSpec => ({ type: 'string', values, pattern });
const flag: ArgSpec = { type: 'boolean' };
const number: ArgSpec = { type: 'number' };

const PAGINATION_TYPES = ['numbers', 'numeric', 'prev-next', 'both'];
const ORDER_BY = ['date', 'title', 'author', 'modified', 'comment_count', 'menu_order', 'id', 'rand'];

/** Templates whose posts come from the main query. */
const MAIN_QUERY = /^(index|home|archive|category|tag|author|search|date|taxonomy)(-.+)?$/;

const LIST_TAGS = ['ul', 'ol'];

// ---- Shared pieces -----------------------------------------------------------

function paginationMarkup(
    kind: 'query' | 'comments',
    type: string,
    classes: string[],
    arrow?: string,
): string {
    const name = kind === 'query' ? 'query-pagination' : 'comments-pagination';
    const parts: string[] = [];

    if (type !== 'numbers') {
        parts.push(block(`${name}-previous`));
    }

    if (type !== 'prev-next') {
        parts.push(block(`${name}-numbers`));
    }

    if (type !== 'numbers') {
        parts.push(block(`${name}-next`));
    }

    return container(
        name,
        { ...(arrow ? { paginationArrow: arrow } : {}), ...common(classes) },
        parts.join('\n\n'),
    );
}

const normalizeType = (value: string): string => (value === 'numeric' ? 'numbers' : value);

/** Attributes of the wp:query block that a `posts` slot describes. */
export function queryAttributes(ctx: SlotContext): BlockAttributes {
    const inherit = ctx.has('inherit')
        ? ctx.bool('inherit')
        : MAIN_QUERY.test(ctx.route.name);

    // The main query takes its count from Settings > Reading; the theme
    // applies this number to the main query (inc/semantic.php).
    if (inherit && ctx.has('per')) {
        ctx.report('mainQueryPerPage', ctx.num('per'));
    }

    const sticky = ctx.str('sticky', 'include');

    return {
        queryId: Math.max(ctx.loopIndex, 0),
        query: {
            perPage: ctx.num('per', 10),
            pages: 0,
            offset: ctx.num('offset', 0),
            postType: ctx.str('type', 'post'),
            order: ctx.str('sortOrder', 'desc'),
            orderBy: ctx.str('orderBy', 'date'),
            author: '',
            search: '',
            exclude: [],
            sticky: sticky === 'include' ? '' : sticky,
            inherit,
        },
    };
}

/** The element of a slot, as a group (or raw tags for `ul`, `nav`, ...). */
function chrome(ctx: SlotContext, inner: string): string {
    return structuralElement(ctx.el, inner, ctx.classes, ctx.id);
}

function listParent(ctx: SlotContext, item: HtmlElement, siblings: HtmlElement[]): HtmlElement | null {
    const parent = item.parentNode as HtmlElement;

    if (!parent || parent === ctx.el || !LIST_TAGS.includes(parent.tagName)) {
        return null;
    }

    const alone = childNodesOf(parent)
        .filter(isElement)
        .every((child) => child === item || siblings.includes(child));

    return alone ? parent : null;
}

// ---- Loops ----------------------------------------------------------------------

const posts = define(
    {
        loop: true,
        args: {
            id: text(),
            per: number,
            orderBy: text(ORDER_BY),
            sortOrder: text(['asc', 'desc']),
            offset: number,
            type: text(),
            sticky: text(['include', 'exclude', 'only']),
            inherit: flag,
            layout: text(undefined, '^(list|grid-\\d+)$'),
            page: text(['none', ...PAGINATION_TYPES]),
        },
    },
    (ctx) => {
        const item = ctx.findItem('post', ['article', 'li']);

        if (!item) {
            return ctx.fail(
                'A "posts" slot needs the element that repeats, '
                + 'e.g. <article data-slot="post">.',
            );
        }

        // Only the first item is a template; WordPress repeats it.
        const repeats = ctx.find('post').filter((other) => other !== item);

        repeats.forEach((other) => ctx.consume(other));

        // post-template renders its own <ul><li>: a wrapping list is dissolved.
        const parent = listParent(ctx, item, repeats);
        const dissolved = LIST_TAGS.includes(ctx.tag) ? ctx.el : parent;

        const layout = ctx.str('layout', 'list')!;
        const columns = /^grid-(\d+)$/.exec(layout)?.[1];

        ctx.override(
            parent ?? item,
            () => container(
                'post-template',
                {
                    ...common(dissolved ? classList(dissolved) : []),
                    ...(columns
                        ? { layout: { type: 'grid', columnCount: Number(columns) } }
                        : {}),
                },
                group(
                    GROUP_TAGS.includes(item.tagName) ? item.tagName : 'div',
                    classList(item),
                    getAttr(item, 'id'),
                    ctx.childrenOf(item, 'post'),
                ),
            ),
        );

        let body = ctx.children('query');

        const inline = normalizeType(ctx.str('page', 'none')!);

        if (inline !== 'none') {
            if (ctx.paginations.length > 0) {
                ctx.warn(
                    'This page has a "pagination" slot, so "page:" on "posts" is ignored.',
                );
            } else {
                body += `\n\n${paginationMarkup('query', inline, [])}`;
            }
        }

        const tag = ctx.tag;
        const classes = LIST_TAGS.includes(tag) ? [] : ctx.classes;

        if (ctx.wrappedByLoop) {
            return LIST_TAGS.includes(tag)
                ? body
                : chrome(ctx, body);
        }

        const attributes = queryAttributes(ctx);

        if (['div', 'main', 'section', 'aside'].includes(tag)) {
            return wrapper(
                'query',
                { ...attributes, ...(tag !== 'div' ? { tagName: tag } : {}), ...common(classes, ctx.id) },
                tag,
                'wp-block-query',
                classes,
                body,
                ctx.id,
            );
        }

        return wrapper(
            'query',
            attributes,
            'div',
            'wp-block-query',
            [],
            LIST_TAGS.includes(tag) ? body : chrome(ctx, body),
        );
    },
);

const post = define({ scopes: [] }, (ctx) => ctx.fail(
    '"post" is the repeated item of a "posts" slot; it cannot stand on its own.',
));

const pagination = define(
    {
        bindsToLoop: true,
        args: {
            for: text(),
            type: text(PAGINATION_TYPES),
            arrow: text(['none', 'arrow', 'chevron']),
        },
    },
    (ctx) => {
        if (ctx.scope === 'comment' || ctx.scope === 'post') {
            return ctx.fail('Put "pagination" outside of the repeated item.');
        }

        const kind = ctx.loopName === 'comments' ? 'comments' : 'query';
        const arrow = ctx.str('arrow');

        return paginationMarkup(
            kind,
            normalizeType(ctx.str('type', 'both')!),
            ctx.classes,
            arrow === 'none' ? undefined : arrow,
        );
    },
);

const noResults = define({}, (ctx) => container(
    'query-no-results',
    {},
    chrome(ctx, ctx.children()),
));

// ---- Post fields -----------------------------------------------------------------

const title = define(
    { args: { link: flag } },
    (ctx) => block('post-title', {
        level: levelOf(ctx.tag),
        isLink: ctx.linked || ctx.bool('link'),
        ...common(ctx.classes, ctx.id),
    }),
);

const permalink = define({}, (ctx) => {
    const images = ctx.find('image');
    const titles = ctx.find('title');

    if (images.length > 0 && titles.length > 0) {
        return ctx.fail(
            'Wrap only one of "title" and "image" in a "permalink"; '
            + 'use link:true on the other.',
        );
    }

    if (images.length + titles.length > 0) {
        [...images, ...titles].forEach((child) => ctx.link(child));

        // The anchor is the block's own link: no extra wrapper element.
        return ctx.children();
    }

    // A text link to the post: "Read more".
    return block('read-more', {
        content: ctx.ownText() || 'Read more',
        ...common(ctx.classes, ctx.id),
    });
});

const excerpt = define(
    { args: { length: number, more: text() } },
    (ctx) => block('post-excerpt', {
        excerptLength: ctx.num('length'),
        moreText: ctx.str('more'),
        ...common(ctx.classes, ctx.id),
    }),
);

const content = define({}, (ctx) => block('post-content', {
    layout: { type: 'constrained' },
    ...common(ctx.classes, ctx.id),
}));

const image = define(
    {
        args: {
            ratio: text(undefined, '^\\d+/\\d+$'),
            size: text(),
            fit: text(['cover', 'contain']),
            link: flag,
        },
    },
    (ctx) => block('post-featured-image', {
        isLink: ctx.linked || ctx.bool('link'),
        aspectRatio: ctx.str('ratio'),
        sizeSlug: ctx.str('size'),
        scale: ctx.str('fit'),
        ...common(ctx.classes, ctx.id),
    }),
);

const date = define(
    { args: { format: text(), type: text(['published', 'modified']), link: flag } },
    (ctx) => ctx.scope === 'comment'
        ? block('comment-date', {
            format: ctx.str('format'),
            isLink: ctx.bool('link', true),
            ...common(ctx.classes, ctx.id),
        })
        : block('post-date', {
            format: ctx.str('format'),
            displayType: ctx.str('type') === 'modified' ? 'modified' : undefined,
            isLink: ctx.bool('link') || undefined,
            ...common(ctx.classes, ctx.id),
        }),
);

const author = define(
    {
        args: {
            avatar: flag,
            size: number,
            bio: flag,
            byline: text(),
            link: flag,
        },
    },
    (ctx) => {
        if (ctx.scope === 'comment') {
            const name = block('comment-author-name', {
                isLink: ctx.bool('link'),
                ...(ctx.bool('avatar') ? {} : common(ctx.classes, ctx.id)),
            });

            return ctx.bool('avatar')
                ? group(
                    'div',
                    ctx.classes,
                    ctx.id,
                    `${block('avatar', { size: ctx.num('size', 40) })}\n\n${name}`,
                    { layout: { type: 'flex', flexWrap: 'nowrap' } },
                )
                : name;
        }

        return block('post-author', {
            showAvatar: ctx.bool('avatar'),
            avatarSize: ctx.num('size', 48),
            showBio: ctx.bool('bio'),
            byline: ctx.str('byline'),
            isLink: ctx.bool('link'),
            ...common(ctx.classes, ctx.id),
        });
    },
);

const authorName = define({ args: { link: flag } }, (ctx) => block('post-author-name', {
    isLink: ctx.bool('link'),
    ...common(ctx.classes, ctx.id),
}));

const authorBio = define({}, (ctx) => block('post-author-biography', common(ctx.classes, ctx.id)));

const avatar = define({ args: { size: number, link: flag } }, (ctx) => block('avatar', {
    size: ctx.num('size', 48),
    isLink: ctx.bool('link'),
    ...common(ctx.classes, ctx.id),
}));

const terms = define(
    {
        args: {
            taxonomy: text(),
            separator: text(),
            prefix: text(),
            suffix: text(),
            type: text(['links', 'text']),
        },
    },
    (ctx) => {
        if (ctx.str('type') === 'text') {
            ctx.warn(
                '"terms type:text" is not available: WordPress always prints the terms as links.',
            );
        }

        const taxonomy = ctx.str('taxonomy', 'category')!;

        return block('post-terms', {
            term: taxonomy === 'tag' ? 'post_tag' : taxonomy,
            separator: ctx.str('separator'),
            prefix: ctx.str('prefix'),
            suffix: ctx.str('suffix'),
            ...common(ctx.classes, ctx.id),
        });
    },
);

const commentsCount = define({}, (ctx) => block('post-comments-count', common(ctx.classes, ctx.id)));
const commentsLink = define({}, (ctx) => block('post-comments-link', common(ctx.classes, ctx.id)));

function navigation(type: 'previous' | 'next'): SlotDefinition {
    return define({}, (ctx) => block('post-navigation-link', {
        type,
        label: ctx.ownText() || undefined,
        showTitle: ctx.find(`${type === 'previous' ? 'prev' : 'next'}-post-title`).length > 0,
        linkLabel: false,
        ...common(ctx.classes, ctx.id),
    }));
}

const navigationTitle = define({}, (ctx) => ctx.fail(
    'This slot belongs inside "prev-post" / "next-post".',
));

// ---- Comments --------------------------------------------------------------------

const comments = define(
    {
        loop: true,
        args: {
            id: text(),
            page: text(['none', ...PAGINATION_TYPES]),
            per: { type: 'number', unsupported: 'set it in Settings > Discussion.' },
            order: { type: 'string', unsupported: 'set it in Settings > Discussion.' },
            asc: { type: 'boolean', unsupported: 'set it in Settings > Discussion.' },
            desc: { type: 'boolean', unsupported: 'set it in Settings > Discussion.' },
        },
    },
    (ctx) => {
        const item = ctx.findItem('comment', ['li']);

        if (!item) {
            return ctx.fail(
                'A "comments" slot needs the element that repeats, '
                + 'e.g. <li data-slot="comment">.',
            );
        }

        const parent = listParent(ctx, item, []);
        const dissolved = LIST_TAGS.includes(ctx.tag) ? ctx.el : parent;

        // WordPress prints one form for the whole discussion, not one per comment.
        const forms = ctx.find('comment-form').filter((form) => contains(item, form));

        if (forms.length > 0) {
            forms.forEach((form) => ctx.consume(form));
            ctx.warn(
                '"comment-form" was inside the comment item. WordPress prints one form '
                + 'for all comments, so it is placed after them.',
            );
        }

        ctx.override(
            parent ?? item,
            () => {
                const inner = ctx.childrenOf(item, 'comment');
                const classes = classList(item);

                return container(
                    'comment-template',
                    common(dissolved ? classList(dissolved) : []),
                    classes.length > 0
                        ? group('div', classes, getAttr(item, 'id'), inner)
                        : inner,
                );
            },
        );

        let body = ctx.children('comments');

        const inline = normalizeType(ctx.str('page', 'none')!);

        if (inline !== 'none' && ctx.paginations.length === 0) {
            body += `\n\n${paginationMarkup('comments', inline, [])}`;
        }

        for (const form of forms) {
            body += `\n\n${ctx.compileElement(form, 'comments')}`;
        }

        const tag = ctx.tag;
        const own = LIST_TAGS.includes(tag) ? [] : ctx.classes;

        if (ctx.wrappedByLoop) {
            return LIST_TAGS.includes(tag) ? body : chrome(ctx, body);
        }

        return tag === 'div' || LIST_TAGS.includes(tag)
            ? wrapper('comments', common(own, ctx.id), 'div', 'wp-block-comments', own, body, ctx.id)
            : wrapper('comments', {}, 'div', 'wp-block-comments', [], chrome(ctx, body));
    },
);

const comment = define({ scopes: [] }, (ctx) => ctx.fail(
    '"comment" is the repeated item of a "comments" slot; it cannot stand on its own.',
));

const commentsTitle = define({}, (ctx) => block('comments-title', {
    level: levelOf(ctx.tag) || 2,
    ...common(ctx.classes, ctx.id),
}));

const commentContent = define({ scopes: ['comment'] }, (ctx) => block('comment-content', common(ctx.classes, ctx.id)));
const commentReply = define({ scopes: ['comment'] }, (ctx) => block('comment-reply-link', common(ctx.classes, ctx.id)));
const commentEdit = define({ scopes: ['comment'] }, (ctx) => block('comment-edit-link', common(ctx.classes, ctx.id)));

// The form is the default WordPress one; the HTML inside the slot is not used.
const commentForm = define({}, (ctx) => block('post-comments-form', common(ctx.classes, ctx.id)));

// ---- Site / layout ---------------------------------------------------------------

const siteTitle = define({ args: { link: flag } }, (ctx) => block('site-title', {
    level: levelOf(ctx.tag),
    isLink: ctx.bool('link', true),
    ...common(ctx.classes, ctx.id),
}));

const siteTagline = define({}, (ctx) => block('site-tagline', {
    level: levelOf(ctx.tag),
    ...common(ctx.classes, ctx.id),
}));

const siteLogo = define({ args: { width: number, link: flag } }, (ctx) => block('site-logo', {
    width: ctx.num('width'),
    isLink: ctx.bool('link', true),
    ...common(ctx.classes, ctx.id),
}));

const nav = define(
    { args: { overlay: text(['never', 'mobile', 'always']) } },
    (ctx) => block('navigation', {
        overlayMenu: ctx.str('overlay', 'mobile'),
        ...common(ctx.classes, ctx.id),
    }),
);

const searchForm = define(
    { args: { label: text(), button: text(), placeholder: text() } },
    (ctx) => block('search', {
        label: ctx.str('label', 'Search'),
        showLabel: ctx.has('label'),
        buttonText: ctx.str('button', 'Search'),
        placeholder: ctx.str('placeholder'),
        ...common(ctx.classes, ctx.id),
    }),
);

const archiveTitle = define(
    { args: { type: text(['archive', 'search']), prefix: flag } },
    (ctx) => block('query-title', {
        type: ctx.str('type', ctx.route.name === 'search' ? 'search' : 'archive'),
        showPrefix: ctx.bool('prefix', true),
        level: levelOf(ctx.tag) || 1,
        ...common(ctx.classes, ctx.id),
    }),
);

const termDescription = define({}, (ctx) => block('term-description', common(ctx.classes, ctx.id)));

const part = define({ args: { name: text() } }, (ctx) => {
    const name = ctx.str('name');

    if (!name) {
        return ctx.fail('"part" needs the part name: data-slot="part name:header".');
    }

    return block('template-part', {
        slug: name,
        area: name === 'header' || name === 'footer' ? name : undefined,
        tagName: GROUP_TAGS.includes(ctx.tag) ? ctx.tag : 'div',
        ...common(ctx.classes, ctx.id),
    });
});

/** Markers for the main element of a template: they only keep the element. */
const region = define({}, (ctx) => chrome(ctx, ctx.children()));

export const wpSlots: Record<string, SlotDefinition> = {
    // Template regions
    archive: region,
    single: region,
    page: region,
    part,

    // Loops
    posts,
    post,
    pagination,
    'no-results': noResults,
    'archive-title': archiveTitle,
    'term-description': termDescription,

    // Post fields
    title,
    permalink,
    excerpt,
    content,
    image,
    date,
    author,
    'author-name': authorName,
    'author-bio': authorBio,
    avatar,
    terms,
    'comments-count': commentsCount,
    'comments-link': commentsLink,
    'prev-post': navigation('previous'),
    'next-post': navigation('next'),
    'prev-post-title': navigationTitle,
    'next-post-title': navigationTitle,

    // Comments
    comments,
    comment,
    'comments-title': commentsTitle,
    'comment-content': commentContent,
    'comment-reply': commentReply,
    'comment-edit': commentEdit,
    'comment-form': commentForm,

    // Site
    'site-title': siteTitle,
    'site-tagline': siteTagline,
    'site-logo': siteLogo,
    nav,
    'search-form': searchForm,
};
