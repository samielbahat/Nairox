"""Build the x64 installer and portable ZIP on Linux with Zig and NSIS."""
from pathlib import Path
from subprocess import run
import hashlib, os, re, shutil, sys, tempfile, urllib.request, zipfile

ROOT = Path(__file__).resolve().parents[1]
os.chdir(ROOT)
VERSION = Path('VERSION').read_text().strip()
if not re.fullmatch(r'\d+\.\d+\.\d+', VERSION):
    raise SystemExit('Invalid VERSION')
PY_URL = 'https://www.python.org/ftp/python/3.14.11/python-3.14.11-embed-amd64.zip'
PY_HASH = '52b9775fe08eb7344068fb2ea161482cd78fdccbbe921603271cd60aaaec5964'
OUT = Path('out')
DIST = Path('dist')
APP = OUT/'Nairox'
SETUP = DIST/'Nairox-Setup-x64.exe'
PORTABLE = DIST/'Nairox-Portable-x64.zip'

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def command(*args):
    run(args,check=True)

def runtime():
    with tempfile.TemporaryDirectory() as work:
        archive = Path(os.getenv('NAIROX_PYTHON_ZIP', str(Path(work)/'embed.zip')))
        if not archive.exists():
            urllib.request.urlretrieve(PY_URL,archive)
        if digest(archive)!=PY_HASH:
            raise SystemExit('Unexpected Python archive hash')
        with zipfile.ZipFile(archive) as z:
            z.extractall(APP/'runtime')
        with (APP/'runtime/python314._pth').open('ab') as f:
            f.write(b'\r\n..\r\n')

def package():
    command(sys.executable,'build.py')
    command(sys.executable,'-m','unittest','-q')
    command(sys.executable,'build_icon.py')
    DIST.mkdir(exist_ok=True)
    if APP.exists():
        shutil.rmtree(APP)
    APP.mkdir(parents=True)
    runtime()
    # Explicit allowlist keeps user settings and generated files out of both archives.
    files = '''LICENSE GEO-LICENSE NOTICE README.md VERSION Start.cmd launcher.c icon.ico
        build.py build_icon.py run.py collector.py channels.py translation.py
        geo-entry.js test_reader.py test_translation.py test_release.py
        packaging/setup.nsi packaging/build_release.py
        web/theme.css web/style.css web/v2.css web/translation.css web/geo-lib.js
        web/shell.html web/index.html web/map.js web/reader.js web/extras.js web/translation.js
        web/bilingual.json web/geo.json web/logos.json web/snapshot.json docs/dashboard.png'''.split()
    for name in files:
        target=APP/name
        target.parent.mkdir(parents=True,exist_ok=True)
        shutil.copy2(name,target)
    command(os.getenv('ZIG','zig'),'cc','launcher.c','brand.res','-target','x86_64-windows-gnu',
            '-O2','-s','-Wl,--subsystem,windows','-o',str(APP/'Nairox.exe'))
    lines=[]
    with zipfile.ZipFile(PORTABLE,'w',compression=zipfile.ZIP_DEFLATED) as z:
        for f in sorted(APP.rglob('*'),reverse=True):
            name=str(f.relative_to(APP)).replace('/','\\')
            if f.is_dir():
                lines.append(f'RMDir "$INSTDIR\\{name}"')
            else:
                lines.append(f'Delete "$INSTDIR\\{name}"')
                z.write(f,f.relative_to(OUT))
    (OUT/'uninstall.nsh').write_text('\n'.join(lines)+'\n',encoding='utf8')
    command(os.getenv('MAKENSIS','makensis'),'-V2','-DVERSION='+VERSION,'packaging/setup.nsi')
    with zipfile.ZipFile(PORTABLE) as z:
        if z.testzip() or z.read('Nairox/web/index.html')!=Path('web/index.html').read_bytes():
            raise SystemExit('Portable archive check failed')
    if not SETUP.read_bytes().startswith(b'MZ'):
        raise SystemExit('Invalid installer')
    hashes=''.join(f'{digest(f)}  {f.name}\n' for f in (SETUP,PORTABLE))
    (DIST/'SHA256SUMS.txt').write_text(hashes,encoding='ascii')
    print(hashes)

if __name__=='__main__':
    package()
