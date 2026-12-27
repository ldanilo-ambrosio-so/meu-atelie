"""Gera o pacote portátil; não se conecta ao GitHub nem publica arquivos."""
from pathlib import Path
from html.parser import HTMLParser
import hashlib
import json
import re
import stat
import zipfile

ROOT = Path(__file__).resolve().parents[1]
config = json.loads((ROOT / 'publicacao.json').read_text())
version = json.loads((ROOT / 'package.json').read_text())['version']
for key in ('owner', 'repository', 'directory'):
    if not re.fullmatch(r'[A-Za-z0-9_.-]+', config[key]):
        raise SystemExit(f'Valor inválido na configuração: {key}')
if Path(config['archive']).name != config['archive'] or not config['archive'].endswith('.zip'):
    raise SystemExit('Nome de ZIP inválido.')
html = (ROOT / 'index.html').read_bytes()
if html != (ROOT / 'dist/index.html').read_bytes():
    raise SystemExit('Execute o build: index.html e dist/index.html são diferentes.')

class Standalone(HTMLParser):
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == 'script' and ('src' in attrs or attrs.get('type') == 'module'):
            raise ValueError('O pacote precisa de HTML autossuficiente.')
        if tag == 'link' and attrs.get('rel') == 'stylesheet':
            raise ValueError('O pacote depende de CSS externo.')
Standalone().feed(html.decode('utf-8'))
owner, repo = config['owner'], config['repository']
online = f'https://{owner}.github.io/{repo}/'
release = f'https://github.com/{owner}/{repo}/releases/latest/download/{config["archive"]}'
help_text = f'''MEU ATELIÊ — versão {version}

COMO ABRIR
1. Extraia todos os arquivos do ZIP.
2. Abra index.html no seu navegador (duplo clique).
Não é necessário instalar programas nem iniciar servidor.
Os recursos locais funcionam sem internet; WhatsApp requer conexão.

VERSÃO ONLINE
{online}

DOWNLOAD DAS PRÓXIMAS VERSÕES
{release}

SEUS DADOS
Os cadastros ficam no navegador, não dentro deste HTML.
Faça backups em Configurações. Para trocar de aparelho, de navegador ou
entre a versão online e o arquivo local, exporte e restaure o backup JSON.
Mantenha o HTML no mesmo caminho ao atualizar e faça backup antes.

PASTA DE BACKUPS
Vincular pasta permite cópias automáticas em navegadores compatíveis.
A seleção depende do suporte do navegador; use Chrome ou Edge no computador.
Para recuperar uma cópia, use Configurações > Restaurar backup.
Não há sincronização automática entre aparelhos.

DEMONSTRAÇÃO
Conhecer demonstração abre exemplos isolados dos dados reais.
As alterações nos exemplos são descartadas ao sair ou recarregar.

LICENÇA
MIT — veja o arquivo LICENSE incluído.
Desenvolvido por Lucio Danilo: https://github.com/{owner}
'''
files = {
    'index.html': (html, 0o644),
    'LICENSE': ((ROOT / 'LICENSE').read_bytes(), 0o644),
    'LEIA-ME.txt': (help_text.encode('utf-8'), 0o644),
    'VERSION.txt': ((version + '\n').encode(), 0o644),
    'iniciar-app.sh': ((ROOT / 'iniciar-app.sh').read_bytes(), 0o755),
}
out = ROOT / 'distribuicao'
out.mkdir(exist_ok=True)
archive = out / config['archive']
with zipfile.ZipFile(archive, 'w', compression=zipfile.ZIP_DEFLATED, compresslevel=9) as package:
    for name, (data, mode) in files.items():
        info = zipfile.ZipInfo(f'{config["directory"]}/{name}', (2026, 12, 27, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.create_system = 3
        info.external_attr = (stat.S_IFREG | mode) << 16
        package.writestr(info, data)
digest = hashlib.sha256(archive.read_bytes()).hexdigest()
(out / 'SHA256SUMS.txt').write_text(f'{digest}  {config["archive"]}\n')
(out / 'manifest.json').write_text(json.dumps({
    'application': 'Meu Ateliê', 'version': version, 'archive': config['archive'],
    'bytes': archive.stat().st_size, 'sha256': digest, 'online': online, 'download': release,
}, ensure_ascii=False, indent=2) + '\n')
print(f'Pacote pronto: {archive} ({archive.stat().st_size / 1024 / 1024:.2f} MB)')
