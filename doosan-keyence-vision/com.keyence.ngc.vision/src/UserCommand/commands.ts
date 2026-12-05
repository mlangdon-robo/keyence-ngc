/*
    BSD 3-Clause License
    Copyright (c) 2023, Doosan Robotics Inc.
*/
import { KeyenceSettings } from '../DatabaseManager';

export type CommandId =
  | 'keyence_connect'
  | 'keyence_trigger'
  | 'keyence_move'
  | 'keyence_close'
  | 'keyence_pick'
  | 'keyence_calibration';

export interface CommandData {
  useOverride: boolean;
  ip: string;
  port: number;
  trigger: string;
  speed: number;
  accel: number;
  retries: number;
  resultVariable: string;
}

export interface ResolvedCommand {
  ip: string;
  port: number;
  trigger: string;
  speed: number;
  accel: number;
  retries: number;
  resultVariable: string;
}

export interface CommandSpec {
  id: CommandId;
  title: string;
  help: string;
  fields: Array<
    'ip' | 'port' | 'trigger' | 'speed' | 'accel' | 'retries' | 'result'
  >;
}

const IPV4 =
  /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/;
const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;

export const COMMANDS: Record<CommandId, CommandSpec> = {
  keyence_connect: {
    id: 'keyence_connect',
    title: 'Connect Camera',
    help: 'Open a TCP connection from the robot to the Keyence sensor.',
    fields: ['ip', 'port'],
  },
  keyence_trigger: {
    id: 'keyence_trigger',
    title: 'Trigger Image',
    help: 'Send the trigger and store the pose. Returns 0 when the vision result is OK and 1 when it is NG.',
    fields: ['trigger', 'result'],
  },
  keyence_move: {
    id: 'keyence_move',
    title: 'Move to Vision Pose',
    help: 'Linear move, in base coordinates, to the pose from the last OK trigger.',
    fields: ['speed', 'accel'],
  },
  keyence_close: {
    id: 'keyence_close',
    title: 'Close Camera',
    help: 'Close the TCP connection opened by Connect Camera.',
    fields: [],
  },
  keyence_pick: {
    id: 'keyence_pick',
    title: '2D Vision Pick',
    help: 'Connect, trigger until the result is OK, move to that pose, then close. This is the 2D sample program as one command.',
    fields: ['ip', 'port', 'trigger', 'speed', 'accel', 'retries', 'result'],
  },
  keyence_calibration: {
    id: 'keyence_calibration',
    title: 'Vision Calibration',
    help: 'Answer Keyence CRBT calibration commands (position, tool, absolute move, relative move, and joint move). This command keeps running until the task is stopped.',
    fields: ['ip', 'port'],
  },
};

export const COMMAND_LIST: CommandSpec[] = [
  COMMANDS.keyence_connect,
  COMMANDS.keyence_trigger,
  COMMANDS.keyence_move,
  COMMANDS.keyence_close,
  COMMANDS.keyence_pick,
  COMMANDS.keyence_calibration,
];

export function emptyCommandData(settings: KeyenceSettings): CommandData {
  return {
    useOverride: false,
    ip: settings.ip,
    port: settings.port,
    trigger: settings.trigger,
    speed: settings.speed,
    accel: settings.accel,
    retries: settings.retries,
    resultVariable: '',
  };
}

export function resolveCommand(
  data: Partial<CommandData> | undefined,
  settings: KeyenceSettings,
): ResolvedCommand {
  const override = Boolean(data?.useOverride);
  const source = override ? data : settings;
  return {
    ip: String(source?.ip ?? settings.ip),
    port: Number(source?.port ?? settings.port),
    trigger: String(source?.trigger ?? settings.trigger),
    speed: Number(source?.speed ?? settings.speed),
    accel: Number(source?.accel ?? settings.accel),
    retries: Number(source?.retries ?? settings.retries),
    resultVariable: String(data?.resultVariable ?? '').trim(),
  };
}

export function getValidity(
  commandId: CommandId,
  data: Partial<CommandData> | undefined,
): number {
  const fields = COMMANDS[commandId].fields;
  const variable = String(data?.resultVariable ?? '').trim();
  if (fields.includes('result') && variable !== '' && !IDENT.test(variable)) {
    return -1;
  }
  if (!data?.useOverride) {
    return 1;
  }

  if (fields.includes('ip') && !IPV4.test(String(data.ip ?? '').trim())) {
    return -1;
  }
  if (fields.includes('port') && !isPort(data.port)) {
    return -1;
  }
  if (
    fields.includes('trigger') &&
    String(data.trigger ?? '').trim() === ''
  ) {
    return -1;
  }
  if (fields.includes('speed') && !isPositive(data.speed)) {
    return -1;
  }
  if (fields.includes('accel') && !isPositive(data.accel)) {
    return -1;
  }
  if (fields.includes('retries') && !isRetries(data.retries)) {
    return -1;
  }
  return 1;
}

export function buildSummary(
  commandId: CommandId,
  resolved: ResolvedCommand,
): string {
  const target = `${resolved.ip}:${resolved.port}`;
  switch (commandId) {
    case 'keyence_connect':
      return `Connect ${target}`;
    case 'keyence_trigger':
      return resolved.resultVariable
        ? `Trigger ${resolved.trigger} → ${resolved.resultVariable}`
        : `Trigger ${resolved.trigger}`;
    case 'keyence_move':
      return `Move to vision pose, ${resolved.speed} mm/s`;
    case 'keyence_close':
      return 'Close Keyence connection';
    case 'keyence_pick':
      return `2D pick ${target}, trigger ${resolved.trigger}, ${resolved.speed} mm/s`;
    case 'keyence_calibration':
      return `Calibration server ${target}`;
    default:
      return 'Keyence';
  }
}

export function buildCommand(
  commandId: CommandId,
  resolved: ResolvedCommand,
): string {
  const ip = JSON.stringify(resolved.ip);
  const trigger = JSON.stringify(resolved.trigger);
  switch (commandId) {
    case 'keyence_connect':
      return `keyence_connect(${ip}, ${resolved.port})`;
    case 'keyence_trigger':
      return `keyence_trigger(${trigger})`;
    case 'keyence_move':
      return `keyence_move(${resolved.speed}, ${resolved.accel})`;
    case 'keyence_close':
      return 'keyence_close()';
    case 'keyence_pick':
      return `keyence_pick(${ip}, ${resolved.port}, ${trigger}, ${resolved.speed}, ${resolved.accel}, ${resolved.retries})`;
    case 'keyence_calibration':
      return `keyence_calibration(${ip}, ${resolved.port})`;
    default:
      return 'tp_log("Unknown Keyence command")';
  }
}

export function isIpv4(value: string): boolean {
  return IPV4.test(value.trim());
}

export function isPort(value: unknown): boolean {
  const port = Number(value);
  return Number.isInteger(port) && port >= 1 && port <= 65535;
}

export function isPositive(value: unknown): boolean {
  const number = Number(value);
  return Number.isFinite(number) && number > 0;
}

export function isRetries(value: unknown): boolean {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0;
}
