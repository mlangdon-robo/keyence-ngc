/*
    BSD 3-Clause License
    Copyright (c) 2023, Doosan Robotics Inc.
*/
import {
  ModuleContext,
  BaseModule,
  ModuleScreen,
  ModuleScreenProps,
  System,
  logger,
  ModuleService,
} from 'dart-api';
import React from 'react';
import { ThemeProvider } from '@mui/material/styles';
import { Box, Button, Grid } from '@mui/material';
import SettingsInputAntennaIcon from '@mui/icons-material/SettingsInputAntenna';
import SpeedIcon from '@mui/icons-material/Speed';
import DrlUtils from './DrlUtils';
import {
  CalibrationScreen,
  CloseScreen,
  ConnectScreen,
  MoveScreen,
  PickScreen,
  TriggerScreen,
} from './UserCommand/KeyencePipScreen';
import KeyenceService from './UserCommand/KeyenceService';
import CameraPage from './CameraPage';
import MotionPage from './MotionPage';
import { ErrorBoundary } from 'react-error-boundary';
import { ErrorFallback } from './ErrorFallback';
import styles from './index.scss';

const PIP_SCREENS: Record<string, typeof ModuleScreen> = {
  keyence_connect: ConnectScreen,
  keyence_trigger: TriggerScreen,
  keyence_move: MoveScreen,
  keyence_close: CloseScreen,
  keyence_pick: PickScreen,
  keyence_calibration: CalibrationScreen,
};

(() => {
  System.registerModuleMainClassCreator((packageInfo) => new Module(packageInfo));
})();

class Module extends BaseModule {
  getModuleScreen(componentId: string) {
    logger.debug(`getModuleScreen: ${this.packageInfo.packageName}, ${componentId}`);
    if (componentId === 'MainScreen') {
      return MainScreen;
    }
    return PIP_SCREENS[componentId] ?? null;
  }

  getModuleService(componentId: string): typeof ModuleService | null {
    logger.debug(`getModuleService: ${this.packageInfo.packageName}, ${componentId}`);
    if (PIP_SCREENS[componentId]) {
      return KeyenceService;
    }
    return null;
  }
}

class MainScreen extends ModuleScreen {
  constructor(props: ModuleScreenProps) {
    super(props);
    this.state = {
      page: 0,
    };
  }

  componentWillUnmount() {
    DrlUtils.deleteInstance();
  }

  handleSetPage = (page: number) => {
    this.setState({
      page: page,
    });
  };

  render() {
    return (
      <ErrorBoundary
        FallbackComponent={ErrorFallback}
        onError={(error, errorInfo) => {
          logger.error(`[MainScreen] ${error.message}`);
          logger.error(`[MainScreen] ${errorInfo.componentStack}`);
        }}
      >
        <ThemeProvider theme={this.systemTheme}>
          <Box className={styles['main-screen-container']}>
            <Box className={styles['main-screen-header']}>
              <Box className={styles['header-title']}>Keyence NGC Vision</Box>
            </Box>
            <Box className={styles['main-screen-body']}>
              <Box className={styles['sidebar']}>
                <PageButtons page={this.state.page} setPage={this.handleSetPage} />
              </Box>
              <Box className={styles['content-area']}>
                <Page moduleContext={this.moduleContext} page={this.state.page} />
              </Box>
            </Box>
          </Box>
        </ThemeProvider>
      </ErrorBoundary>
    );
  }
}

interface IPageButtons {
  page: number;
  setPage: (page: number) => void;
}

function PageButtons(props: IPageButtons) {
  const { page, setPage } = props;
  return (
    <Grid className={styles['page-buttons-grid']}>
      <Button
        variant={page === 0 ? 'contained' : 'outlined'}
        className={styles['page-button']}
        startIcon={<SettingsInputAntennaIcon />}
        onClick={() => setPage(0)}
      >
        Camera
      </Button>
      <Button
        variant={page === 1 ? 'contained' : 'outlined'}
        className={styles['page-button']}
        startIcon={<SpeedIcon />}
        onClick={() => setPage(1)}
      >
        Motion
      </Button>
    </Grid>
  );
}

interface IPageProps {
  moduleContext: ModuleContext;
  page: number;
}

function Page(props: IPageProps) {
  if (props.page === 1) {
    return <MotionPage moduleContext={props.moduleContext} />;
  }
  return <CameraPage moduleContext={props.moduleContext} />;
}
