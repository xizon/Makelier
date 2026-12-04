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
	 * Creates one WordPress page per exported page (same slug), and makes
	 * the exported home page the static front page.
	 *
	 * Existing pages are never changed.
	 *
	 * @return void
	 */
	function __PFX___create_pages() {
		$front_id = 0;

		foreach ( __PFX___pages() as $slug => $page ) {
			$existing = get_page_by_path( $slug );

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
					'post_name'    => $slug,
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
	}
endif;
add_action( 'after_switch_theme', '__PFX___create_pages' );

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
