// Runs the Python helper scripts in backend/python, on Windows, macOS or Linux.
const fs = require("fs");
const path = require("path");
const { execFile } = require("child_process");

const PY_DIR = path.join(__dirname, "..", "python");

/** PYTHON_PATH from .env, else the project's virtualenv, else python/python3 on PATH. */
const pythonBin = () => {
  if (process.env.PYTHON_PATH) return process.env.PYTHON_PATH;
  const candidates = [
    path.join(PY_DIR, "venv", "Scripts", "python.exe"), // Windows venv
    path.join(PY_DIR, "venv", "bin", "python"), // macOS / Linux venv
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (found) return found;
  return process.platform === "win32" ? "python" : "python3";
};

/** Run a script and return its stdout (trimmed). */
const runPython = (script, args = [], timeoutMs = 120000) =>
  new Promise((resolve, reject) => {
    execFile(
      pythonBin(),
      [path.join(PY_DIR, script), ...args],
      { timeout: timeoutMs, maxBuffer: 10 * 1024 * 1024 },
      (err, stdout, stderr) => {
        if (err) return reject(new Error(`${script} failed: ${stderr || err.message}`));
        resolve(String(stdout).trim());
      }
    );
  });

module.exports = { runPython, pythonBin };
