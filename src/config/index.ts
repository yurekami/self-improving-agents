/**
 * Configuration module
 *
 * Provides config loading, validation, and defaults
 */

export { DEFAULT_CONFIG } from './defaults.js'
export { siaConfigSchema, validationCommandSchema, parallelConfigSchema, dashboardConfigSchema } from './schema.js'
export { loadConfig } from './loader.js'
