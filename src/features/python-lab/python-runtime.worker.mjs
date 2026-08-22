const workerScope = self;
let runtimePromise = null;

const inspector = String.raw`
import json as __samsara_json

def __samsara_safe(value, depth=0):
    if depth > 5:
        return {"__type__": type(value).__name__, "__truncated__": True}
    if value is None or isinstance(value, (bool, int, float, str)):
        return value
    if isinstance(value, (list, tuple, set)):
        return [__samsara_safe(item, depth + 1) for item in value]
    if isinstance(value, dict):
        return {str(key): __samsara_safe(item, depth + 1) for key, item in value.items()}
    return {"__type__": type(value).__name__}

def __samsara_probe(expression):
    try:
        return {"ok": True, "value": __samsara_safe(eval(expression, globals()))}
    except Exception as error:
        return {"ok": False, "error": f"{type(error).__name__}: {error}"}

__samsara_payload = {
    "globals": {
        key: __samsara_safe(value)
        for key, value in globals().copy().items()
        if not key.startswith("_") and key not in {"json"}
    },
    "probes": {
        key: __samsara_probe(expression)
        for key, expression in __samsara_probes__.items()
    },
}
__samsara_json.dumps(__samsara_payload)
`;

function send(message) {
  workerScope.postMessage(message);
}

async function getRuntime() {
  if (!runtimePromise) {
    runtimePromise = (async () => {
      send({
        message: "Loading the local Python runtime. The first load can take a moment.",
        status: "loading",
        type: "status",
      });
      const indexURL = new URL("/python-runtime/", workerScope.location.origin).href;
      const moduleURL = new URL("pyodide.mjs", indexURL).href;
      const pyodideModule = await import(moduleURL);
      const runtime = await pyodideModule.loadPyodide({ indexURL });
      send({ message: "Python runtime ready.", status: "ready", type: "status" });
      return runtime;
    })();
  }

  return runtimePromise;
}

function normalizeError(error) {
  return error instanceof Error ? error.message : String(error);
}

async function runCase(runtime, code, runtimeCase) {
  const stdout = [];
  const stderr = [];
  runtime.setStdout({ batched: (output) => stdout.push(output) });
  runtime.setStderr({ batched: (output) => stderr.push(output) });
  const globals = runtime.toPy(runtimeCase.inputs);
  const probes = runtime.toPy(runtimeCase.probes);

  try {
    await runtime.runPythonAsync(code, { globals });
    globals.set("__samsara_probes__", probes);
    const serialized = await runtime.runPythonAsync(inspector, { globals });
    const snapshot = JSON.parse(String(serialized));

    return {
      globals: snapshot.globals,
      id: runtimeCase.id,
      probes: snapshot.probes,
      stderr: stderr.join("\n"),
      stdout: stdout.join("\n"),
    };
  } catch (error) {
    return {
      error: normalizeError(error),
      globals: {},
      id: runtimeCase.id,
      probes: {},
      stderr: stderr.join("\n"),
      stdout: stdout.join("\n"),
    };
  } finally {
    probes.destroy();
    globals.destroy();
  }
}

async function runCode(code, runtimeCases) {
  const startedAt = performance.now();
  const runtime = await getRuntime();
  const cases = [];

  for (const runtimeCase of runtimeCases) {
    const result = await runCase(runtime, code, runtimeCase);
    cases.push(result);
    if (result.error) break;
  }

  return { cases, durationMs: Math.round(performance.now() - startedAt) };
}

workerScope.onmessage = async (event) => {
  if (event.data.type === "initialize") {
    try {
      await getRuntime();
    } catch (error) {
      runtimePromise = null;
      send({ message: normalizeError(error), type: "failure" });
    }
    return;
  }

  try {
    const result = await runCode(event.data.code, event.data.runtimeCases);
    send({ requestId: event.data.requestId, result, type: "result" });
  } catch (error) {
    send({ message: normalizeError(error), requestId: event.data.requestId, type: "failure" });
  }
};
