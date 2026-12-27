"""Confere o ZIP portátil e os links públicos, sem operações remotas."""
from pathlib import Path
import hashlib
import json
import zipfile

root = Path(__file__).resolve().parents[1]
config = json.loads((root / 'publicacao.json').read_text())
manifest = json.loads((root / 'distribuicao/manifest.json').read_text())
archive = root / 'distribuicao' / config['archive']
expected = {f'{config["directory"]}/{name}' for name in ('index.html', 'LICENSE', 'LEIA-ME.txt', 'VERSION.txt', 'iniciar-app.sh')}
with zipfile.ZipFile(archive) as package:
    assert set(package.namelist()) == expected, 'Conteúdo inesperado no ZIP.'
    assert package.testzip() is None, 'ZIP corrompido.'
    assert package.read(f'{config["directory"]}/index.html') == (root / 'index.html').read_bytes()
    assert package.read(f'{config["directory"]}/LICENSE') == (root / 'LICENSE').read_bytes()
    assert package.read(f'{config["directory"]}/VERSION.txt').decode().strip() == manifest['version']
assert hashlib.sha256(archive.read_bytes()).hexdigest() == manifest['sha256']
readme = (root / 'README.md').read_text()
assert f'[Abrir e usar online]({manifest["online"]})' in readme
assert f'[Baixar para o computador]({manifest["download"]})' in readme
assert (root / '.nojekyll').is_file()
print('ZIP, HTML, licença, versão, integridade e links do README conferidos.')
