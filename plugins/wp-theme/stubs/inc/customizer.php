<?php
/**
 * Customizer: one panel per page, one section per Block, one control per
 * attribute, all registered from data/project.json (the project file of
 * the HTML Editor).
 *
 *   Panel    "Page: About"
 *   Section  "Hero 1"                  (a Block instance of that page)
 *   Control  "Title", "Image", ...     (an attribute of the Block)
 *
 * Every control is a `postMessage` setting: the preview script re-renders
 * the one Block that changed, without reloading the page.
 *
 * @package __DOMAIN__
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/**
 * ID of the setting of one attribute.
 *
 * It is a multidimensional theme_mod: __PFX__[page][block][attribute].
 *
 * @param string $page_slug Page slug.
 * @param string $block_id  Block instance ID.
 * @param string $name      Attribute name.
 * @return string
 */
function __PFX___setting_id( $page_slug, $block_id, $name ) {
	return '__PFX__[' . $page_slug . '][' . $block_id . '][' . $name . ']';
}

/**
 * Value of an attribute the Block instance has no value for.
 *
 * Used only as the control's starting value; while it is unchanged the
 * Template's own default applies (see `present` below).
 *
 * @param array $config Attribute config.
 * @return mixed
 */
function __PFX___fallback_value( $config ) {
	if ( array_key_exists( 'default', $config ) ) {
		return $config['default'];
	}

	if ( ! empty( $config['enum'] ) ) {
		return $config['enum'][0];
	}

	$type = is_array( $config['type'] ) ? $config['type'][0] : $config['type'];

	switch ( $type ) {
		case 'number':
			return isset( $config['min'] ) ? $config['min'] : 0;
		case 'boolean':
			return false;
		case 'array':
			return array();
		case 'object':
			$object = array();

			foreach ( isset( $config['properties'] ) ? $config['properties'] : array() as $key => $property ) {
				$object[ $key ] = __PFX___fallback_value( $property );
			}

			return $object;
		default:
			return '';
	}
}

/**
 * For every attribute of a Block instance: its setting ID, whether the
 * instance had a value, and the starting value of the setting.
 *
 * Shared by the Customizer registration and the preview data, so both
 * agree on what "unchanged" means.
 *
 * @param string $page_slug Page slug.
 * @param array  $instance  Block instance from the project.
 * @param array  $definition Block definition from the project.
 * @return array[]
 */
function __PFX___setting_map( $page_slug, $instance, $definition ) {
	$map        = array();
	$attributes = isset( $definition['config']['attributes'] ) ? $definition['config']['attributes'] : array();
	$values     = isset( $instance['attributes'] ) && is_array( $instance['attributes'] ) ? $instance['attributes'] : array();

	foreach ( $attributes as $name => $config ) {
		$present = array_key_exists( $name, $values );

		$map[ $name ] = array(
			'id'      => __PFX___setting_id( $page_slug, $instance['id'], $name ),
			'present' => $present,
			'default' => __PFX___resolve_deep( $present ? $values[ $name ] : __PFX___fallback_value( $config ) ),
		);
	}

	return $map;
}

/**
 * Sanitizes the value of an attribute, following its config.
 *
 * @param mixed $value  Value from the control.
 * @param array $config Attribute config.
 * @return mixed
 */
function __PFX___sanitize_value( $value, $config ) {
	$ui = isset( $config['ui'] ) ? $config['ui'] : 'text';

	if ( ! empty( $config['enum'] ) ) {
		foreach ( $config['enum'] as $item ) {
			if ( (string) $item === (string) $value ) {
				return $item;
			}
		}

		return $config['enum'][0];
	}

	switch ( $ui ) {
		case 'object':
			$value = is_array( $value ) ? $value : array();

			if ( empty( $config['properties'] ) ) {
				return map_deep( $value, 'sanitize_text_field' );
			}

			$object = array();

			foreach ( $config['properties'] as $key => $property ) {
				if ( array_key_exists( $key, $value ) ) {
					$object[ $key ] = __PFX___sanitize_value( $value[ $key ], $property );
				}
			}

			return $object;

		case 'array':
			$value = is_array( $value ) ? array_values( $value ) : array();

			if ( empty( $config['items'] ) ) {
				return map_deep( $value, 'sanitize_text_field' );
			}

			$items = array();

			foreach ( $value as $item ) {
				$items[] = __PFX___sanitize_value( $item, $config['items'] );
			}

			return $items;

		case 'checkbox':
			return rest_sanitize_boolean( $value );

		case 'number':
		case 'range':
			$min = isset( $config['min'] ) ? $config['min'] : null;
			$max = isset( $config['max'] ) ? $config['max'] : null;

			if ( ! is_numeric( $value ) ) {
				return null !== $min ? $min : 0;
			}

			$number = $value + 0;

			if ( null !== $min && $number < $min ) {
				$number = $min;
			}

			if ( null !== $max && $number > $max ) {
				$number = $max;
			}

			return $number;

		case 'textarea':
			return sanitize_textarea_field( is_scalar( $value ) ? (string) $value : '' );

		case 'html':
		case 'icon':
			$html = is_scalar( $value ) ? (string) $value : '';

			return current_user_can( 'unfiltered_html' ) ? $html : wp_kses_post( $html );

		case 'color':
			$color = is_scalar( $value ) ? trim( (string) $value ) : '';

			if ( '' === $color || preg_match( '/^(#[0-9a-fA-F]{3,8}|[a-zA-Z]+|(rgb|hsl|hwb|lab|lch|oklab|oklch|color)a?\([^;{}<>]*\)|var\(--[A-Za-z0-9_-]+\))$/', $color ) ) {
				return $color;
			}

			return '';

		case 'image':
		case 'video':
			return is_string( $value ) ? esc_url_raw( $value ) : '';

		default:
			return sanitize_text_field( is_scalar( $value ) ? (string) $value : '' );
	}
}

