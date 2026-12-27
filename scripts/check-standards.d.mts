export declare const APP_DOMAINS: ReadonlySet<string>;
export declare const DEFAULT_MAX_LINES: number;
export declare const LEGACY_LINE_CEILINGS: Readonly<Record<string, number>>;

export interface SourceFileInput {
  path: string;
  content: string;
}

export declare function validateReadmeCoverage(
  trackedPaths: readonly string[],
  readText: (relPath: string) => string | null,
): string[];

export declare function validateDomainBoundaries(sourceFiles: readonly SourceFileInput[]): string[];
export declare function validateDdfaDepth(trackedPaths: readonly string[]): string[];
export declare function validateFileSizes(
  sourceFiles: readonly SourceFileInput[],
  ceilings?: Readonly<Record<string, number>>,
): string[];
export declare const MAX_GUIDE_BYTES: number;
export declare function validateGuideSize(content: string | null, maxBytes?: number): string[];
export declare function validateNoTelemetry(sourceFiles: readonly SourceFileInput[]): string[];
