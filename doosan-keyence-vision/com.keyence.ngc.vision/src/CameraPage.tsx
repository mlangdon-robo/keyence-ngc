import { ModuleContext } from 'dart-api';
import React, { useEffect, useState } from 'react';
import { Box, Paper, Typography } from '@mui/material';
import SettingsInputAntennaIcon from '@mui/icons-material/SettingsInputAntenna';
import Database, {
  InitialSettings,
  KeyenceSettings,
  TABLE_COLUMN_IP,
  TABLE_COLUMN_PORT,
  TABLE_COLUMN_TRIGGER,
} from './DatabaseManager';
import SettingsField from './SettingsField';
import { isIpv4, isPort } from './UserCommand/commands';
import styles from './MainPage1.scss';

interface CameraPageProps {
  moduleContext: ModuleContext;
}

export default function CameraPage(props: CameraPageProps) {
  const [settings, setSettings] = useState<KeyenceSettings>(InitialSettings);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const db = Database.getInstance(props.moduleContext);

  useEffect(() => {
    db.getDataAll().then((data) => {
      if (data) {
        setSettings(data);
      }
    });
  }, []);

  const save = async (
    key: 'ip' | 'port' | 'trigger',
    column: typeof TABLE_COLUMN_IP | typeof TABLE_COLUMN_PORT | typeof TABLE_COLUMN_TRIGGER,
    value: string,
  ) => {
    let error = '';
    let stored: string | number = value.trim();
    if (key === 'ip' && !isIpv4(value)) {
      error = 'Enter an IPv4 address, for example 192.168.137.10';
    }
    if (key === 'port') {
      if (!isPort(value)) {
        error = 'Enter a port from 1 to 65535';
      } else {
        stored = Number(value);
      }
    }
    if (key === 'trigger' && value.trim() === '') {
      error = 'Enter the trigger command, for example T1';
    }
    setErrors((current) => ({ ...current, [key]: error }));
    if (error) {
      return;
    }
    setSettings((current) => ({ ...current, [key]: stored }));
    await db.saveData(column, stored);
  };

  return (
    <Paper elevation={0} className={styles['content-card']}>
      <Box className={styles['card-header']}>
        <SettingsInputAntennaIcon className={styles['card-header-icon']} />
        <Typography variant="h5" component="h2" className={styles['card-title']}>
          Camera connection
        </Typography>
      </Box>
      <Typography variant="body2" className={styles['card-subtitle']}>
        The robot is the TCP client. These values are the defaults from the NGC
        sample programs: 192.168.137.10 port 8500, trigger T1.
      </Typography>
      <Box className={styles['input-container']} sx={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <SettingsField
          label="Camera IP address"
          value={settings.ip}
          error={errors.ip}
          onChange={(value) => setSettings((current) => ({ ...current, ip: value }))}
          onBlur={() => save('ip', TABLE_COLUMN_IP, settings.ip)}
        />
        <SettingsField
          label="TCP port"
          type="number"
          value={settings.port}
          error={errors.port}
          onChange={(value) =>
            setSettings((current) => ({ ...current, port: Number(value) }))
          }
          onBlur={() => save('port', TABLE_COLUMN_PORT, String(settings.port))}
        />
        <SettingsField
          label="Trigger command"
          value={settings.trigger}
          helper="Sent with CR LF. The 2D sample uses T1."
          error={errors.trigger}
          onChange={(value) =>
            setSettings((current) => ({ ...current, trigger: value }))
          }
          onBlur={() => save('trigger', TABLE_COLUMN_TRIGGER, settings.trigger)}
        />
      </Box>
    </Paper>
  );
}
