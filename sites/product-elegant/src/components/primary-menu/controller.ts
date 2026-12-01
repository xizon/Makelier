
import { gsap } from 'gsap';

import {
    createScrollNavigation,
    type ScrollNavigation,
} from './_scripts/block-navigation.ts';

export function mount(element: HTMLElement | null): (() => void) | void {
    if (!element) return;

    const offsetTarget = element.dataset.offsetTarget;
    const extraOffset = Number(element.dataset.offset) || 0;

    const shouldReturnToTop = Boolean(window.location.hash);

    if (shouldReturnToTop) {
        window.history.replaceState(
            window.history.state,
            '',
            `${window.location.pathname}${window.location.search}`
        );
    }

    const menu = element.querySelector<HTMLElement>(
        '.mkl-primary-menu__list'
    );

    const indicator = element.querySelector<HTMLElement>(
        '.mkl-primary-menu__indicator'
    );

    const links = Array.from(
        element.querySelectorAll<HTMLAnchorElement>(
            '.mkl-primary-menu__link'
        )
    );

    const hamburger = element.querySelector<HTMLButtonElement>(
        '.mkl-primary-menu__hamburger'
    );

    if (!menu || !indicator || links.length === 0) return;

    const handleHamburgerClick = (event: MouseEvent) => {
        event.preventDefault();
        event.stopPropagation();

        menu.parentElement?.classList.toggle('is-open');
    };

    if (hamburger) {
        hamburger.addEventListener('click', handleHamburgerClick);
    } else {
        console.warn('Hamburger element not found!');
    }

    const reduceMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)'
    ).matches;

    let activeLink: HTMLAnchorElement | null = null;
    let hoveredLink: HTMLAnchorElement | null = null;
    let hasReturnedToTop = false;

    const getScrollOffset = () => {
        const target = offsetTarget
            ? document.querySelector<HTMLElement>(offsetTarget)
            : null;

        return (
            (target?.getBoundingClientRect().height ?? 0)
            + extraOffset
        );
    };

    const collectTargetIds = (): string[] => {
        const idsFromLinks = links
            .map((link) => link.getAttribute('href')?.trim() ?? '')
            .filter((href) => href.startsWith('#') && href.length > 1)
            .map((href) => href.slice(1));

        return Array.from(new Set(idsFromLinks));
    };

    const getPageLink = () => {
        const pathname = window.location.pathname;

        return links.find((link) => {
            const page = link.dataset.page;
            return page && pathname.includes(`${page}.html`);
        }) ?? null;
    };

    const moveIndicator = (
        link: HTMLAnchorElement,
        immediate = false
    ) => {
        const menuRect = menu.getBoundingClientRect();
        const linkRect = link.getBoundingClientRect();

        const x = linkRect.left - menuRect.left;
        const y = linkRect.top - menuRect.top;

        gsap.killTweensOf(indicator);

        gsap.to(indicator, {
            x,
            y,
            width: linkRect.width,
            height: linkRect.height,
            opacity: 1,
            duration: immediate || reduceMotion ? 0 : 0.65,
            ease: 'power3.inOut',
            overwrite: true,
        });
    };

    const applyActiveLink = (
        targetLink: HTMLAnchorElement | null,
        ariaValue: 'page' | 'location' = 'location'
    ) => {
        activeLink = targetLink;

        links.forEach((item) => {
            const active = item === targetLink;

            item.classList.toggle('is-active', active);

            if (active) {
                item.setAttribute('aria-current', ariaValue);
            } else {
                item.removeAttribute('aria-current');
            }
        });
    };

    const updateHash = (id: string) => {
        const hash = `#${id}`;

        if (window.location.hash === hash) return;

        window.history.replaceState(
            window.history.state,
            '',
            `${window.location.pathname}${window.location.search}${hash}`
        );
    };

    const handleEnter = (event: Event) => {
        const link = event.currentTarget as HTMLAnchorElement;

        hoveredLink = link;
        moveIndicator(link);
    };

    const handleLeave = () => {
        hoveredLink = null;

        if (activeLink) {
            moveIndicator(activeLink);
        } else {
            gsap.to(indicator, {
                opacity: 0,
                duration: 0.25,
                ease: 'power2.out',
            });
        }
    };

    activeLink =
        links.find((link) => link.classList.contains('is-active'))
        ?? getPageLink();

    const linkClickHandlerMap = new Map<
        HTMLAnchorElement,
        (event: MouseEvent) => void
    >();

    // Initialize shared scroll navigation.
    const scrollNavigation: ScrollNavigation = createScrollNavigation(
        window,
        {
            getTargetIds: collectTargetIds,

            getTargetElement: (id) => document.getElementById(id),

            getScrollOffset,

            threshold: 0.3,

            prepareInitialCapture: async () => {
                if (!shouldReturnToTop || hasReturnedToTop) {
                    return;
                }

                hasReturnedToTop = true;

                window.scrollTo({
                    top: 0,
                    left: 0,
                    behavior: 'instant',
                });

                await new Promise<void>((resolve) => {
                    requestAnimationFrame(() => {
                        requestAnimationFrame(() => {
                            resolve();
                        });
                    });
                });
            },

            onActiveChange: (id) => {
                const link = links.find(
                    (item) => item.getAttribute('href') === `#${id}`
                );

                if (!link) return;

                updateHash(id);

                if (link !== activeLink) {
                    applyActiveLink(link, 'location');

                    if (!hoveredLink) {
                        moveIndicator(link);
                    }
                }
            },
        },
    );

    links.forEach((link) => {
        const isActive = link === activeLink;

        link.classList.toggle('is-active', isActive);

        if (isActive) {
            link.setAttribute('aria-current', 'page');
        } else {
            link.removeAttribute('aria-current');
        }

        link.addEventListener('mouseenter', handleEnter);
        link.addEventListener('focus', handleEnter);

        const handleLinkClick = (event: MouseEvent) => {
            const href = link.getAttribute('href') ?? '';

            if (!href.startsWith('#') || href.length < 2) {
                return;
            }

            const targetId = href.slice(1);
            const target = document.getElementById(targetId);

            if (!target) return;

            event.preventDefault();

            menu.parentElement?.classList.remove('is-open');

            scrollNavigation.scrollTo(targetId);

            applyActiveLink(link, 'location');
            moveIndicator(link);

            history.replaceState(null, '', href);
        };

        link.addEventListener('click', handleLinkClick);
        linkClickHandlerMap.set(link, handleLinkClick);
    });

    menu.addEventListener('mouseleave', handleLeave);

    if (activeLink) {
        moveIndicator(activeLink, true);
    }

    const handleResize = () => {
        const target = hoveredLink ?? activeLink;

        if (target) {
            moveIndicator(target, true);
        }

        // The shared utility refreshes the cache only when appropriate.
        scrollNavigation.refresh();
    };

    window.addEventListener('resize', handleResize);

    return () => {
        scrollNavigation.destroy();

        if (hamburger) {
            hamburger.removeEventListener('click', handleHamburgerClick);
        }

        links.forEach((link) => {
            link.removeEventListener('mouseenter', handleEnter);
            link.removeEventListener('focus', handleEnter);

            const clickHandler = linkClickHandlerMap.get(link);

            if (clickHandler) {
                link.removeEventListener('click', clickHandler);
            }
        });

        menu.removeEventListener('mouseleave', handleLeave);
        window.removeEventListener('resize', handleResize);

        gsap.killTweensOf(indicator);
    };
}
