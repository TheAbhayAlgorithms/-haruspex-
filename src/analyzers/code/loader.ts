import path from 'node:path';
import { Project, type SourceFile } from 'ts-morph';
import type { FileEntry } from '../../core/plugin.js';

/**
 * Loaded `ts-morph` project and repository-relative path mapping.
 */
export interface LoadedCodeProject {
  project: Project;
  sourceFiles: SourceFile[];
  relativePathByAbsolute: Map<string, string>;
}

/**
 * Load all TypeScript and JavaScript files from `files` into a `ts-morph` {@link Project}.
 */
export function loadCodeProject(rootDir: string, files: readonly FileEntry[]): LoadedCodeProject {
  const codeFiles = files.filter((f) => f.language === 'typescript' || f.language === 'javascript');

  const project = new Project({
    skipAddingFilesFromTsConfig: true,
    skipFileDependencyResolution: true,
    compilerOptions: {
      allowJs: true,
      checkJs: false,
    },
  });

  const relativePathByAbsolute = new Map<string, string>();
  const sourceFiles: SourceFile[] = [];

  for (const file of codeFiles) {
    try {
      const sf = project.addSourceFileAtPath(file.absolutePath);
      const absKey = path.resolve(sf.getFilePath());
      relativePathByAbsolute.set(absKey, file.path);
      relativePathByAbsolute.set(path.resolve(rootDir, file.path), file.path);
      sourceFiles.push(sf);
    } catch {
      // Skip files that cannot be read or parsed
    }
  }

  return {
    project,
    sourceFiles,
    relativePathByAbsolute,
  };
}