/**
 * Builds the sanitize callback of one attribute.
 *
 * @param array $config Attribute config.
 * @return callable
 */
function __PFX___sanitizer( $config ) {
	return static function ( $value ) use ( $config ) {
		return __PFX___sanitize_value( $value, $config );
	};
}

/**
 * Sanitizes the saved page HTML.
 *
 * Only HTML made by the preview script for this export is accepted, and
 * only from users who may publish unfiltered HTML (on multisite, super
 * admins): the HTML is printed as is.
 *
 * @param mixed $value Page HTML.
 * @return string
 */
function __PFX___sanitize_snapshot( $value ) {
	if ( ! is_string( $value ) || '' === $value || 0 !== strpos( $value, '<!--mkl:v=' ) ) {
		return '';
	}

	return current_user_can( 'unfiltered_html' ) ? $value : '';
}

/**
 * Title of the section of a Block instance: "Hero 1".
 *
 * @param array $definition Block definition.
 * @param array $instance   Block instance.
 * @return string
 */
function __PFX___section_title( $definition, $instance ) {
	$title = isset( $definition['title'] ) ? $definition['title'] : $instance['name'];

	if ( preg_match( '/-(\d+)$/', $instance['id'], $matches ) ) {
		return $title . ' ' . (int) $matches[1];
	}

	return $title;
}

/**
 * Registers the section and the controls of one Block instance.
 *
 * @param WP_Customize_Manager $wp_customize Customizer.
 * @param string               $panel_id     Panel ID.
 * @param string               $page_slug    Page slug.
 * @param array                $instance     Block instance.
 * @param array                $definition   Block definition.
 * @return void
 */
