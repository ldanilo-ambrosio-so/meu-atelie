import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FolderBackup,
  EMPTY_FOLDER,
  type FolderRecord,
  type FolderStatus,
  type FolderStore,
  type LinkedDirectory,
} from "../src/folderBackup";
import { emptyState, parseBackup } from "../src/domain";
function rig() {
  const files = new Map<string, string>();
  let saved: FolderRecord | undefined;
  let state = emptyState();
  let permission: PermissionState = "granted";
  let fail = false;
  const aborted = vi.fn();
  const directory: LinkedDirectory = {
    name: "Pasta de teste",
    queryPermission: vi.fn(async () => permission),
    requestPermission: vi.fn(async () => permission),
    getFileHandle: vi.fn(async (name) => ({
      createWritable: async () => {
        let contents = "";
        return {
          write: async (data) => {
            if (fail) throw new Error("Disco cheio");
            contents = data;
          },
          close: async () => {
            files.set(name, contents);
          },
          abort: async () => {
            aborted();
          },
        };
      },
    })),
  };
  const store: FolderStore = {
    load: vi.fn(async () => saved),
    save: vi.fn(async (value) => {
      saved = value;
    }),
    clear: vi.fn(async () => {
      saved = undefined;
    }),
  };
  const picker = vi.fn(async () => directory);
  const manager = new FolderBackup(async () => state, store, picker);
  let status: FolderStatus = { ...EMPTY_FOLDER };
  manager.subscribe((s) => {
    status = s;
  });
  return {
    manager,
    files,
    directory,
    store,
    picker,
    aborted,
    get status() {
      return status;
    },
    get saved() {
      return saved;
    },
    setPermission: (v: PermissionState) => {
      permission = v;
    },
    setFailure: (v: boolean) => {
      fail = v;
    },
    setName: (v: string) => {
      state = { ...state, settings: { ...state.settings, name: v } };
    },
  };
}
afterEach(() => vi.useRealTimers());
describe("vínculo de pasta e backups", () => {
  it("abre a seleção no clique e cria uma cópia válida sem substituir arquivos", async () => {
    const r = rig();
    await r.manager.init();
    await r.manager.link();
    expect(r.picker).toHaveBeenCalledTimes(1);
    expect(r.status.permission).toBe("granted");
    expect(r.files.size).toBe(1);
    const first = [...r.files.entries()][0];
    expect(parseBackup(first[1]).settings.name).toBe("Meu Ateliê");
    r.setName("Meu novo ateliê");
    await r.manager.saveNow();
    expect(r.files.size).toBe(2);
    expect(r.files.get(first[0])).toBe(first[1]);
    expect(r.saved?.lastSaved).toBeTruthy();
    expect(r.status.busy).toBe(false);
  });
  it("agrupa alterações próximas e lê o estado mais recente", async () => {
    vi.useFakeTimers();
    const r = rig();
    await r.manager.link();
    r.setName("Antigo");
    r.manager.schedule();
    await vi.advanceTimersByTimeAsync(300);
    r.setName("Atual");
    r.manager.schedule();
    await vi.advanceTimersByTimeAsync(699);
    expect(r.files.size).toBe(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(r.files.size).toBe(2);
    expect(parseBackup([...r.files.values()][1]).settings.name).toBe("Atual");
    r.manager.cancelScheduled();
  });
  it("recupera o acesso salvo sem abrir seleção ou solicitar autorização automaticamente", async () => {
    const r = rig();
    await r.manager.link();
    const second = new FolderBackup(
      async () => emptyState(),
      r.store,
      r.picker,
    );
    r.setPermission("prompt");
    let status = { ...EMPTY_FOLDER };
    second.subscribe((s) => {
      status = s;
    });
    await second.init();
    expect(status.permission).toBe("prompt");
    expect(status.name).toBe("Pasta de teste");
    expect(r.directory.requestPermission).not.toHaveBeenCalled();
    expect(r.picker).toHaveBeenCalledTimes(1);
    r.setPermission("granted");
    await second.reconnect();
    expect(r.directory.requestPermission).toHaveBeenCalledOnce();
    expect(r.files.size).toBe(2);
  });
  it("permissão recusada não cria arquivo", async () => {
    const r = rig();
    r.setPermission("denied");
    await expect(r.manager.link()).rejects.toThrow("Autorize");
    expect(r.files.size).toBe(0);
    expect(r.saved).toBeUndefined();
  });
  it("revogação da permissão interrompe gravações e preserva cópias anteriores", async () => {
    const r = rig();
    await r.manager.link();
    r.setPermission("prompt");
    await expect(r.manager.saveNow()).rejects.toThrow("autorização");
    expect(r.files.size).toBe(1);
    expect(r.status.permission).toBe("prompt");
    expect(r.status.error).toContain("Seus dados permanecem no navegador");
  });
  it("falha de escrita aborta a cópia e permite tentar novamente", async () => {
    const r = rig();
    await r.manager.link();
    r.setFailure(true);
    await expect(r.manager.saveNow()).rejects.toThrow("Disco cheio");
    expect(r.aborted).toHaveBeenCalledOnce();
    expect(r.files.size).toBe(1);
    expect(r.status.busy).toBe(false);
    r.setFailure(false);
    await r.manager.saveNow();
    expect(r.files.size).toBe(2);
    expect(r.status.error).toBe("");
  });
  it("desvincular cancela pendências sem apagar arquivos", async () => {
    vi.useFakeTimers();
    const r = rig();
    await r.manager.link();
    r.manager.schedule();
    await r.manager.unlink();
    await vi.advanceTimersByTimeAsync(1000);
    expect(r.files.size).toBe(1);
    expect(r.saved).toBeUndefined();
    expect(r.status).toEqual(EMPTY_FOLDER);
  });
  it("cancelar seleção mantém o vínculo anterior e o histórico", async () => {
    const r = rig();
    await r.manager.link();
    r.picker.mockRejectedValueOnce(new DOMException("Cancelado", "AbortError"));
    await expect(r.manager.link()).rejects.toMatchObject({
      name: "AbortError",
    });
    expect(r.status.name).toBe("Pasta de teste");
    expect(r.files.size).toBe(1);
  });
});
