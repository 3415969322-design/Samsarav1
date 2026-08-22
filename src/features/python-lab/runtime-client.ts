import type {
  PythonRunResult,
  RuntimeCaseConfig,
} from "@/features/python-lab/types";

export type PythonRuntimeStatus = "error" | "loading" | "ready" | "running";

type RuntimeStatusListener = (status: PythonRuntimeStatus, message: string) => void;

type WorkerResponse =
  | { message: string; status: "loading" | "ready"; type: "status" }
  | { requestId: string; result: PythonRunResult; type: "result" }
  | { message: string; requestId?: string; type: "failure" };

type PendingRequest = {
  reject: (error: Error) => void;
  resolve: (result: PythonRunResult) => void;
  timeout: ReturnType<typeof setTimeout>;
};

export class PythonRuntimeClient {
  private listener: RuntimeStatusListener;
  private pending = new Map<string, PendingRequest>();
  private readyPromise!: Promise<void>;
  private rejectReady!: (error: Error) => void;
  private resolveReady!: () => void;
  private worker!: Worker;

  constructor(listener: RuntimeStatusListener) {
    this.listener = listener;
    this.startWorker();
  }

  private startWorker() {
    this.readyPromise = new Promise<void>((resolve, reject) => {
      this.resolveReady = resolve;
      this.rejectReady = reject;
    });
    this.worker = new Worker("/python-runtime/python-runtime.worker.mjs", {
      name: "samsara-python-runtime",
      type: "module",
    });
    this.worker.onmessage = (event: MessageEvent<WorkerResponse>) => this.handleMessage(event.data);
    this.worker.onerror = (event) => {
      const error = new Error(event.message || "Python worker failed to load.");
      this.listener("error", error.message);
      this.rejectReady(error);
      this.rejectPending(error);
    };
    this.listener("loading", "Loading Python runtime...");
    this.worker.postMessage({ type: "initialize" });
  }

  private handleMessage(message: WorkerResponse) {
    if (message.type === "status") {
      this.listener(message.status, message.message);
      if (message.status === "ready") this.resolveReady();
      return;
    }

    if (message.type === "failure") {
      const error = new Error(message.message);
      if (message.requestId) {
        const pending = this.pending.get(message.requestId);
        if (pending) {
          clearTimeout(pending.timeout);
          this.pending.delete(message.requestId);
          pending.reject(error);
        }
      } else {
        this.rejectReady(error);
        this.rejectPending(error);
      }
      this.listener("error", message.message);
      return;
    }

    const pending = this.pending.get(message.requestId);
    if (!pending) return;
    clearTimeout(pending.timeout);
    this.pending.delete(message.requestId);
    pending.resolve(message.result);
    this.listener("ready", "Python runtime ready.");
  }

  private rejectPending(error: Error) {
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timeout);
      pending.reject(error);
    }
    this.pending.clear();
  }

  private restartAfterTimeout(error: Error) {
    this.worker.terminate();
    this.rejectPending(error);
    this.startWorker();
  }

  async run(code: string, runtimeCases: RuntimeCaseConfig[]) {
    await this.readyPromise;
    this.listener("running", "Running Python...");
    const requestId = crypto.randomUUID();

    return new Promise<PythonRunResult>((resolve, reject) => {
      const timeout = setTimeout(() => {
        const error = new Error("Execution stopped after 5 seconds. Check for an infinite loop.");
        this.restartAfterTimeout(error);
      }, 5_000);
      this.pending.set(requestId, { reject, resolve, timeout });
      this.worker.postMessage({ code, requestId, runtimeCases, type: "run" });
    });
  }

  dispose() {
    this.worker.terminate();
    this.rejectPending(new Error("Python runtime closed."));
  }
}
