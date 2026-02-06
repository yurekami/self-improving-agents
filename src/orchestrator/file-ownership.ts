/**
 * Track file ownership per worker to prevent concurrent edits
 */
export class FileOwnership {
  private readonly ownership = new Map<string, string>() // file -> workerId

  /**
   * Try to claim ownership of files for a worker
   */
  claim(workerId: string, files: readonly string[]): { claimed: boolean; conflicts: readonly string[] } {
    const conflicts: string[] = []

    for (const file of files) {
      const owner = this.ownership.get(file)
      if (owner && owner !== workerId) {
        conflicts.push(file)
      }
    }

    if (conflicts.length > 0) {
      return { claimed: false, conflicts }
    }

    // Claim all files
    for (const file of files) {
      this.ownership.set(file, workerId)
    }

    return { claimed: true, conflicts: [] }
  }

  /**
   * Release all files owned by a worker
   */
  release(workerId: string): void {
    for (const [file, owner] of this.ownership.entries()) {
      if (owner === workerId) {
        this.ownership.delete(file)
      }
    }
  }

  /**
   * Get all files owned by a worker
   */
  getOwnedFiles(workerId: string): readonly string[] {
    return Array.from(this.ownership.entries())
      .filter(([_, owner]) => owner === workerId)
      .map(([file]) => file)
  }

  /**
   * Check if a file is owned
   */
  isOwned(file: string): boolean {
    return this.ownership.has(file)
  }

  /**
   * Get owner of a file
   */
  getOwner(file: string): string | undefined {
    return this.ownership.get(file)
  }
}
