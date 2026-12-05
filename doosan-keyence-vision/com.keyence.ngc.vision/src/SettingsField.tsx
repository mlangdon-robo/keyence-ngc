import React from 'react';
import { Box, TextField, Typography } from '@mui/material';
import styles from './MainPage1.scss';

interface SettingsFieldProps {
  label: string;
  value: string | number;
  helper?: string;
  error?: string;
  type?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
}

export default function SettingsField(props: SettingsFieldProps) {
  return (
    <Box className={styles['input-row']}>
      <Typography className={styles['input-label']} component="label">
        {props.label}
      </Typography>
      <TextField
        variant="outlined"
        size="medium"
        fullWidth
        type={props.type ?? 'text'}
        value={props.value}
        error={Boolean(props.error)}
        helperText={props.error || props.helper}
        onChange={(event) => props.onChange(event.target.value)}
        onBlur={props.onBlur}
        className={styles['fancy-textfield']}
      />
    </Box>
  );
}
