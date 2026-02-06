import * as fs from 'node:fs/promises'
import * as path from 'node:path'
import type { FileSystem } from './types.js'

export class RealFileSystem implements FileSystem {
  async readFile(filePath: string): Promise<string> {
    return fs.readFile(filePath, 'utf-8')
  }

  async writeFile(filePath: string, content: string): Promise<void> {
    await fs.writeFile(filePath, content, 'utf-8')
  }

  async appendFile(filePath: string, content: string): Promise<void> {
    await fs.appendFile(filePath, content, 'utf-8')
  }

  async exists(filePath: string): Promise<boolean> {
    try {
      await fs.access(filePath)
      return true
    } catch {
      return false
    }
  }

  async mkdir(dirPath: string, options?: { recursive?: boolean }): Promise<void> {
    await fs.mkdir(dirPath, options)
  }

  async readdir(dirPath: string): Promise<string[]> {
    return fs.readdir(dirPath)
  }

  async stat(filePath: string): Promise<{ isFile: boolean; isDirectory: boolean; size: number; mtimeMs: number }> {
    const stats = await fs.stat(filePath)
    return {
      isFile: stats.isFile(),
      isDirectory: stats.isDirectory(),
      size: stats.size,
      mtimeMs: stats.mtimeMs,
    }
  }

  async unlink(filePath: string): Promise<void> {
    await fs.unlink(filePath)
  }

  join(...segments: string[]): string {
    return path.join(...segments)
  }

  resolve(...segments: string[]): string {
    return path.resolve(...segments)
  }

  dirname(filePath: string): string {
    return path.dirname(filePath)
  }

  basename(filePath: string): string {
    return path.basename(filePath)
  }
}

export function createRealFs(): FileSystem {
  return new RealFileSystem()
}