function __PFX___add_instance( $wp_customize, $panel_id, $page_slug, $instance, $definition ) {
	$attributes = isset( $definition['config']['attributes'] ) ? $definition['config']['attributes'] : array();

	if ( empty( $attributes ) ) {
		return;
	}

	$section_id = '__PFX___section_' . $page_slug . '_' . $instance['id'];

	$wp_customize->add_section(
		$section_id,
		array(
			'title'      => __PFX___section_title( $definition, $instance ),
			'panel'      => $panel_id,
			'capability' => 'edit_theme_options',
		)
	);

	$map      = __PFX___setting_map( $page_slug, $instance, $definition );
	$priority = 10;

	foreach ( $attributes as $name => $config ) {
		$setting_id = $map[ $name ]['id'];
		$ui         = isset( $config['ui'] ) ? $config['ui'] : 'text';

		$wp_customize->add_setting(
			$setting_id,
			array(
				'type'              => 'theme_mod',
				'default'           => $map[ $name ]['default'],
				'transport'         => 'postMessage',
				'capability'        => 'edit_theme_options',
				'sanitize_callback' => __PFX___sanitizer( $config ),
			)
		);

		$args = array(
			'label'       => ! empty( $config['label'] ) ? $config['label'] : ucfirst( trim( preg_replace( '/[_-]+|(?<=[a-z0-9])(?=[A-Z])/', ' ', $name ) ) ),
			'description' => ! empty( $config['help'] ) ? $config['help'] : '',
			'section'     => $section_id,
			'settings'    => $setting_id,
			'priority'    => $priority++,
		);

		switch ( $ui ) {
			case 'object':
			case 'array':
				$args['attr_config'] = $config;

				$wp_customize->add_control( new __CLS___Structured_Control( $wp_customize, $setting_id, $args ) );
				break;

			case 'html':
				$wp_customize->add_control( new __CLS___Html_Control( $wp_customize, $setting_id, $args ) );
				break;

			case 'image':
				$wp_customize->add_control( new WP_Customize_Image_Control( $wp_customize, $setting_id, $args ) );
				break;

			case 'video':
				$args['mime_type'] = 'video';

				$wp_customize->add_control( new WP_Customize_Upload_Control( $wp_customize, $setting_id, $args ) );
				break;

			case 'color':
				// The color picker only handles hex colors.
				if ( is_string( $map[ $name ]['default'] ) && preg_match( '/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/', $map[ $name ]['default'] ) ) {
					$wp_customize->add_control( new WP_Customize_Color_Control( $wp_customize, $setting_id, $args ) );
					break;
				}

				$args['type'] = 'text';

				$wp_customize->add_control( new WP_Customize_Control( $wp_customize, $setting_id, $args ) );
				break;

			case 'select':
			case 'radio':
				$choices = array();

				foreach ( $config['enum'] as $item ) {
					$choices[ (string) $item ] = (string) $item;
				}

				$args['type']    = $ui;
				$args['choices'] = $choices;

				$wp_customize->add_control( new WP_Customize_Control( $wp_customize, $setting_id, $args ) );
				break;

			case 'number':
			case 'range':
				$args['type']        = $ui;
				$args['input_attrs'] = array_filter(
					array(
						'min'  => isset( $config['min'] ) ? $config['min'] : null,
						'max'  => isset( $config['max'] ) ? $config['max'] : null,
						'step' => isset( $config['step'] ) ? $config['step'] : null,
					),
					static function ( $item ) {
						return null !== $item;
					}
				);

				$wp_customize->add_control( new WP_Customize_Control( $wp_customize, $setting_id, $args ) );
				break;

			default:
				$args['type'] = in_array( $ui, array( 'textarea', 'icon' ), true )
					? 'textarea'
					: ( 'checkbox' === $ui ? 'checkbox' : 'text' );

				$wp_customize->add_control( new WP_Customize_Control( $wp_customize, $setting_id, $args ) );
		}
	}
}

if ( ! function_exists( '__PFX___customize_register' ) ) :
	/**
	 * Registers all panels, sections, settings and controls.
	 *
	 * @param WP_Customize_Manager $wp_customize Customizer.
	 * @return void
	 */
	function __PFX___customize_register( $wp_customize ) {
		require_once __CONST___DIR . '/inc/customizer-classes.php';

		$project = __PFX___project( true );
		$pages   = __PFX___pages();

		if ( empty( $project['pages'] ) || empty( $project['blocks'] ) ) {
			return;
		}

		$definitions = array();

		foreach ( $project['blocks'] as $block ) {
			$definitions[ $block['name'] ] = $block;
		}

		$priority = 30;

		foreach ( $project['pages'] as $editor_page ) {
			$slug = __PFX___slug_for_file( $editor_page['path'] );

			if ( null === $slug || empty( $editor_page['blocks'] ) ) {
				continue;
			}

			$panel_id = '__PFX___panel_' . $slug;

			$wp_customize->add_panel(
				$panel_id,
				array(
					/* translators: %s: page title. */
					'title'       => sprintf( __( 'Page: %s', '__DOMAIN__' ), $pages[ $slug ]['title'] ),
					'description' => __( 'Edit the content of this page. Changes appear in the preview right away.', '__DOMAIN__' ),
					'priority'    => $priority++,
					'capability'  => 'edit_theme_options',
				)
			);

			// The edited page HTML, filled in by the preview script.
			$wp_customize->add_setting(
				new __CLS___Snapshot_Setting(
					$wp_customize,
					__PFX___snapshot_id( $slug ),
					array(
						'default'           => '',
						'transport'         => 'postMessage',
						'capability'        => 'edit_theme_options',
						'sanitize_callback' => '__PFX___sanitize_snapshot',
					)
				)
			);

			foreach ( $editor_page['blocks'] as $instance ) {
				if ( isset( $definitions[ $instance['name'] ] ) ) {
					__PFX___add_instance( $wp_customize, $panel_id, $slug, $instance, $definitions[ $instance['name'] ] );
				}
			}
		}
	}
endif;
add_action( 'customize_register', '__PFX___customize_register' );

/**
 * Data for the live-preview script of one page.
 *
 * @param string $slug Page slug.
 * @return array|null
 */
