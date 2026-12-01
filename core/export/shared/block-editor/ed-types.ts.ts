import type {
    AttributeValues,
    BlockConfig,
    ComponentManifest,
} from '../../../utils/types.ts';


/**
 * 
 * A registered Block available in the editor.
 */
export interface EditorBlock {
    name: string;
    title: string;
    config: BlockConfig;
}

/**
 * A Block instance in an exported page.
 */
export interface EditorBlockInstance {
    id: string;
    name: string;
    attributes: AttributeValues;
}

/**
 * Editor state for a single page.
 */
export interface EditorPageState {
    path: string;
    blocks: EditorBlockInstance[];
}

/**
 * Complete HTML Editor project data.
 */
export interface EditorProject {
    version: string;
    pages: EditorPageState[];
}


/**
 * A discovered component with its analyzed Block configuration.
 */
export interface DiscoveredBlock {
    componentName: string;
    componentDir: string;
    templatePath: string;
    manifest: ComponentManifest;
    config: BlockConfig;
}