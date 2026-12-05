/*
    BSD 3-Clause License
    Copyright (c) 2023, Doosan Robotics Inc.
*/
import {
  Context,
  ModuleService,
  IModuleChannel,
  IProgramManager,
  ProgramSaveMode,
  Message,
  logger,
  IDartFileSystem,
  ModuleContext,
} from 'dart-api';
import drlPath from './KeyenceVision.drl';
import Database, { InitialSettings, KeyenceSettings } from '../DatabaseManager';
import {
  CHANNEL_REQ_TO_SAVE_COMMANDS_DEF_AS_SUB_PROGRAM,
  CHANNEL_GEN_COMMAND_CALL,
} from './ChannelConstants';
import {
  CommandData,
  CommandId,
  COMMANDS,
  buildCommand,
  buildSummary,
  getValidity,
  resolveCommand,
} from './commands';

export default class KeyenceService extends ModuleService {
  private static readonly TAG = '[KeyenceService]';
  private db = {} as Database;

  protected constructor(context: ModuleContext) {
    super(context);
    this.db = Database.getInstance(this.moduleContext);
  }

  onBind(message: Message, channel: IModuleChannel): boolean {
    logger.debug(
      `${KeyenceService.TAG} onBind: ${this.moduleContext.componentId}, ${JSON.stringify(message)}`,
    );

    const programManager = this.moduleContext.getSystemManager(
      Context.PROGRAM_MANAGER,
    ) as IProgramManager;
    const fileSystem = this.moduleContext.getSystemLibrary(
      Context.DART_FILE_SYSTEM,
    ) as IDartFileSystem;

    channel.receive(
      CHANNEL_REQ_TO_SAVE_COMMANDS_DEF_AS_SUB_PROGRAM,
      async ({ programName }) => {
        try {
          const settings = await this.readSettings();
          let subProgram = 'from DRCF import *\r\n';
          subProgram += `Global_ip = ${JSON.stringify(settings.ip)}\r\n`;
          subProgram += `Global_port = ${settings.port}\r\n`;
          subProgram += `Global_trigger = ${JSON.stringify(settings.trigger)}\r\n`;
          subProgram += `Global_speed = ${settings.speed}\r\n`;
          subProgram += `Global_accel = ${settings.accel}\r\n`;
          subProgram += `Global_speed_joint = ${settings.speedJoint}\r\n`;
          subProgram += `Global_accel_joint = ${settings.accelJoint}\r\n`;
          subProgram += `Global_retries = ${settings.retries}\r\n`;
          subProgram += await fileSystem.readFile(this.moduleContext, drlPath);

          const result = await programManager.saveSubProgram(
            ProgramSaveMode.SAVE,
            programName,
            subProgram,
          );
          channel.send(CHANNEL_REQ_TO_SAVE_COMMANDS_DEF_AS_SUB_PROGRAM, result);
        } catch (error: unknown) {
          logger.error(
            `${KeyenceService.TAG} save sub program failed: ${errorText(error)}`,
          );
          channel.send(CHANNEL_REQ_TO_SAVE_COMMANDS_DEF_AS_SUB_PROGRAM, false);
        }
      },
    );

    channel.receive(
      CHANNEL_GEN_COMMAND_CALL,
      async ({ componentId, data }) => {
        try {
          const commandId = componentId as CommandId;
          if (!COMMANDS[commandId]) {
            return;
          }
          const commandData = (data ?? {}) as Partial<CommandData>;
          const settings = await this.readSettings();
          const resolved = resolveCommand(commandData, settings);
          const validity = getValidity(commandId, commandData);
          const response: Record<string, unknown> = {
            data: commandData,
            validity: validity,
            summary: buildSummary(commandId, resolved),
            command: buildCommand(commandId, resolved),
          };
          if (resolved.resultVariable) {
            response.variableName = resolved.resultVariable;
          }
          channel.send(CHANNEL_GEN_COMMAND_CALL, response);
        } catch (error: unknown) {
          logger.error(
            `${KeyenceService.TAG} gen_command_call failed: ${errorText(error)}`,
          );
          channel.send(CHANNEL_GEN_COMMAND_CALL, {
            data: data,
            validity: -1,
            summary: 'Keyence command error',
            command: 'tp_log("Keyence command error")',
          });
        }
      },
    );

    return true;
  }

  private readSettings = async (): Promise<KeyenceSettings> => {
    return (await this.db.getDataAll()) ?? InitialSettings;
  };
}

function errorText(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}
