<?php
/**
 * Templates and parts that were made from semantic HTML (data-slot).
 *
 * Their markup is in templates/ and parts/. This file only adds what a
 * template file can not carry: the page's stylesheets and scripts, its body
 * class, the URL tokens inside static HTML, and the posts-per-page count.
 *
 * @package __DOMAIN__
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( '__PFX___current_template_name' ) ) :
	/**
	 * Name of the block template that shows the current request
	 * ("single", "archive", "page-home", ...).
	 *
	 * WordPress resolves the template before wp_head, so this is available
	 * when styles are enqueued.
	 *
	 * @return string
	 */
	function __PFX___current_template_name() {
		$id = isset( $GLOBALS['_wp_current_template_id'] ) ? (string) $GLOBALS['_wp_current_template_id'] : '';

		if ( '' === $id ) {
			return '';
		}

		$position = strpos( $id, '//' );

		return false === $position ? $id : substr( $id, $position + 2 );
	}
endif;

if ( ! function_exists( '__PFX___semantic_active' ) ) :
	/**
	 * The semantic pages in use now: every part, and the current template.
	 *
	 * @return array[]
	 */
	function __PFX___semantic_active() {
		$current = __PFX___current_template_name();
		$active  = array();

		foreach ( __PFX___semantic_pages() as $key => $page ) {
			if ( 'part' === $page['kind'] || ( '' !== $current && 'template:' . $current === $key ) ) {
				$active[ $key ] = $page;
			}
		}

		return $active;
	}
endif;

if ( ! function_exists( '__PFX___enqueue_semantic_assets' ) ) :
	/**
	 * Loads the stylesheets and scripts of the current template and the parts.
	 *
	 * @return void
	 */
	function __PFX___enqueue_semantic_assets() {
		$active = __PFX___semantic_active();

		if ( empty( $active ) ) {
			return;
		}

		foreach ( __PFX___externals() as $library ) {
			wp_enqueue_script(
				'__DOMAIN__-' . $library['handle'],
				__CONST___URI . '/' . $library['file'],
				array(),
				$library['ver'],
				true
			);
		}

		foreach ( $active as $key => $page ) {
			$id = sanitize_key( str_replace( ':', '-', $key ) );

			foreach ( $page['css'] as $index => $file ) {
				wp_enqueue_style( '__DOMAIN__-' . $id . '-' . $index, __CONST___URI . '/' . $file, array(), __CONST___VERSION );
			}

			foreach ( $page['js'] as $index => $file ) {
				wp_enqueue_script_module( '__DOMAIN__-' . $id . '-' . $index, __CONST___URI . '/' . $file, array(), __CONST___VERSION );
			}
		}
	}
endif;
add_action( 'wp_enqueue_scripts', '__PFX___enqueue_semantic_assets' );

if ( ! function_exists( '__PFX___semantic_body_class' ) ) :
	/**
	 * Adds the body class of the page the current template was made from.
	 *
	 * @param string[] $classes Body classes.
	 * @return string[]
	 */
	function __PFX___semantic_body_class( $classes ) {
		foreach ( __PFX___semantic_active() as $page ) {
			if ( 'template' === $page['kind'] ) {
				$classes = array_merge( $classes, array_filter( explode( ' ', $page['body_class'] ) ) );
			}
		}

		return $classes;
	}
endif;
add_filter( 'body_class', '__PFX___semantic_body_class' );

if ( ! function_exists( '__PFX___semantic_html_block' ) ) :
	/**
	 * Static HTML of templates and parts is a Custom HTML block: URL tokens
	 * ({{MKL_THEME_URI}}, {{MKL_PAGE:slug}}) are replaced when it renders.
	 *
	 * @param string $content Block HTML.
	 * @return string
	 */
	function __PFX___semantic_html_block( $content ) {
		return __PFX___resolve_tokens( $content );
	}
endif;
add_filter( 'render_block_core/html', '__PFX___semantic_html_block' );

if ( ! function_exists( '__PFX___semantic_main_query' ) ) :
	/**
	 * Applies "posts per:N" of a template that uses the main query.
	 *
	 * WordPress takes the count of the main query from Settings > Reading, so
	 * a count written in the template would be ignored. The most specific
	 * template that sets one wins, like the template hierarchy.
	 *
	 * @param WP_Query $query The query.
	 * @return void
	 */
	function __PFX___semantic_main_query( $query ) {
		if ( is_admin() || ! $query->is_main_query() ) {
			return;
		}

		$counts = __PFX___semantic_per_page();

		if ( empty( $counts ) ) {
			return;
		}

		$chain = array();

		if ( $query->is_search() ) {
			$chain[] = 'search';
		}

		if ( $query->is_author() ) {
			$chain[] = 'author';
		}

		if ( $query->is_category() ) {
			$chain[] = 'category';
		}

		if ( $query->is_tag() ) {
			$chain[] = 'tag';
		}

		if ( $query->is_tax() ) {
			$chain[] = 'taxonomy';
		}

		if ( $query->is_date() ) {
			$chain[] = 'date';
		}

		if ( $query->is_archive() ) {
			$chain[] = 'archive';
		}

		if ( $query->is_home() ) {
			$chain[] = 'home';
		}

		$chain[] = 'index';

		foreach ( $chain as $name ) {
			if ( isset( $counts[ $name ] ) ) {
				$query->set( 'posts_per_page', (int) $counts[ $name ] );
				return;
			}
		}
	}
endif;
add_action( 'pre_get_posts', '__PFX___semantic_main_query' );
