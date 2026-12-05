# Keyence NGC Vision

Doosan user-command module for the Keyence vision sensor. The DRL library is built from:

- `NGC_keyence_2D_vision_sample_program.drl` — connect, trigger `T1`, move to the returned pose, close
- `NGC_keyence_vision_setup.drl` — Keyence `CRBT` calibration protocol

The module project follows the [Dr.Dart user-command sample](https://github.com/Dr-Dart/user-module-sample-user-command) (User Command V2, SDK 4).

## Task Editor commands

| Command | DRL call | What it does |
| --- | --- | --- |
| Connect Camera | `keyence_connect(ip, port)` | TCP client to the sensor |
| Trigger Image | `keyence_trigger("T1")` | Returns 0 on OK, 1 on NG, and stores the pose |
| Move to Vision Pose | `keyence_move(speed, accel)` | `movel` to the last OK pose, base frame |
| Close Camera | `keyence_close()` | Closes the socket |
| 2D Vision Pick | `keyence_pick(...)` | The 2D sample as one command |
| Vision Calibration | `keyence_calibration(ip, port)` | Runs the CRBT command loop until the task is stopped |

Camera IP, port, trigger, speeds, and retries are set on the module main screen. A command can override them. Trigger and 2D Vision Pick can write the return value into a Task Editor variable (`0` = OK, `1` = NG).

Default connection, taken from the sample programs: `192.168.137.10` port `8500`.

## Build

Open `doosan-keyence-vision` in Dr.Dart-IDE, or from `com.keyence.ngc.vision`:

```
npm install
npm run build
```

The packaged module is `com.keyence.ngc.vision/output/com.keyence.ngc.vision_1.0.0.dm`. Install that file in Dr.Dart-Platform, then add the Keyence commands in Task Editor.

Run the vision setup program on the Keyence sensor before Vision Calibration. The robot answers position and move requests from the sensor. Tool data in that protocol is read from Modbus inputs `tx`, `ty`, `tz`, `ta`, `tb`, and `tc`, the same inputs used by `NGC_keyence_vision_setup.drl`. Reduce speed before the first calibration or pick.
