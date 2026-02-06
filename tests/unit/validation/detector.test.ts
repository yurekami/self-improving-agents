import { describe, it, expect } from 'vitest'
import { detectValidationCommands } from '../../../src/validation/detector.js'
import { createMockFs } from '../../../src/fs/mock.js'

describe('detectValidationCommands', () => {
  it('detects TypeScript from tsconfig.json', async () => {
    const fs = createMockFs({
      '/project/tsconfig.json': JSON.stringify({
        compilerOptions: {
          strict: true,
        },
      }),
    })

    const commands = await detectValidationCommands('/project', fs)

    expect(commands).toHaveLength(1)
    expect(commands[0]).toEqual({
      name: 'TypeScript',
      command: 'npx tsc --noEmit',
      type: 'typecheck',
      optional: false,
    })
  })

  it('detects vitest from package.json devDependencies', async () => {
    const fs = createMockFs({
      '/project/package.json': JSON.stringify({
        devDependencies: {
          vitest: '^1.0.0',
        },
      }),
    })

    const commands = await detectValidationCommands('/project', fs)

    expect(commands).toHaveLength(1)
    expect(commands[0]).toEqual({
      name: 'Tests',
      command: 'npx vitest run',
      type: 'test',
      optional: false,
    })
  })

  it('detects jest from package.json devDependencies', async () => {
    const fs = createMockFs({
      '/project/package.json': JSON.stringify({
        devDependencies: {
          jest: '^29.0.0',
        },
      }),
    })

    const commands = await detectValidationCommands('/project', fs)

    expect(commands).toHaveLength(1)
    expect(commands[0]).toEqual({
      name: 'Tests',
      command: 'npx jest --passWithNoTests',
      type: 'test',
      optional: false,
    })
  })

  it('detects eslint from package.json devDependencies', async () => {
    const fs = createMockFs({
      '/project/package.json': JSON.stringify({
        devDependencies: {
          eslint: '^8.0.0',
        },
      }),
    })

    const commands = await detectValidationCommands('/project', fs)

    expect(commands).toHaveLength(1)
    expect(commands[0]).toEqual({
      name: 'Lint',
      command: 'npx eslint src',
      type: 'lint',
      optional: true,
    })
  })

  it('detects biome linter', async () => {
    const fs = createMockFs({
      '/project/package.json': JSON.stringify({
        devDependencies: {
          '@biomejs/biome': '^1.0.0',
        },
      }),
    })

    const commands = await detectValidationCommands('/project', fs)

    expect(commands).toHaveLength(1)
    expect(commands[0]).toEqual({
      name: 'Lint',
      command: 'npx biome check src',
      type: 'lint',
      optional: true,
    })
  })

  it('detects build script', async () => {
    const fs = createMockFs({
      '/project/package.json': JSON.stringify({
        scripts: {
          build: 'tsc',
        },
      }),
    })

    const commands = await detectValidationCommands('/project', fs)

    expect(commands).toHaveLength(1)
    expect(commands[0]).toEqual({
      name: 'Build',
      command: 'npm run build',
      type: 'build',
      optional: true,
    })
  })

  it('detects npm test script fallback', async () => {
    const fs = createMockFs({
      '/project/package.json': JSON.stringify({
        scripts: {
          test: 'node test.js',
        },
      }),
    })

    const commands = await detectValidationCommands('/project', fs)

    expect(commands).toHaveLength(1)
    expect(commands[0]).toEqual({
      name: 'Tests',
      command: 'npm test -- --run',
      type: 'test',
      optional: false,
    })
  })

  it('returns empty array for project with no config files', async () => {
    const fs = createMockFs({})

    const commands = await detectValidationCommands('/project', fs)

    expect(commands).toEqual([])
  })

  it('handles multiple detections together', async () => {
    const fs = createMockFs({
      '/project/tsconfig.json': JSON.stringify({
        compilerOptions: { strict: true },
      }),
      '/project/package.json': JSON.stringify({
        devDependencies: {
          vitest: '^1.0.0',
          eslint: '^8.0.0',
        },
        scripts: {
          build: 'tsc',
        },
      }),
    })

    const commands = await detectValidationCommands('/project', fs)

    expect(commands).toHaveLength(4)
    expect(commands.map(c => c.type)).toEqual(['typecheck', 'test', 'lint', 'build'])
    expect(commands.filter(c => !c.optional)).toHaveLength(2) // typecheck and test are required
    expect(commands.filter(c => c.optional)).toHaveLength(2) // lint and build are optional
  })
})