function __PFX___preview_data( $slug ) {
	$pages   = __PFX___pages();
	$project = __PFX___project( true );

	if ( ! isset( $pages[ $slug ] ) || empty( $project['pages'] ) ) {
		return null;
	}

	// Objects (not arrays), so an empty object stays {} in the JSON.
	$objects = wp_json_file_decode( __CONST___DIR . '/data/project.json' );

	$definitions = array();

	foreach ( $project['blocks'] as $index => $block ) {
		$definitions[ $block['name'] ] = $index;
	}

	foreach ( $project['pages'] as $page_index => $editor_page ) {
		if ( $editor_page['path'] !== $pages[ $slug ]['file'] ) {
			continue;
		}

		$settings = array();
		$used     = array();

		foreach ( $editor_page['blocks'] as $instance ) {
			if ( ! isset( $definitions[ $instance['name'] ] ) ) {
				continue;
			}

			$used[ $instance['name'] ] = $objects->blocks[ $definitions[ $instance['name'] ] ];

			$settings[ $instance['id'] ] = __PFX___setting_map( $slug, $instance, $project['blocks'][ $definitions[ $instance['name'] ] ] );
		}

		$page_urls = array();

		foreach ( array_keys( $pages ) as $page_slug ) {
			$page_urls[ $page_slug ] = __PFX___page_url( $page_slug );
		}

		return array(
			'slug'            => $slug,
			'html'            => __PFX___default_html( $slug ),
			'page'            => __PFX___resolve_deep( $objects->pages[ $page_index ] ),
			'blocks'          => __PFX___resolve_deep( array_values( $used ) ),
			'settings'        => (object) $settings,
			'snapshotSetting' => __PFX___snapshot_id( $slug ),
			'hash'            => __PFX___export_hash(),
			'themeUri'        => untrailingslashit( __CONST___URI ),
			'pageUrls'        => $page_urls,
		);
	}

	return null;
}

if ( ! function_exists( '__PFX___enqueue_controls' ) ) :
	/**
	 * Loads the script and styles of the Customizer pane.
	 *
	 * @return void
	 */
	function __PFX___enqueue_controls() {
		wp_enqueue_media();
		wp_enqueue_editor();

		wp_enqueue_style(
			'__DOMAIN__-customizer-controls',
			__CONST___URI . '/assets/css/customizer-controls.css',
			array(),
			__CONST___VERSION
		);

		wp_enqueue_script(
			'__DOMAIN__-customizer-controls',
			__CONST___URI . '/assets/js/customizer-controls.js',
			array( 'customize-controls', 'jquery' ),
			__CONST___VERSION,
			true
		);

		$panels = array();

		foreach ( __PFX___pages() as $slug => $page ) {
			$panels[ '__PFX___panel_' . $slug ] = array( 'url' => __PFX___page_url( $slug ) );
		}

		wp_add_inline_script(
			'__DOMAIN__-customizer-controls',
			'window.MakelierThemeControls = ' . wp_json_encode(
				array(
					'panels' => (object) $panels,
					'i18n'   => array(
						'item'      => __( 'Item', '__DOMAIN__' ),
						'add'       => __( 'Add item', '__DOMAIN__' ),
						'remove'    => __( 'Remove', '__DOMAIN__' ),
						'up'        => __( 'Move up', '__DOMAIN__' ),
						'down'      => __( 'Move down', '__DOMAIN__' ),
						'select'    => __( 'Select', '__DOMAIN__' ),
						'clear'     => __( 'Clear', '__DOMAIN__' ),
						'noSchema'  => __( 'This list has no item schema.', '__DOMAIN__' ),
						'mediaImage' => __( 'Select image', '__DOMAIN__' ),
						'mediaVideo' => __( 'Select video', '__DOMAIN__' ),
					),
				),
				JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE
			) . ';',
			'before'
		);
	}
endif;
add_action( 'customize_controls_enqueue_scripts', '__PFX___enqueue_controls' );

if ( ! function_exists( '__PFX___print_editor_scripts' ) ) :
	/**
	 * Prints the TinyMCE scripts and settings in the Customizer pane.
	 *
	 * `wp_enqueue_editor()` only queues the scripts: the editor settings
	 * (`tinyMCEPreInit`) are printed on `admin_print_footer_scripts`, which
	 * `customize.php` does not fire (core fires it only from the widgets
	 * component). Without them `wp.editor.initialize()` leaves a plain
	 * textarea, so print them here and drop the admin hooks to avoid a
	 * second output.
	 *
	 * @return void
	 */
	function __PFX___print_editor_scripts() {
		if ( ! class_exists( '_WP_Editors' ) ) {
			return;
		}

		remove_action( 'admin_print_footer_scripts', array( '_WP_Editors', 'force_uncompressed_tinymce' ), 1 );
		remove_action( 'admin_print_footer_scripts', array( '_WP_Editors', 'print_default_editor_scripts' ), 45 );

		_WP_Editors::force_uncompressed_tinymce();
		_WP_Editors::print_default_editor_scripts();
	}
endif;
add_action( 'customize_controls_print_footer_scripts', '__PFX___print_editor_scripts', 45 );
