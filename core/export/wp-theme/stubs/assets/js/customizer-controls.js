/**
 * Makelier: Customizer controls pane.
 *
 * 1. Sends the preview to the page whose panel is open.
 * 2. Receives the edited page HTML from the preview script and stores it
 *    in its setting, so "Publish" saves it together with the attributes.
 * 3. Draws the control of array / object attributes, from the attribute
 *    config (the same one the HTML Editor uses).
 */
( function ( api ) {
	'use strict';

	var data = window.MakelierThemeControls || { panels: {}, i18n: {} };
	var i18n = data.i18n || {};

	// ---- Pane <-> preview -------------------------------------------

	api.bind( 'ready', function () {
		api.previewer.bind( 'makelier-snapshot', function ( message ) {
			var setting = message && api( message.setting );

			if ( setting && setting.get() !== message.value ) {
				setting.set( message.value );
			}
		} );

		Object.keys( data.panels ).forEach( function ( id ) {
			api.panel( id, function ( panel ) {
				panel.expanded.bind( function ( expanded ) {
					if ( expanded && data.panels[ id ].url ) {
						api.previewer.previewUrl.set( data.panels[ id ].url );
					}
				} );
			} );
		} );
	} );

	// ---- Helpers ----------------------------------------------------

	function el( tag, attributes, children ) {
		var node = document.createElement( tag );

		Object.keys( attributes || {} ).forEach( function ( key ) {
			if ( key === 'text' ) {
				node.textContent = attributes[ key ];
			} else if ( key in node && key !== 'list' ) {
				node[ key ] = attributes[ key ];
			} else {
				node.setAttribute( key, attributes[ key ] );
			}
		} );

		( children || [] ).forEach( function ( child ) {
			if ( child ) {
				node.appendChild( child );
			}
		} );

		return node;
	}

	function clone( value ) {
		return value === undefined ? value : JSON.parse( JSON.stringify( value ) );
	}

	function typeOf( config ) {
		return Array.isArray( config.type ) ? config.type[ 0 ] : config.type;
	}

	function defaultFor( config ) {
		if ( config.default !== undefined ) {
			return clone( config.default );
		}

		switch ( typeOf( config ) ) {
			case 'number':
				return config.min || 0;
			case 'boolean':
				return false;
			case 'array':
				return [];
			case 'object':
				return Object.keys( config.properties || {} ).reduce( function ( object, key ) {
					object[ key ] = defaultFor( config.properties[ key ] );

					return object;
				}, {} );
			default:
				return '';
		}
	}

	function label( name ) {
		var text = String( name ).replace( /([a-z0-9])([A-Z])/g, '$1 $2' ).replace( /[_-]+/g, ' ' ).trim();

		return text.charAt( 0 ).toUpperCase() + text.slice( 1 );
	}

	function getAt( value, path ) {
		return path.reduce( function ( current, key ) {
			return current === null || current === undefined ? undefined : current[ key ];
		}, value );
	}

	/** Immutable update: the Customizer ignores a value that is the same object. */
	function setAt( value, path, next ) {
		var key, copy;

		if ( ! path.length ) {
			return next;
		}

		key = path[ 0 ];
		copy = Array.isArray( value )
			? value.slice()
			: Object.assign( {}, value && typeof value === 'object' ? value : {} );
		copy[ key ] = setAt( copy[ key ], path.slice( 1 ), next );

		return copy;
	}

	function pickMedia( type, done ) {
		var frame;

		if ( ! window.wp || ! window.wp.media ) {
			return;
		}

		frame = window.wp.media( {
			title: type === 'video' ? i18n.mediaVideo : i18n.mediaImage,
			library: { type: type },
			multiple: false
		} );

		frame.on( 'select', function () {
			done( frame.state().get( 'selection' ).first().toJSON().url );
		} );

		frame.open();
	}

	// ---- WordPress editor (TinyMCE) ---------------------------------

	var editorCount = 0;

	/**
	 * Replace a textarea with the WordPress editor.
	 *
	 * @param {HTMLTextAreaElement} textarea Attached to the document.
	 * @param {string}              value    Starting HTML.
	 * @param {Function}            onChange Called with the new HTML.
	 * @return {{ set: Function, destroy: Function }}
	 */
	function startEditor( textarea, value, onChange ) {
		var id = 'mkl-editor-' + ( ++editorCount );
		var last = value;
		var editor;

		textarea.id = id;
		textarea.value = value || '';

		function emit( html ) {
			if ( html !== last ) {
				last = html;
				onChange( html );
			}
		}

		// The "Text" tab is the textarea itself.
		textarea.addEventListener( 'input', function () {
			emit( textarea.value );
		} );

		window.wp.editor.initialize( id, {
			tinymce: {
				wpautop: false,
				verify_html: false,
				toolbar1: 'bold,italic,underline,forecolor,|,formatselect,|,bullist,numlist,|,link,unlink,|,removeformat,undo,redo',
				toolbar2: '',
				setup: function ( instance ) {
					editor = instance;

					instance.on( 'input change keyup undo redo', function () {
						emit( instance.getContent() );
					} );
				}
			},
			quicktags: true,
			mediaButtons: false
		} );

		return {
			// A value that did not come from the editor.
			set: function ( html ) {
				if ( html === last ) {
					return;
				}

				last = html;
				textarea.value = html || '';

				if ( editor && ! editor.isHidden() ) {
					editor.setContent( html || '' );
				}
			},
			destroy: function () {
				window.wp.editor.remove( id );
			}
		};
	}

	/**
	 * Run a function once the section of a control is open: TinyMCE needs a
	 * visible element to size itself.
	 */
	function whenOpen( control, callback ) {
		api.section( control.section(), function ( section ) {
			function check() {
				if ( section.expanded() ) {
					section.expanded.unbind( check );
					callback();
				}
			}

			section.expanded.bind( check );
			check();
		} );
	}

	api.controlConstructor.makelier_html = api.Control.extend( {
		ready: function () {
			var control = this;
			var textarea = control.container.find( '.mkl-html-source' )[ 0 ];
			var editor;

			textarea.value = control.setting.get() || '';

			whenOpen( control, function () {
				editor = startEditor( textarea, control.setting.get() || '', function ( html ) {
					control.setting.set( html );
				} );
			} );

			control.setting.bind( function ( value ) {
				if ( editor ) {
					editor.set( value );
				} else {
					textarea.value = value || '';
				}
			} );
		}
	} );

	// ---- Control ----------------------------------------------------

	api.controlConstructor.makelier_structured = api.Control.extend( {
		ready: function () {
			var control = this;
			var root = control.container.find( '.mkl-structured' )[ 0 ];
			var config = control.params.attrConfig || {};
			var state = clone( control.setting.get() );
			var editors = [];
			var pending = [];
			var open = false;

			// Editors inside the list start when the section is open, and
			// are removed before the list is drawn again.
			function queueEditor( textarea, value, write ) {
				function start() {
					if ( ! document.body.contains( textarea ) ) {
						return;
					}

					editors.push( startEditor( textarea, value || '', write ) );
				}

				if ( open ) {
					window.setTimeout( start, 0 );
				} else {
					pending.push( start );
				}
			}

			whenOpen( control, function () {
				open = true;
				pending.splice( 0 ).forEach( function ( start ) {
					start();
				} );
			} );

			function commit( next ) {
				state = next;
				control.setting.set( next );
			}

			function field( title, help, input ) {
				return el( 'div', { className: 'mkl-field' }, [
					title ? el( 'label', { className: 'mkl-label', text: title } ) : null,
					input,
					help ? el( 'p', { className: 'mkl-help', text: help } ) : null
				] );
			}

			function leaf( itemConfig, path ) {
				var ui = itemConfig.ui || 'text';
				var value = getAt( state, path );
				var input, text, wrap;

				function write( next ) {
					commit( setAt( state, path, next ) );
				}

				if ( itemConfig.enum && itemConfig.enum.length ) {
					if ( ui === 'radio' ) {
						wrap = el( 'div', { className: 'mkl-radios' } );

						itemConfig.enum.forEach( function ( item ) {
							var radio = el( 'input', { type: 'radio', name: 'mkl-' + path.join( '-' ) + '-' + control.id } );

							radio.checked = String( value ) === String( item );
							radio.onchange = function () {
								write( item );
							};

							wrap.appendChild( el( 'label', {}, [ radio, document.createTextNode( ' ' + String( item ) ) ] ) );
						} );

						return wrap;
					}

					input = el( 'select' );

					itemConfig.enum.forEach( function ( item ) {
						input.appendChild( el( 'option', { value: String( item ), text: String( item ) } ) );
					} );

					input.value = String( value );
					input.onchange = function () {
						write( itemConfig.enum.filter( function ( item ) {
							return String( item ) === input.value;
						} )[ 0 ] );
					};

					return input;
				}

				switch ( ui ) {
					case 'checkbox':
						input = el( 'input', { type: 'checkbox' } );
						input.checked = Boolean( value );
						input.onchange = function () {
							write( input.checked );
						};

						return input;

					case 'number':
					case 'range':
						input = el( 'input', { type: ui } );

						[ 'min', 'max', 'step' ].forEach( function ( key ) {
							if ( itemConfig[ key ] !== undefined ) {
								input.setAttribute( key, itemConfig[ key ] );
							}
						} );

						input.value = value === undefined || value === null ? '' : value;
						input.oninput = function () {
							write( input.value === '' ? '' : Number( input.value ) );
						};

						return ui === 'range'
							? el( 'div', { className: 'mkl-range' }, [ input ] )
							: input;

					case 'html':
						input = el( 'textarea', { rows: 6 } );
						queueEditor( input, value, write );

						return input;

					case 'textarea':
					case 'icon':
						input = el( 'textarea', { rows: 3 } );
						input.value = value === undefined || value === null ? '' : value;
						input.oninput = function () {
							write( input.value );
						};

						return input;

					case 'color':
						text = el( 'input', { type: 'text' } );
						text.value = value || '';
						text.oninput = function () {
							write( text.value );
						};

						input = el( 'input', { type: 'color' } );
						input.value = /^#[0-9a-f]{6}$/i.test( value || '' ) ? value : '#000000';
						input.oninput = function () {
							text.value = input.value;
							write( input.value );
						};

						return el( 'div', { className: 'mkl-color' }, [ input, text ] );

					case 'image':
					case 'video':
						text = el( 'input', { type: 'text' } );
						text.value = value || '';
						text.oninput = function () {
							write( text.value );
						};

						wrap = el( 'div', { className: 'mkl-media' }, [ text ] );

						wrap.appendChild( el( 'button', {
							type: 'button',
							className: 'button',
							text: i18n.select,
							onclick: function () {
								pickMedia( ui, function ( url ) {
									text.value = url;
									write( url );
								} );
							}
						} ) );

						if ( ui === 'image' && value ) {
							wrap.appendChild( el( 'img', { className: 'mkl-preview', src: value, alt: '' } ) );
						}

						return wrap;

					default:
						input = el( 'input', { type: 'text' } );
						input.value = value === undefined || value === null ? '' : value;
						input.oninput = function () {
							write( input.value );
						};

						return input;
				}
			}

			function build( itemConfig, path, name, hideLabel ) {
				var type = typeOf( itemConfig );
				var title = hideLabel ? '' : ( itemConfig.label || label( name ) );
				var value = getAt( state, path );
				var box;

				if ( type === 'object' ) {
					box = el( 'fieldset', { className: 'mkl-object' }, [
						title ? el( 'legend', { text: title } ) : null
					] );

					Object.keys( itemConfig.properties || {} ).forEach( function ( key ) {
						box.appendChild( build( itemConfig.properties[ key ], path.concat( key ), key, false ) );
					} );

					return box;
				}

				if ( type === 'array' ) {
					box = el( 'div', { className: 'mkl-array' }, [
						title ? el( 'label', { className: 'mkl-label', text: title } ) : null
					] );

					( Array.isArray( value ) ? value : [] ).forEach( function ( item, index, items ) {
						var head = el( 'div', { className: 'mkl-item-head' }, [
							el( 'strong', { text: i18n.item + ' ' + ( index + 1 ) } )
						] );

						function button( text, title, disabled, action ) {
							return el( 'button', {
								type: 'button',
								className: 'button-link',
								text: text,
								title: title,
								disabled: disabled,
								onclick: action
							} );
						}

						function swap( other ) {
							var next = items.slice();

							next[ index ] = items[ other ];
							next[ other ] = items[ index ];

							commit( setAt( state, path, next ) );
							render();
						}

						head.appendChild( button( '↑', i18n.up, index === 0, function () {
							swap( index - 1 );
						} ) );

						head.appendChild( button( '↓', i18n.down, index === items.length - 1, function () {
							swap( index + 1 );
						} ) );

						head.appendChild( button( '✕', i18n.remove, false, function () {
							commit( setAt( state, path, items.filter( function ( _item, position ) {
								return position !== index;
							} ) ) );
							render();
						} ) );

						box.appendChild( el( 'div', { className: 'mkl-item' }, [
							head,
							itemConfig.items
								? build( itemConfig.items, path.concat( index ), name + '-' + index, true )
								: el( 'p', { className: 'mkl-help', text: i18n.noSchema } )
						] ) );
					} );

					box.appendChild( el( 'button', {
						type: 'button',
						className: 'button',
						text: i18n.add,
						disabled: ! itemConfig.items,
						onclick: function () {
							commit( setAt(
								state,
								path,
								( Array.isArray( value ) ? value : [] ).concat( [ defaultFor( itemConfig.items ) ] )
							) );
							render();
						}
					} ) );

					return box;
				}

				return field( title, itemConfig.help, leaf( itemConfig, path ) );
			}

			function render() {
				editors.splice( 0 ).forEach( function ( editor ) {
					editor.destroy();
				} );
				pending.length = 0;

				root.innerHTML = '';
				root.appendChild( build( config, [], control.id, true ) );
			}

			render();

			// A value that was not set by this control (reset, load).
			control.setting.bind( function ( value ) {
				if ( value !== state ) {
					state = clone( value );
					render();
				}
			} );
		}
	} );
}( wp.customize ) );
