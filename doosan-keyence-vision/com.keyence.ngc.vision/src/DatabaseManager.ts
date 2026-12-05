/*
    BSD 3-Clause License
    Copyright (c) 2023, Doosan Robotics Inc.
*/
import { IDartDatabase, Context, ModuleContext, logger } from 'dart-api';

export const TABLE_NAME = 'table_keyence_ngc_vision';
export const TABLE_COLUMN_IP = 'ip';
export const TABLE_COLUMN_PORT = 'port';
export const TABLE_COLUMN_TRIGGER = 'trigger';
export const TABLE_COLUMN_SPEED = 'speed';
export const TABLE_COLUMN_ACCEL = 'accel';
export const TABLE_COLUMN_SPEED_JOINT = 'speedJoint';
export const TABLE_COLUMN_ACCEL_JOINT = 'accelJoint';
export const TABLE_COLUMN_RETRIES = 'retries';

export const TABLE_COLUMNS = [
  TABLE_COLUMN_IP,
  TABLE_COLUMN_PORT,
  TABLE_COLUMN_TRIGGER,
  TABLE_COLUMN_SPEED,
  TABLE_COLUMN_ACCEL,
  TABLE_COLUMN_SPEED_JOINT,
  TABLE_COLUMN_ACCEL_JOINT,
  TABLE_COLUMN_RETRIES,
];

export interface KeyenceSettings {
  ip: string;
  port: number;
  trigger: string;
  speed: number;
  accel: number;
  speedJoint: number;
  accelJoint: number;
  retries: number;
}

// Defaults match NGC_keyence_2D_vision_sample_program.drl and
// NGC_keyence_vision_setup.drl.
export const InitialSettings: KeyenceSettings = {
  ip: '192.168.137.10',
  port: 8500,
  trigger: 'T1',
  speed: 250,
  accel: 1000,
  speedJoint: 30,
  accelJoint: 50,
  retries: 0,
};

export default class Database {
  private static readonly TAG = 'KeyenceDatabase';
  private static instance: Database | null = null;
  private static currentModuleContext: ModuleContext | null = null;
  private db: IDartDatabase | null;
  private initializationPromise: Promise<boolean>;

  private constructor(moduleContext: ModuleContext) {
    this.db = moduleContext.getSystemLibrary(
      Context.DART_DATABASE,
    ) as IDartDatabase;
    this.initializationPromise = this.initialize();
  }

  public static getInstance(moduleContext: ModuleContext): Database {
    if (Database.instance && Database.currentModuleContext !== moduleContext) {
      logger.warn(
        `[${Database.TAG}] ModuleContext changed. Reinitializing database.`,
      );
      Database.instance = null;
    }

    if (!Database.instance) {
      Database.currentModuleContext = moduleContext;
      Database.instance = new Database(moduleContext);
    }
    return Database.instance;
  }

  public static resetInstance(): void {
    Database.instance = null;
    Database.currentModuleContext = null;
  }

  private initialize = async (): Promise<boolean> => {
    if (!this.db) {
      return false;
    }

    const hasTable = await this.db.hasTable(TABLE_NAME);
    if (hasTable) {
      return true;
    }

    const createResult = await this.db.createTable(
      TABLE_NAME,
      TABLE_COLUMNS,
      false,
    );
    if (!createResult) {
      return false;
    }

    const values = TABLE_COLUMNS.map((column) =>
      JSON.stringify(InitialSettings[column as keyof KeyenceSettings]),
    );
    return this.db.insert(TABLE_NAME, values);
  };

  public getDataAll = async (): Promise<KeyenceSettings | null> => {
    await this.initializationPromise;
    if (!this.db) {
      return null;
    }

    const result = await this.db.query(TABLE_NAME, TABLE_COLUMNS, {});
    if (result.length === 0) {
      return null;
    }

    const row = result[0].data;
    const parsed: Record<string, string | number> = {};
    TABLE_COLUMNS.forEach((column) => {
      parsed[column] = JSON.parse(row[column]) as string | number;
    });
    return { ...InitialSettings, ...parsed } as KeyenceSettings;
  };

  public saveData = async (
    tableColumnName: string,
    data: string | number,
  ): Promise<boolean> => {
    await this.initializationPromise;
    if (!this.db) {
      return false;
    }

    const obj: Record<string, string> = {};
    obj[tableColumnName] = JSON.stringify(data);
    const result = await this.db.update(TABLE_NAME, {}, obj);
    return Boolean(result);
  };
}
