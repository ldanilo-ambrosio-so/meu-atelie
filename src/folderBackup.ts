import Dexie from "dexie";
import { makeBackup, type State } from "./domain";

export interface LinkedDirectory {
  readonly name: string;
  queryPermission?: (options: {
    mode: "readwrite";
  }) => Promise<PermissionState>;
  requestPermission?: (options: {
    mode: "readwrite";
  }) => Promise<PermissionState>;
  getFileHandle: (
    name: string,
    options: { create: true },
  ) => Promise<{
    createWritable: () => Promise<{
      write: (data: string) => Promise<void>;
      close: () => Promise<void>;
      abort?: () => Promise<void>;
    }>;
  }>;
}
export type FolderRecord = {
  id: "main";
  handle: LinkedDirectory;
  lastSaved: string | null;
};
export interface FolderStore {
  load: () => Promise<FolderRecord | undefined>;
  save: (value: FolderRecord) => Promise<unknown>;
  clear: () => Promise<unknown>;
}
export type FolderStatus = {
  name: string;
  permission: PermissionState | "none";
  lastSaved: string | null;
  busy: boolean;
  error: string;
};
export const EMPTY_FOLDER: FolderStatus = {
  name: "",
  permission: "none",
  lastSaved: null,
  busy: false,
  error: "",
};
export function folderSupported() {
  return (
    typeof window !== "undefined" &&
    typeof (window as Window & { showDirectoryPicker?: unknown })
      .showDirectoryPicker === "function"
  );
}
function createStore(): FolderStore {
  const store = new Dexie("meu-atelie-vinculo-pasta");
  store.version(1).stores({ links: "id" });
  return {
    load: () => store.table<FolderRecord>("links").get("main"),
    save: (value) => store.table("links").put(value),
    clear: () => store.table("links").delete("main"),
  };
}
function pickDirectory() {
  const picker = (
    window as Window & {
      showDirectoryPicker?: (options: {
        mode: "readwrite";
        id: string;
      }) => Promise<LinkedDirectory>;
    }
  ).showDirectoryPicker;
  if (!picker)
    throw new Error(
      "Este navegador não permite vincular pastas. Use Chrome ou Edge no computador; o backup por download continua disponível.",
    );
  return picker.call(window, { mode: "readwrite", id: "meu-atelie-backups" });
}
/** Guarda apenas o acesso à pasta fora do backup; o banco principal continua independente. */
export class FolderBackup {
  private handle: LinkedDirectory | null = null;
  private status: FolderStatus = { ...EMPTY_FOLDER };
  private listeners = new Set<(state: FolderStatus) => void>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private initTask: Promise<void> | undefined;
  private queue: Promise<void> = Promise.resolve();
  private revision = 0;
  constructor(
    private readState: () => Promise<State>,
    private store: FolderStore = createStore(),
    private picker: () => Promise<LinkedDirectory> = pickDirectory,
  ) {}
  subscribe(listener: (state: FolderStatus) => void) {
    this.listeners.add(listener);
    listener(this.status);
    return () => {
      this.listeners.delete(listener);
    };
  }
  private update(patch: Partial<FolderStatus>) {
    this.status = { ...this.status, ...patch };
    for (const listener of this.listeners) listener(this.status);
  }
  private permission(handle: LinkedDirectory) {
    return handle.queryPermission
      ? handle.queryPermission({ mode: "readwrite" })
      : Promise.resolve<PermissionState>("granted");
  }
  init() {
    if (!this.initTask) this.initTask = this.restore();
    return this.initTask;
  }
  private async restore() {
    const revision = this.revision;
    try {
      const record = await this.store.load();
      if (revision !== this.revision || !record) return;
      const permission = await this.permission(record.handle);
      if (revision !== this.revision) return;
      this.handle = record.handle;
      this.update({
        name: record.handle.name,
        permission,
        lastSaved: record.lastSaved,
        error: "",
      });
    } catch {
      if (revision === this.revision)
        this.update({
          error:
            "Não foi possível recuperar o vínculo da pasta. Vincule novamente; seus dados continuam neste navegador.",
        });
    }
  }
  async link() {
    // A seleção é iniciada diretamente no clique, antes de acessar o banco.
    const selected = await this.picker();
    const permission = await this.permission(selected);
    if (permission !== "granted")
      throw new Error(
        "Autorize a leitura e gravação para vincular esta pasta.",
      );
    this.cancelScheduled();
    await this.queue.catch(() => {});
    await this.store.save({ id: "main", handle: selected, lastSaved: null });
    this.revision++;
    this.cancelScheduled();
    this.handle = selected;
    this.update({
      name: selected.name,
      permission,
      lastSaved: null,
      error: "",
    });
    await this.saveNow();
  }
  async reconnect() {
    const handle = this.handle;
    if (!handle) return this.link();
    const permission = handle.requestPermission
      ? await handle.requestPermission({ mode: "readwrite" })
      : await this.permission(handle);
    this.update({ permission, error: "" });
    if (permission !== "granted")
      throw new Error(
        "O acesso à pasta não foi autorizado. Clique em Reconectar pasta para tentar novamente.",
      );
    await this.saveNow();
  }
  schedule() {
    if (!this.handle || this.status.permission !== "granted") return;
    this.cancelScheduled();
    this.timer = setTimeout(() => {
      this.timer = undefined;
      void this.saveNow().catch(() => {});
    }, 700);
  }
  saveNow() {
    this.cancelScheduled();
    const revision = this.revision;
    const task = this.queue.catch(() => {}).then(() => this.write(revision));
    this.queue = task;
    return task;
  }
  private async write(revision: number) {
    const handle = this.handle;
    if (!handle || revision !== this.revision) return;
    this.update({ busy: true, error: "" });
    let writable:
      | Awaited<
          ReturnType<
            Awaited<
              ReturnType<LinkedDirectory["getFileHandle"]>
            >["createWritable"]
          >
        >
      | undefined;
    try {
      const permission = await this.permission(handle);
      if (revision !== this.revision) return;
      this.update({ permission });
      if (permission !== "granted")
        throw new Error(
          "O navegador precisa de autorização para salvar na pasta. Clique em Reconectar pasta.",
        );
      const state = await this.readState();
      const contents = makeBackup(state);
      if (revision !== this.revision) return;
      const stamp = new Date().toISOString();
      const name = `meu-atelie-${stamp.replace(/[:.]/g, "-")}-${crypto.randomUUID()}.json`;
      const file = await handle.getFileHandle(name, { create: true });
      writable = await file.createWritable();
      await writable.write(contents);
      await writable.close();
      writable = undefined;
      if (revision === this.revision) {
        await this.store.save({ id: "main", handle, lastSaved: stamp });
        this.update({ lastSaved: stamp, error: "" });
      }
    } catch (e) {
      if (writable?.abort) await writable.abort().catch(() => {});
      const detail =
        e instanceof Error ? e.message : "Não foi possível gravar a cópia.";
      if (revision === this.revision)
        this.update({
          error: `Falha no backup da pasta. ${detail} Seus dados permanecem no navegador.`,
        });
      throw e;
    } finally {
      if (revision === this.revision) this.update({ busy: false });
    }
  }
  async unlink() {
    this.cancelScheduled();
    await this.queue.catch(() => {});
    await this.store.clear();
    this.revision++;
    this.cancelScheduled();
    this.handle = null;
    this.update({ ...EMPTY_FOLDER });
  }
  cancelScheduled() {
    if (this.timer !== undefined) {
      clearTimeout(this.timer);
      this.timer = undefined;
    }
  }
}
