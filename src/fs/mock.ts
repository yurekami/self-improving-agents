import type { FileSystem } from './types.js'

export class MockFileSystem implements FileSystem {
  private files: Map<string, string>
  private directories: Set<string>

  constructor(initialFiles?: Record<string, string>) {
    this.files = new Map()
    this.directories = new Set(['/'])

    if (initialFiles) {
      for (const [path, content] of Object.entries(initialFiles)) {
        this.files.set(path, content)
        // Track parent directories
        const parts = path.split('/').filter(Boolean)
        for (let i = 0; i < parts.length - 1; i++) {
          const dirPath = '/' + parts.slice(0, i + 1).join('/')
          this.directories.add(dirPath)
        }
      }
    }
  }

  async readFile(path: string): Promise<string> {
    const content = this.files.get(path)
    if (content === undefined) {
      throw new Error(`ENOENT: no such file or directory, open '${path}'`)
    }
    return content
  }

  async writeFile(path: string, content: string): Promise<void> {
    this.files.set(path, content)
    // Track parent directories
    const dirPath = this.dirname(path)
    if (dirPath !== '/') {
      this.directories.add(dirPath)
    }
  }

  async appendFile(path: string, content: string): Promise<void> {
    const existing = this.files.get(path) || ''
    this.files.set(path, existing + content)
    // Track parent directories
    const dirPath = this.dirname(path)
    if (dirPath !== '/') {
      this.directories.add(dirPath)
    }
  }

  async exists(path: string): Promise<boolean> {
    return this.files.has(path) || this.directories.has(path)
  }

  async mkdir(path: string, options?: { recursive?: boolean }): Promise<void> {
    if (options?.recursive) {
      const parts = path.split('/').filter(Boolean)
      for (let i = 0; i < parts.length; i++) {
        const dirPath = '/' + parts.slice(0, i + 1).join('/')
        this.directories.add(dirPath)
      }
    } else {
      this.directories.add(path)
    }
  }

  async readdir(path: string): Promise<string[]> {
    if (!this.directories.has(path)) {
      throw new Error(`ENOENT: no such file or directory, scandir '${path}'`)
    }

    const entries = new Set<string>()
    const prefix = path === '/' ? '/' : path + '/'

    // Find all files and subdirectories in this directory
    for (const filePath of this.files.keys()) {
      if (filePath.startsWith(prefix)) {
        const relative = filePath.slice(prefix.length)
        const firstSegment = relative.split('/')[0]
        if (firstSegment) {
          entries.add(firstSegment)
        }
      }
    }

    for (const dirPath of this.directories) {
      if (dirPath !== path && dirPath.startsWith(prefix)) {
        const relative = dirPath.slice(prefix.length)
        const firstSegment = relative.split('/')[0]
        if (firstSegment) {
          entries.add(firstSegment)
        }
      }
    }

    return Array.from(entries).sort()
  }

  async stat(path: string): Promise<{ isFile: boolean; isDirectory: boolean; size: number; mtimeMs: number }> {
    const isFile = this.files.has(path)
    const isDirectory = this.directories.has(path)

    if (!isFile && !isDirectory) {
      throw new Error(`ENOENT: no such file or directory, stat '${path}'`)
    }

    return {
      isFile,
      isDirectory,
      size: isFile ? this.files.get(path)!.length : 0,
      mtimeMs: Date.now(),
    }
  }

  async unlink(path: string): Promise<void> {
    if (!this.files.has(path)) {
      throw new Error(`ENOENT: no such file or directory, unlink '${path}'`)
    }
    this.files.delete(path)
  }

  join(...segments: string[]): string {
    // Simple platform-independent join using /
    const joined = segments
      .join('/')
      .replace(/\/+/g, '/')
      .replace(/\/$/, '')
    return joined || '/'
  }

  resolve(...segments: string[]): string {
    // Simple resolve - treat as absolute if starts with /, otherwise join
    const joined = this.join(...segments)
    return joined.startsWith('/') ? joined : '/' + joined
  }

  dirname(path: string): string {
    const lastSlash = path.lastIndexOf('/')
    if (lastSlash <= 0) {
      return '/'
    }
    return path.slice(0, lastSlash)
  }

  basename(path: string): string {
    const lastSlash = path.lastIndexOf('/')
    return path.slice(lastSlash + 1)
  }

  getFiles(): ReadonlyMap<string, string> {
    return this.files
  }
}

export function createMockFs(files?: Record<string, string>): MockFileSystem {
  return new MockFileSystem(files)
}
