"""Build the separate Foundry preview install without changing the stable module."""
import argparse
import io
import json
import re
import subprocess
import tarfile
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile

parser = argparse.ArgumentParser()
parser.add_argument('commit')
parser.add_argument('version')
parser.add_argument('output', type=Path)
args = parser.parse_args()
# Foundry does not support SemVer prerelease suffixes when checking for updates.
if not re.fullmatch(r"(?:0|[1-9][0-9]*)(?:[.](?:0|[1-9][0-9]*)){2}", args.version):
    parser.error("Use uma versão numérica X.Y.Z sem sufixo de prévia.")
preview_id = 'otherside-combat-v2-preview'
url = 'https://raw.githubusercontent.com/v0iddreamer/otherside-combat-v2/baralho-preview/foundry-preview'
filename = f'{preview_id}-{args.version}.zip'
asset = subprocess.check_output(['git', 'archive', args.commit, 'module.json', 'scripts', 'styles', 'fonts', 'README.md'])
args.output.mkdir(parents=True, exist_ok=True)
with tarfile.open(fileobj=io.BytesIO(asset)) as source:
    files = {m.name: source.extractfile(m).read() for m in source if m.isfile()}
manifest = json.loads(files['module.json'])
manifest.update({
    'id': preview_id,
    'title': 'OtherSide Combat V2 — Baralho de Papel (teste) (Fabula Ultima)',
    'description': 'Canal experimental separado. Use num mundo de teste e não ative junto com outras versões do OtherSide Combat.',
    'version': args.version,
    'manifest': f'{url}/module.json',
    'download': f'{url}/{filename}',
})
files['module.json'] = (json.dumps(manifest, ensure_ascii=False, indent=2) + '\n').encode()
old = b"export const MODULE_ID = 'otherside-combat-v2';"
assert files['scripts/util.mjs'].count(old) == 1
files['scripts/util.mjs'] = files['scripts/util.mjs'].replace(old, f"export const MODULE_ID = '{preview_id}';".encode())
files["scripts/settings.mjs"] = files["scripts/settings.mjs"].replace(b"String, \x27original\x27, {", b"String, \x27baralho\x27, {", 1)
(args.output / 'module.json').write_bytes(files['module.json'])
assert all(x in files for x in manifest['styles'] + manifest['esmodules'])
# Fixed member metadata keeps the ZIP reproducible.
with ZipFile(args.output / filename, 'w', compression=ZIP_DEFLATED, compresslevel=9) as z:
    for path, data in sorted(files.items()):
        from zipfile import ZipInfo
        entry = ZipInfo(path, date_time=(2026, 1, 1, 0, 0, 0))
        entry.external_attr = 0o100644 << 16
        z.writestr(entry, data, compress_type=ZIP_DEFLATED, compresslevel=9)
