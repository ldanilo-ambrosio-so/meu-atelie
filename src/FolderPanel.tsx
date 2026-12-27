import { FolderOpen, RefreshCw, Save, Unplug } from "lucide-react";
import { folderSupported, type FolderStatus } from "./folderBackup";
export function FolderPanel({
  state,
  onLink,
  onReconnect,
  onSave,
  onUnlink,
}: {
  state: FolderStatus;
  onLink: () => void;
  onReconnect: () => void;
  onSave: () => void;
  onUnlink: () => void;
}) {
  const linked = !!state.name,
    active = linked && state.permission === "granted";
  return (
    <div className="folder-panel">
      <div className="notice">
        Escolha uma pasta para guardar cópias automáticas dos seus dados em
        JSON. Cada cópia recebe um nome com data e hora; os arquivos anteriores
        são preservados.
      </div>
      {!folderSupported() && (
        <p className="form-error" role="alert">
          A seleção de pasta não está disponível neste navegador. Abra o
          index.html no Chrome ou Edge no computador, ou use o backup por
          download em Configurações.
        </p>
      )}
      <div className="folder-current">
        <FolderOpen size={25} />
        <div>
          <strong>{state.name || "Nenhuma pasta vinculada"}</strong>
          <p className="muted small">
            {state.busy
              ? "Salvando cópia…"
              : active
                ? "Backups automáticos ativos"
                : linked
                  ? "É necessário autorizar o acesso novamente"
                  : "Os dados continuam salvos neste navegador."}
          </p>
        </div>
      </div>
      {state.lastSaved && (
        <p className="small muted">
          Última cópia na pasta:{" "}
          {new Date(state.lastSaved).toLocaleString("pt-BR")}
        </p>
      )}
      {state.error && (
        <div className="form-error" role="alert">
          {state.error}
        </div>
      )}
      <div className="folder-actions">
        {linked && !active && (
          <button className="button primary" onClick={onReconnect}>
            <RefreshCw size={17} />
            Reconectar pasta
          </button>
        )}
        {active && (
          <button
            className="button primary"
            disabled={state.busy}
            onClick={onSave}
          >
            <Save size={17} />
            {state.busy ? "Salvando…" : "Salvar cópia agora"}
          </button>
        )}
        <button
          className={"button " + (linked ? "secondary" : "primary")}
          disabled={!folderSupported() || state.busy}
          onClick={onLink}
        >
          <FolderOpen size={17} />
          {linked ? "Trocar pasta" : "Escolher pasta"}
        </button>
        {linked && (
          <button
            className="button secondary"
            disabled={state.busy}
            onClick={onUnlink}
          >
            <Unplug size={17} />
            Desvincular
          </button>
        )}
      </div>
      <p className="small muted">
        Para recuperar uma cópia, use Configurações → Restaurar backup. O
        vínculo não importa arquivos automaticamente nem sincroniza aparelhos.
      </p>
    </div>
  );
}
