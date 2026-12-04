<?php
/**
 * Customizer classes. Loaded on `customize_register`, when the core
 * Customizer classes exist.
 *
 * @package __DOMAIN__
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

if ( ! class_exists( '__CLS___Snapshot_Setting' ) ) {

	/**
	 * The edited page HTML, saved as a non-autoloaded option.
	 *
	 * It is the rendered result of the attribute settings, made by the
	 * live-preview script, so it can be large: it must not be part of
	 * `theme_mods_*`, which WordPress loads on every request.
	 */
	class __CLS___Snapshot_Setting extends WP_Customize_Setting {

		/**
		 * Setting type.
		 *
		 * @var string
		 */
		public $type = '__PFX___snapshot';

		/**
		 * Reads the saved HTML.
		 *
		 * @return string
		 */
		public function value() {
			$value = get_option( $this->id, $this->default );

			return is_string( $value ) ? $value : '';
		}

		/**
		 * Saves the HTML. An empty value removes it (the exported page is used).
		 *
		 * @param string $value Page HTML.
		 * @return bool
		 */
		protected function update( $value ) {
			if ( '' === $value || null === $value ) {
				delete_option( $this->id );

				return true;
			}

			return update_option( $this->id, $value, false );
		}
	}

	/**
	 * Control for `html` attributes: the WordPress editor (TinyMCE with the
	 * "Text" tab), started by assets/js/customizer-controls.js.
	 */
	class __CLS___Html_Control extends WP_Customize_Control {

		/**
		 * Control type.
		 *
		 * @var string
		 */
		public $type = 'makelier_html';

		/**
		 * The script replaces the textarea with the editor.
		 *
		 * @return void
		 */
		protected function render_content() {
			if ( ! empty( $this->label ) ) {
				echo '<span class="customize-control-title">' . esc_html( $this->label ) . '</span>';
			}

			if ( ! empty( $this->description ) ) {
				echo '<span class="description customize-control-description">' . esc_html( $this->description ) . '</span>';
			}

			echo '<textarea class="mkl-html-source" rows="8"></textarea>';
		}
	}

	/**
	 * Control for arrays and objects, drawn by assets/js/customizer-controls.js.
	 *
	 * The Customizer has no repeater control, so the field tree is built
	 * from the attribute config (the same one the HTML Editor uses).
	 */
	class __CLS___Structured_Control extends WP_Customize_Control {

		/**
		 * Control type.
		 *
		 * @var string
		 */
		public $type = 'makelier_structured';

		/**
		 * The attribute config (type, items, properties, ui, ...).
		 *
		 * @var array
		 */
		public $attr_config = array();

		/**
		 * Passes the attribute config to the control script.
		 *
		 * @return void
		 */
		public function to_json() {
			parent::to_json();

			$this->json['attrConfig'] = __PFX___resolve_deep( $this->attr_config );
		}

		/**
		 * The script fills the container.
		 *
		 * @return void
		 */
		protected function render_content() {
			if ( ! empty( $this->label ) ) {
				echo '<span class="customize-control-title">' . esc_html( $this->label ) . '</span>';
			}

			if ( ! empty( $this->description ) ) {
				echo '<span class="description customize-control-description">' . esc_html( $this->description ) . '</span>';
			}

			echo '<div class="mkl-structured"></div>';
		}
	}
}
