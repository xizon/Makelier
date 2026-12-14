import {
    parseFragment,
    serializeOuter,
    type DefaultTreeAdapterMap,
} from 'parse5';

import type { 
    HtmlElement, 
    HtmlNode 
} from '../../utils/types.ts';

export function parseHtmlFragment(html: string): HtmlNode[] {
    return parseFragment(html).childNodes as HtmlNode[];
}

export function isElement(node: HtmlNode | undefined | null): node is HtmlElement {
    return !!node && 'tagName' in node;
}

export function isText(node: HtmlNode): node is HtmlNode & { value: string } {
    return node.nodeName === '#text';
}

export function getAttr(el: HtmlElement, name: string): string | undefined {
    return el.attrs.find((attr) => attr.name === name)?.value;
}

export function removeAttr(el: HtmlElement, name: string): void {
    el.attrs = el.attrs.filter((attr) => attr.name !== name);
}

export function classList(el: HtmlElement): string[] {
    return (getAttr(el, 'class') ?? '').split(/\s+/).filter(Boolean);
}

/** `<template>` keeps its children in `content`. */
export function childNodesOf(el: HtmlElement): HtmlNode[] {
    const content = (el as unknown as { content?: { childNodes: HtmlNode[] } }).content;

    return (content ? content.childNodes : el.childNodes) as HtmlNode[];
}

/** Visit every element below `nodes`, in document order. */
export function walkElements(
    nodes: HtmlNode[],
    visit: (el: HtmlElement) => void,
): void {
    for (const node of nodes) {
        if (isElement(node)) {
            visit(node);
            walkElements(childNodesOf(node), visit);
        }
    }
}

export function serializeNode(node: HtmlNode): string {
    return serializeOuter(node as DefaultTreeAdapterMap['node']);
}

export function contains(ancestor: HtmlElement, node: HtmlElement): boolean {
    let current = node.parentNode as HtmlNode | null | undefined;

    while (current) {
        if (current === (ancestor as unknown as HtmlNode)) {
            return true;
        }

        current = (current as { parentNode?: HtmlNode | null }).parentNode;
    }

    return false;
}

/** ` name="value"` for every attribute but `omit`, values escaped. */
export function serializeAttributes(el: HtmlElement, omit: string[] = []): string {
    return el.attrs
        .filter((attr) => !omit.includes(attr.name))
        .map((attr) => (attr.value === ''
            ? ` ${attr.name}`
            : ` ${attr.name}="${attr.value.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"`))
        .join('');
}
