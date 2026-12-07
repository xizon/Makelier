<?php
/**
 * Page content: project data, URL tokens and page rendering.
 *
 * The exported pages are stored as HTML with two tokens, so they keep
 * working when the site URL or the permalink structure changes:
 *
 *   {{MKL_THEME_URI}}   the theme URL
 *   {{MKL_PAGE:slug}}   the URL of an exported page
 *
 * @package __DOMAIN__
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * Comment that marks the saved page HTML as made for this export.
 *
 * @return string
 */
function __PFX___snapshot_prefix() {
	return '<!--mkl:v=' . __PFX___export_hash() . '-->';
}

/**
 * The Editor project (data/project.json), the same file the HTML Editor
 * writes: Block definitions and the Block instances of every page.
 *
 * @param bool $assoc Return arrays (true) or objects (false).
 * @return array|object
 */
function __PFX___project( $assoc = true ) {
	static $cache = array();

	$key = $assoc ? 'array' : 'object';

	if ( ! isset( $cache[ $key ] ) ) {
		$data          = wp_json_file_decode( __CONST___DIR . '/data/project.json', array( 'associative' => $assoc ) );
		$cache[ $key ] = null === $data ? ( $assoc ? array() : new stdClass() ) : $data;
	}

	return $cache[ $key ];
}

/**
 * The slug of the exported page that has this output file name.
 *
 * @param string $file File name, e.g. "about.html".
 * @return string|null
 */
function __PFX___slug_for_file( $file ) {
	foreach ( __PFX___pages() as $slug => $page ) {
		if ( $page['file'] === $file ) {
			return $slug;
		}
	}

	return null;
}

/**
 * URL of an exported page.
 *
 * @param string $slug Page slug.
 * @return string
 */
function __PFX___page_url( $slug ) {
	static $cache = array();

	if ( isset( $cache[ $slug ] ) ) {
		return $cache[ $slug ];
	}

	$pages = __PFX___pages();
	$url   = '';

	if ( isset( $pages[ $slug ] ) && $pages[ $slug ]['front'] ) {
		$url = home_url( '/' );
	} else {
		$wp_slug = isset( $pages[ $slug ] ) ? $pages[ $slug ]['wp_slug'] : $slug;
		$page    = get_page_by_path( $wp_slug );
		$url     = ( $page && 'publish' === $page->post_status )
			? get_permalink( $page )
			: home_url( '/' . $wp_slug . '/' );
	}

	$cache[ $slug ] = $url;

	return $url;
}

/**
 * Replaces the URL tokens of a string.
 *
 * @param mixed $value    Any value; only strings are changed.
 * @param bool  $for_html True when the result is printed in HTML.
 * @return mixed
 */
function __PFX___resolve_tokens( $value, $for_html = true ) {
	if ( ! is_string( $value ) || false === strpos( $value, '{{MKL_' ) ) {
		return $value;
	}

	$value = str_replace( '{{MKL_THEME_URI}}', untrailingslashit( __CONST___URI ), $value );

	return preg_replace_callback(
		'/\{\{MKL_PAGE:([a-z0-9_-]+)\}\}/',
		static function ( $matches ) use ( $for_html ) {
			$url = __PFX___page_url( $matches[1] );

			return $for_html ? esc_url( $url ) : $url;
		},
		$value
	);
}

/**
 * Replaces the URL tokens inside any array / object (for JSON data).
 *
 * @param mixed $value Data.
 * @return mixed
 */
function __PFX___resolve_deep( $value ) {
	return map_deep(
		$value,
		static function ( $item ) {
			return __PFX___resolve_tokens( $item, false );
		}
	);
}

/**
 * The page as exported (data/pages/<slug>.html), with Block ID markers.
 *
 * @param string $slug Page slug.
 * @return string
 */
function __PFX___default_html( $slug ) {
	static $cache = array();

	if ( ! isset( $cache[ $slug ] ) ) {
		$file = __CONST___DIR . '/data/pages/' . sanitize_file_name( $slug ) . '.html';

		// phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents
		$cache[ $slug ] = is_readable( $file ) ? (string) file_get_contents( $file ) : '';
	}

	return $cache[ $slug ];
}

/**
 * Option / Customizer setting that holds the edited page HTML.
 *
 * @param string $slug Page slug.
 * @return string
 */
function __PFX___snapshot_id( $slug ) {
	return '__PFX___html__' . $slug;
}

/**
 * The page HTML to print.
 *
 * - Customizer preview: the exported page. The preview script re-renders
 *   the edited Blocks in the browser, so it needs the original markup.
 * - Front end: the HTML saved by the Customizer, when it was made for this
 *   export; otherwise the exported page.
 *
 * @param string $slug Page slug.
 * @return string
 */
function __PFX___render_page( $slug ) {
	$pages = __PFX___pages();

	if ( ! isset( $pages[ $slug ] ) ) {
		return '';
	}

	$html = __PFX___default_html( $slug );

	if ( ! is_customize_preview() ) {
		$saved  = get_option( __PFX___snapshot_id( $slug ), '' );
		$prefix = __PFX___snapshot_prefix();

		if ( is_string( $saved ) && 0 === strpos( $saved, $prefix ) ) {
			$html = substr( $saved, strlen( $prefix ) );
		}

		// Block IDs are only needed by the live preview.
		$html = preg_replace( '/\sdata-block-id="[^"]*"/', '', $html );
	}

	// The markers let the preview script find the page without a wrapper element.
	return "<!--mkl:page:{$slug}:start-->\n" . __PFX___resolve_tokens( $html ) . "\n<!--mkl:page:{$slug}:end-->";
}

/**
 * The exported page that is shown by the current request.
 *
 * @return string|null Page slug.
 */
function __PFX___current_page_slug() {
	$pages = __PFX___pages();

	if ( is_front_page() ) {
		foreach ( $pages as $slug => $page ) {
			if ( $page['front'] ) {
				return $slug;
			}
		}
	}

	if ( is_page() ) {
		$post = get_queried_object();

		if ( $post instanceof WP_Post ) {
			// An exported page whose folder is "page-<slug>" is the WordPress page "<slug>".
			foreach ( $pages as $slug => $page ) {
				if ( $page['wp_slug'] === $post->post_name ) {
					return $slug;
				}
			}
		}
	}

	return null;
}
