<?php
/**
 * Theme setup: supports, pages created on activation, head output.
 *
 * @package __DOMAIN__
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( '__PFX___setup' ) ) :
	/**
	 * Sets up theme defaults and registers support for WordPress features.
	 *
	 * @return void
	 */
	function __PFX___setup() {
		// Translations: languages/<locale>.mo (see languages/__DOMAIN__.pot).
		load_theme_textdomain( '__DOMAIN__', __CONST___DIR . '/languages' );

		add_theme_support( 'wp-block-styles' );
		add_theme_support( 'responsive-embeds' );
		add_theme_support( 'post-thumbnails' );
		add_theme_support( 'automatic-feed-links' );
		add_theme_support(
			'html5',
			array( 'comment-list', 'comment-form', 'search-form', 'gallery', 'caption', 'style', 'script' )
		);
	}
endif;
add_action( 'after_setup_theme', '__PFX___setup' );

if ( ! function_exists( '__PFX___create_pages' ) ) :
	/**
	 * Creates one WordPress page per exported page (same slug), makes the
	 * exported home page the static front page, and creates the "Posts page"
	 * (Settings > Reading) so the blog keeps a place of its own.
	 *
	 * Existing pages are never changed.
	 *
	 * @return void
	 */
	function __PFX___create_pages() {
		$front_id = 0;

		foreach ( __PFX___pages() as $slug => $page ) {
			$existing = get_page_by_path( $page['wp_slug'] );

			if ( $existing && 'trash' !== $existing->post_status ) {
				if ( $page['front'] ) {
					$front_id = $existing->ID;
				}

				continue;
			}

			$page_id = wp_insert_post(
				array(
					'post_type'    => 'page',
					'post_status'  => 'publish',
					'post_title'   => $page['title'],
					'post_name'    => $page['wp_slug'],
					'post_content' => '',
				)
			);

			if ( $page['front'] && $page_id && ! is_wp_error( $page_id ) ) {
				$front_id = $page_id;
			}
		}

		if ( $front_id && ( 'page' !== get_option( 'show_on_front' ) || ! get_option( 'page_on_front' ) ) ) {
			update_option( 'show_on_front', 'page' );
			update_option( 'page_on_front', $front_id );
		}

		__PFX___create_posts_page();
	}
endif;
add_action( 'after_switch_theme', '__PFX___create_pages' );

if ( ! function_exists( '__PFX___create_posts_page' ) ) :
	/**
	 * Creates the "Posts page" and selects it (Settings > Reading).
	 *
	 * Only needed when a static front page is used: without a Posts page the
	 * blog would have no URL. A Posts page the site already has is kept.
	 *
	 * @return void
	 */
	function __PFX___create_posts_page() {
		$front_id = (int) get_option( 'page_on_front' );

		if ( ! $front_id || 'page' !== get_option( 'show_on_front' ) ) {
			return;
		}

		$current = (int) get_option( 'page_for_posts' );

		if ( $current && $current !== $front_id && 'page' === get_post_type( $current ) && 'trash' !== get_post_status( $current ) ) {
			return;
		}

		// The first slug that is not taken by an exported page.
		$exported = array_values( wp_list_pluck( __PFX___pages(), 'wp_slug' ) );
		$slug     = '';

		foreach ( array( 'blog', 'posts', 'news', 'articles' ) as $candidate ) {
			if ( ! in_array( $candidate, $exported, true ) ) {
				$slug = $candidate;
				break;
			}
		}

		if ( '' === $slug ) {
			return;
		}

		$existing = get_page_by_path( $slug );

		if ( $existing && 'trash' !== $existing->post_status ) {
			$posts_id = $existing->ID;
		} else {
			$posts_id = wp_insert_post(
				array(
					'post_type'    => 'page',
					'post_status'  => 'publish',
					'post_title'   => __( 'Blog', '__DOMAIN__' ),
					'post_name'    => $slug,
					'post_content' => '',
				)
			);
		}

		if ( $posts_id && ! is_wp_error( $posts_id ) && (int) $posts_id !== $front_id ) {
			update_option( 'page_for_posts', $posts_id );
		}
	}
endif;

if ( ! function_exists( '__PFX___body_class' ) ) :
	/**
	 * Adds the exported page's own body class.
	 *
	 * @param string[] $classes Body classes.
	 * @return string[]
	 */
	function __PFX___body_class( $classes ) {
		$slug = __PFX___current_page_slug();

		if ( $slug ) {
			$pages   = __PFX___pages();
			$classes = array_merge( $classes, array_filter( explode( ' ', $pages[ $slug ]['body_class'] ) ) );
		}

		return $classes;
	}
endif;
add_filter( 'body_class', '__PFX___body_class' );

if ( ! function_exists( '__PFX___head_meta' ) ) :
	/**
	 * Prints the exported page's SEO meta tags (description, Open Graph, ...).
	 *
	 * @return void
	 */
	function __PFX___head_meta() {
		$slug = __PFX___current_page_slug();

		if ( ! $slug ) {
			return;
		}

		$pages = __PFX___pages();

		foreach ( $pages[ $slug ]['meta'] as $meta ) {
			printf(
				'<meta %1$s="%2$s" content="%3$s" />' . "\n",
				'property' === $meta['attr'] ? 'property' : 'name',
				esc_attr( $meta['key'] ),
				esc_attr( __PFX___resolve_tokens( $meta['content'] ) )
			);
		}
	}
endif;
add_action( 'wp_head', '__PFX___head_meta', 5 );
