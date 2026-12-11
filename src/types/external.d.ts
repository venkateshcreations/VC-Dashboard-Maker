declare module 'sql.js' {
  export interface SqlJsQueryExecResult {
    columns: string[];
    values: unknown[][];
  }

  export interface SqlJsStatement {
    bind(values?: unknown[]): boolean;
    step(): boolean;
    getAsObject(params?: unknown[]): Record<string, unknown>;
    run(values?: unknown[]): void;
    free(): boolean;
  }

  export interface SqlJsDatabase {
    run(sql: string, params?: unknown[]): SqlJsDatabase;
    exec(sql: string, params?: unknown[]): SqlJsQueryExecResult[];
    prepare(sql: string, params?: unknown[]): SqlJsStatement;
    close(): void;
  }

  export interface SqlJsStatic {
    Database: new (data?: ArrayLike<number> | ArrayBuffer | null) => SqlJsDatabase;
  }

  export interface SqlJsConfig {
    locateFile?: (file: string, prefix?: string) => string;
  }

  export default function initSqlJs(config?: SqlJsConfig): Promise<SqlJsStatic>;
}

declare module 'shpjs' {
  export interface ShpGeoJsonFeature {
    type: 'Feature';
    id?: string | number;
    properties: Record<string, unknown> | null;
    geometry: {
      type: string;
      coordinates: unknown;
    } | null;
  }

  export interface ShpGeoJsonCollection {
    type: 'FeatureCollection';
    fileName?: string;
    features: ShpGeoJsonFeature[];
  }

  export default function shp(
    data: ArrayBuffer | Uint8Array
  ): Promise<ShpGeoJsonCollection | ShpGeoJsonCollection[]>;
}
