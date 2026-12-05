/*
    BSD 3-Clause License
    Copyright (c) 2023, Doosan Robotics Inc.
*/
import {
  IModuleChannel,
  ModuleScreenProps,
  ModuleScreen,
  logger,
  Message,
} from 'dart-api';
import { ThemeProvider } from '@mui/material/styles';
import React from 'react';
import {
  Box,
  Divider,
  Grid,
  Switch,
  TextField,
  FormControlLabel,
  Button,
  Typography,
} from '@mui/material';
import Database, { InitialSettings, KeyenceSettings } from '../DatabaseManager';
import { CHANNEL_GET_CURRENT_DATA, CHANNEL_DATA_CHANGED } from './ChannelConstants';
import {
  CommandData,
  CommandId,
  COMMANDS,
  buildSummary,
  emptyCommandData,
  getValidity,
  resolveCommand,
} from './commands';
import styles from './UserCommandScreen.scss';

interface PipState extends CommandData {
  settings: KeyenceSettings;
  hasError: boolean;
  errorMessage: string;
}

export function createKeyenceScreen(commandId: CommandId) {
  const spec = COMMANDS[commandId];

  return class KeyenceCommandScreen extends ModuleScreen {
    private static readonly TAG = spec.id;
    private channel = {} as IModuleChannel;
    private db = {} as Database;

    constructor(props: ModuleScreenProps) {
      super(props);
      this.state = {
        ...emptyCommandData(InitialSettings),
        settings: InitialSettings,
        hasError: false,
        errorMessage: '',
      } as PipState;
    }

    async componentDidMount() {
      this.db = Database.getInstance(this.moduleContext);
      const settings = (await this.db.getDataAll()) ?? InitialSettings;
      const saved = this.message?.data?.savedData as Partial<CommandData> | undefined;
      const next = saved
        ? { ...emptyCommandData(settings), ...saved }
        : emptyCommandData(settings);
      this.setState({
        ...next,
        settings: settings,
      });
    }

    onScreenVisible(visible: boolean): void {
      if (!visible) {
        return;
      }
      this.db = Database.getInstance(this.moduleContext);
      this.db.getDataAll().then((settings) => {
        this.setState({
          settings: settings ?? InitialSettings,
        });
      });
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
      logger.error(
        `[${KeyenceCommandScreen.TAG}] ${error.message} ${errorInfo.componentStack}`,
      );
      this.setState({
        hasError: true,
        errorMessage: error.message,
      });
    }

    onBind(message: Message, channel: IModuleChannel): boolean {
      this.channel = channel;
      channel.receive(CHANNEL_GET_CURRENT_DATA, () => {
        this.channel.send(CHANNEL_GET_CURRENT_DATA, this.makeResponse());
      });
      return true;
    }

    sendDataToTaskEditor = () => {
      if (this.channel.send === undefined) {
        return;
      }
      this.channel.send(CHANNEL_DATA_CHANGED, this.makeResponse());
    };

    makeResponse = () => {
      const data = this.getCurrentData();
      const resolved = resolveCommand(data, this.state.settings as KeyenceSettings);
      return {
        data: data,
        validity: getValidity(commandId, data),
        summary: buildSummary(commandId, resolved),
      };
    };

    getCurrentData = (): CommandData => {
      const state = this.state as PipState;
      return {
        useOverride: state.useOverride,
        ip: state.ip,
        port: Number(state.port),
        trigger: state.trigger,
        speed: Number(state.speed),
        accel: Number(state.accel),
        retries: Number(state.retries),
        resultVariable: state.resultVariable,
      };
    };

    shown = (name: string): string | number => {
      const state = this.state as PipState;
      if (!state.useOverride) {
        const settings = state.settings;
        if (name === 'ip') return settings.ip;
        if (name === 'port') return settings.port;
        if (name === 'trigger') return settings.trigger;
        if (name === 'speed') return settings.speed;
        if (name === 'accel') return settings.accel;
        if (name === 'retries') return settings.retries;
      }
      return state[name as keyof CommandData] as string | number;
    };

    render() {
      const state = this.state as PipState;
      if (state.hasError) {
        return (
          <ThemeProvider theme={this.systemTheme}>
            <Box className={styles['error-container']}>
              <Box className={styles['error-title']}>Error Occurred</Box>
              <Box className={styles['error-message']}>{state.errorMessage}</Box>
              <Button
                variant="contained"
                onClick={() => this.setState({ hasError: false, errorMessage: '' })}
              >
                Retry
              </Button>
            </Box>
          </ThemeProvider>
        );
      }

      const locked = !state.useOverride;
      return (
        <ThemeProvider theme={this.systemTheme}>
          <Box className={styles['pip-screen-container']}>
            <Box className={styles['pip-header']}>{spec.title}</Box>
            <Divider className={styles['pip-divider']} />
            <Typography variant="body2" sx={{ marginBottom: '16px', color: '#6c757d' }}>
              {spec.help}
            </Typography>
            {spec.fields.length > 0 && (
              <Grid container rowSpacing={2} className={styles['pip-grid-container']}>
                <Grid item className={styles['pip-grid-item']}>
                  Use values from this command
                </Grid>
                <Grid item className={styles['pip-grid-item-end']}>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={state.useOverride}
                        onChange={(event) => {
                          const used = event.target.checked;
                          const settings = (this.state as PipState).settings;
                          this.setState(
                            used
                              ? {
                                  useOverride: true,
                                  ip: settings.ip,
                                  port: settings.port,
                                  trigger: settings.trigger,
                                  speed: settings.speed,
                                  accel: settings.accel,
                                  retries: settings.retries,
                                }
                              : { useOverride: false },
                            this.sendDataToTaskEditor,
                          );
                        }}
                      />
                    }
                    label="Override"
                    labelPlacement="start"
                  />
                </Grid>
                {spec.fields.includes('ip') && (
                  <Field
                    label="Camera IP"
                    value={this.shown('ip')}
                    locked={locked}
                    onChange={(value) => this.setState({ ip: value })}
                    onBlur={this.sendDataToTaskEditor}
                  />
                )}
                {spec.fields.includes('port') && (
                  <Field
                    label="Port"
                    value={this.shown('port')}
                    locked={locked}
                    type="number"
                    onChange={(value) => this.setState({ port: Number(value) })}
                    onBlur={this.sendDataToTaskEditor}
                  />
                )}
                {spec.fields.includes('trigger') && (
                  <Field
                    label="Trigger"
                    value={this.shown('trigger')}
                    locked={locked}
                    onChange={(value) => this.setState({ trigger: value })}
                    onBlur={this.sendDataToTaskEditor}
                  />
                )}
                {spec.fields.includes('speed') && (
                  <Field
                    label="Speed (mm/s)"
                    value={this.shown('speed')}
                    locked={locked}
                    type="number"
                    onChange={(value) => this.setState({ speed: Number(value) })}
                    onBlur={this.sendDataToTaskEditor}
                  />
                )}
                {spec.fields.includes('accel') && (
                  <Field
                    label="Accel (mm/s²)"
                    value={this.shown('accel')}
                    locked={locked}
                    type="number"
                    onChange={(value) => this.setState({ accel: Number(value) })}
                    onBlur={this.sendDataToTaskEditor}
                  />
                )}
                {spec.fields.includes('retries') && (
                  <Field
                    label="Retries (0 = until OK)"
                    value={this.shown('retries')}
                    locked={locked}
                    type="number"
                    onChange={(value) => this.setState({ retries: Number(value) })}
                    onBlur={this.sendDataToTaskEditor}
                  />
                )}
                {spec.fields.includes('result') && (
                  <Field
                    label="Result variable"
                    value={state.resultVariable}
                    locked={false}
                    onChange={(value) => this.setState({ resultVariable: value })}
                    onBlur={this.sendDataToTaskEditor}
                  />
                )}
              </Grid>
            )}
          </Box>
        </ThemeProvider>
      );
    }
  };
}

interface FieldProps {
  label: string;
  value: string | number;
  locked: boolean;
  type?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
}

function Field(props: FieldProps) {
  return (
    <>
      <Grid item className={styles['pip-grid-item']}>
        {props.label}
      </Grid>
      <Grid item className={styles['pip-grid-item']}>
        <TextField
          fullWidth
          size="small"
          type={props.type ?? 'text'}
          value={props.value}
          InputProps={{ readOnly: props.locked }}
          onChange={(event) => props.onChange(event.target.value)}
          onBlur={props.onBlur}
        />
      </Grid>
    </>
  );
}

export const ConnectScreen = createKeyenceScreen('keyence_connect');
export const TriggerScreen = createKeyenceScreen('keyence_trigger');
export const MoveScreen = createKeyenceScreen('keyence_move');
export const CloseScreen = createKeyenceScreen('keyence_close');
export const PickScreen = createKeyenceScreen('keyence_pick');
export const CalibrationScreen = createKeyenceScreen('keyence_calibration');
