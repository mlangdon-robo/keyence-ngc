import { ModuleContext } from 'dart-api';
import React, { useEffect, useState } from 'react';
import { Box, Paper, Typography } from '@mui/material';
import SpeedIcon from '@mui/icons-material/Speed';
import Database, {
  InitialSettings,
  KeyenceSettings,
  TABLE_COLUMN_ACCEL,
  TABLE_COLUMN_ACCEL_JOINT,
  TABLE_COLUMN_RETRIES,
  TABLE_COLUMN_SPEED,
  TABLE_COLUMN_SPEED_JOINT,
} from './DatabaseManager';
import SettingsField from './SettingsField';
import { isPositive, isRetries } from './UserCommand/commands';
import styles from './MainPage1.scss';

interface MotionPageProps {
  moduleContext: ModuleContext;
}

type MotionKey = 'speed' | 'accel' | 'speedJoint' | 'accelJoint' | 'retries';

const COLUMNS = {
  speed: TABLE_COLUMN_SPEED,
  accel: TABLE_COLUMN_ACCEL,
  speedJoint: TABLE_COLUMN_SPEED_JOINT,
  accelJoint: TABLE_COLUMN_ACCEL_JOINT,
  retries: TABLE_COLUMN_RETRIES,
} as const;

export default function MotionPage(props: MotionPageProps) {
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

  const save = async (key: MotionKey, value: string) => {
    const valid = key === 'retries' ? isRetries(value) : isPositive(value);
    const error = valid
      ? ''
      : key === 'retries'
        ? 'Enter 0 to retry until OK, or a positive integer limit'
        : 'Enter a number greater than 0';
    setErrors((current) => ({ ...current, [key]: error }));
    if (!valid) {
      return;
    }
    const stored = Number(value);
    setSettings((current) => ({ ...current, [key]: stored }));
    await db.saveData(COLUMNS[key], stored);
  };

  return (
    <Paper elevation={0} className={styles['content-card']}>
      <Box className={styles['card-header']}>
        <SpeedIcon className={styles['card-header-icon']} />
        <Typography variant="h5" component="h2" className={styles['card-title']}>
          Motion
        </Typography>
      </Box>
      <Typography variant="body2" className={styles['card-subtitle']}>
        Linear speed is used by the 2D move. Joint speed is used while the
        Keyence sensor commands calibration moves. Retries 0 matches the sample
        program and keeps triggering until the result is OK.
      </Typography>
      <Box className={styles['input-container']} sx={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        <SettingsField
          label="Linear speed (mm/s)"
          type="number"
          value={settings.speed}
          error={errors.speed}
          onChange={(value) =>
            setSettings((current) => ({ ...current, speed: Number(value) }))
          }
          onBlur={() => save('speed', String(settings.speed))}
        />
        <SettingsField
          label="Linear acceleration (mm/s²)"
          type="number"
          value={settings.accel}
          error={errors.accel}
          onChange={(value) =>
            setSettings((current) => ({ ...current, accel: Number(value) }))
          }
          onBlur={() => save('accel', String(settings.accel))}
        />
        <SettingsField
          label="Joint speed (deg/s)"
          type="number"
          value={settings.speedJoint}
          error={errors.speedJoint}
          onChange={(value) =>
            setSettings((current) => ({ ...current, speedJoint: Number(value) }))
          }
          onBlur={() => save('speedJoint', String(settings.speedJoint))}
        />
        <SettingsField
          label="Joint acceleration (deg/s²)"
          type="number"
          value={settings.accelJoint}
          error={errors.accelJoint}
          onChange={(value) =>
            setSettings((current) => ({ ...current, accelJoint: Number(value) }))
          }
          onBlur={() => save('accelJoint', String(settings.accelJoint))}
        />
        <SettingsField
          label="Trigger retries"
          type="number"
          value={settings.retries}
          helper="0 keeps triggering until the vision result is OK."
          error={errors.retries}
          onChange={(value) =>
            setSettings((current) => ({ ...current, retries: Number(value) }))
          }
          onBlur={() => save('retries', String(settings.retries))}
        />
      </Box>
    </Paper>
  );
}
