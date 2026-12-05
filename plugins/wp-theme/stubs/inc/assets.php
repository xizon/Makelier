<?php
/**
 * Front-end assets: the exported site's own CSS and scripts, per page.
 *
 * @package __DOMAIN__
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! function_exists( '__PFX___enqueue_assets' ) ) :
	/**
	 * Loads the stylesheets and scripts that the exported page was built with.
	 *
	 * @return void
	 */
	function __PFX___enqueue_assets() {
		$slug = __PFX___current_page_slug();

		if ( ! $slug ) {
			return;
		}

		$pages = __PFX___pages();
		$page  = $pages[ $slug ];

		// External libraries (GSAP, Swiper, ...) are plain scripts that
		// set a global, so they have to be loaded before the page module.
		foreach ( __PFX___externals() as $library ) {
			wp_enqueue_script(
				'__DOMAIN__-' . $library['handle'],
				__CONST___URI . '/' . $library['file'],
				array(),
				$library['ver'],
				true
			);
		}

		foreach ( $page['css'] as $index => $file ) {
			wp_enqueue_style(
				'__DOMAIN__-' . $slug . '-' . $index,
				__CONST___URI . '/' . $file,
				array(),
				__CONST___VERSION
			);
		}

		foreach ( $page['js'] as $index => $file ) {
			wp_enqueue_script_module(
				'__DOMAIN__-' . $slug . '-' . $index,
				__CONST___URI . '/' . $file,
				array(),
				__CONST___VERSION
			);
		}
	}
endif;
add_action( 'wp_enqueue_scripts', '__PFX___enqueue_assets' );

if ( ! function_exists( '__PFX___enqueue_preview' ) ) :
	/**
	 * Loads the live-preview script inside the Customizer preview.
	 *
	 * @return void
	 */
	function __PFX___enqueue_preview() {
		if ( ! is_customize_preview() ) {
			return;
		}

		$slug = __PFX___current_page_slug();
		$data = $slug ? __PFX___preview_data( $slug ) : null;

		if ( ! $data ) {
			return;
		}

		wp_enqueue_script(
			'__DOMAIN__-customizer-preview',
			__CONST___URI . '/assets/js/customizer-preview.js',
			array( 'customize-preview' ),
			__CONST___VERSION,
			true
		);

		// JSON_HEX_TAG keeps "</script>" inside the page HTML from ending the tag.
		wp_add_inline_script(
			'__DOMAIN__-customizer-preview',
			'window.MakelierTheme = ' . wp_json_encode( $data, JSON_HEX_TAG | JSON_HEX_AMP | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE ) . ';',
			'before'
		);
	}
endif;
add_action( 'wp_enqueue_scripts', '__PFX___enqueue_preview', 20 );
