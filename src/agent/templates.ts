import Handlebars from 'handlebars'
import type { FileSystem } from '../fs/types.js'

export class TemplateEngine {
  private readonly cache = new Map<string, HandlebarsTemplateDelegate>()

  constructor(private readonly fs: FileSystem) {}

  // Load and compile a template from file
  async load(templatePath: string): Promise<HandlebarsTemplateDelegate> {
    const cached = this.cache.get(templatePath)
    if (cached) return cached

    const source = await this.fs.readFile(templatePath)
    const compiled = Handlebars.compile(source)
    this.cache.set(templatePath, compiled)
    return compiled
  }

  // Render a template with data
  async render(templatePath: string, data: Record<string, unknown>): Promise<string> {
    const template = await this.load(templatePath)
    return template(data)
  }

  // Clear template cache
  clearCache(): void {
    this.cache.clear()
  }
}
