import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { generateUUID } from "./utils.js";

type TaskStatus = "pending" | "in_progress" | "completed" | "failed" | "timed_out";

export interface TaskResult {
    isError: boolean;
    content?: any;
}

export interface RunOptions {
    /** socket id of the Figma plugin window to send the task to */
    target?: string | undefined;
    /** override the default timeout (ms) */
    timeoutMs?: number | undefined;
}

/** What tool handlers need: run a command in the plugin. TaskManager and SessionTasks both implement it. */
export interface TaskRunner {
    runTask<TResult, TArgs>(command: string, args: TArgs, opts?: RunOptions): Promise<TResult>;
}

export const DEFAULT_TIMEOUT_MS = Number(process.env.CANVAS_PILOT_TIMEOUT_MS) || 30000;

export interface Task {
    id: string;
    command: string;
    args: any;
    target?: string | undefined;
    status: TaskStatus;
    createdAt: Date;
    updatedAt: Date;
    resolve: (result: TaskResult) => void;
    reject: (result: TaskResult) => void;
    result: any;
}

// Task manager is responsible for managing the tasks.
// Task could be added, updated and removed.
// Events are raised when a task is added or updated
export class TaskManager implements TaskRunner {
    private tasks: Task[] = [];

    public runTask<TResult, TArgs>(
        command: string,
        args: TArgs,
        opts: RunOptions = {}): Promise<TResult> {
        const id = generateUUID();
        const timeout = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
        const promise = new Promise((resolve, reject) => {
            setTimeout(() => {
                this.updateTask(id, { error: `Task timed out after ${timeout} ms` }, "timed_out");
            }, timeout);
            this.addTask(id, command, args, resolve, reject, opts.target);
        });
        return promise as Promise<any>;
    }

    public addTask<TArgs>(id: string,
        command: string,
        args: TArgs,
        resolve: (result: any) => void,
        reject: (result: any) => void,
        target?: string) {
        const task: Task = {
            id: id,
            command: command,
            args: args,
            target: target,
            status: 'pending',
            createdAt: new Date(),
            updatedAt: new Date(),
            resolve: resolve,
            reject: reject,
            result: null
        };
        this.tasks.push(task);
        // Call the onTaskAdded event if subscriber(s) exist
        if (typeof this._onTaskAddedCallback === "function") {
            this._onTaskAddedCallback(task);
        }
    }

    private _onTaskAddedCallback?: (task: Task) => void;

    // Register a callback for when a task is added
    public onTaskAdded(callback: (task: Task) => void) {
        this._onTaskAddedCallback = callback;
    }

    public updateTask(id: string, result: any, status: TaskStatus) {

        const task = this.tasks.find(task => task.id === id);
        if (task) {
            if (task.status === 'completed'
                || task.status === 'failed'
                || task.status === 'timed_out') {
                if (task.status !== 'completed') {
                    console.error("Attempt to update task after it has been completed, failed or timed out", id, result, status);
                }
                return;
            }

            task.status = status;
            task.updatedAt = new Date();
        }
        else {
            console.error("Attempt to update task that does not exist", id, result, status);
            return;
        }

        // forget finished tasks after a minute (late replies are logged and ignored)
        setTimeout(() => { this.tasks = this.tasks.filter(t => t.id !== id); }, 60000);

        if (status === 'completed') {
            task?.resolve({
                isError: false,
                content: result,
            });
        } else if (status === 'failed'
            || status === 'timed_out'
        ) {
            task?.resolve({
                isError: true,
                content: result,
            });
        }
    }
}

/** One MCP session's view of the task manager: remembers which Figma file this session talks to. */
export class SessionTasks implements TaskRunner {
    public target?: string | undefined;
    constructor(private readonly manager: TaskManager) { }
    public runTask<TResult, TArgs>(command: string, args: TArgs, opts: RunOptions = {}): Promise<TResult> {
        return this.manager.runTask<TResult, TArgs>(command, args, { target: this.target, ...opts });
    }
}
