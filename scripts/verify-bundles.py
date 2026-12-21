"""Packaging smoke checks. Run against local outputs on Linux with Python 3."""
from pathlib import Path
import zipfile, plistlib, stat, subprocess, lzma, struct, zlib, hashlib
release=Path('release')
with zipfile.ZipFile(release / 'Siya-Android.apk') as apk:
    assert apk.testzip() is None
    assert apk.read('classes.dex').startswith(b'dex')
    for asset in Path('apps/web/out').rglob('*'):
        if asset.is_file():
            assert apk.read('assets/web/'+str(asset.relative_to('apps/web/out')))==asset.read_bytes(),asset
    print('Android APK contents match static app')
for arch in ('arm64','x64'):
    with zipfile.ZipFile(release / ('Siya-Mac-'+arch+'.zip')) as z:
        assert z.testzip() is None
        prefix='Siya.app/Contents/'
        info=plistlib.loads(z.read(prefix+'Info.plist'))
        assert info['CFBundleIdentifier']=='app.siya.forfiles'
        assert info['CFBundleExecutable']=='Siya'
        assert z.getinfo(prefix+'MacOS/Siya').external_attr>>16&0o111
        assert stat.S_ISLNK(z.getinfo(prefix+'Frameworks/Electron Framework.framework/Versions/Current').external_attr>>16)
        a=z.read(prefix+'Resources/app.asar')
        assert b'english.tar.gz' in a and b'vosk.worker.js' in a
        assert len(z.read(prefix+'_CodeSignature/CodeResources'))>100
        print('Validated Mac ZIP, permissions and bundle metadata',arch,info.get('LSMinimumSystemVersion'))
files=subprocess.check_output(['dpkg-deb','--contents',str(release/'Siya-Linux-amd64.deb')],text=True)
assert 'opt/siya/siya' in files and 'resources/app.asar' in files
print('Validated Linux package contents')

# NSIS emits a solid LZMA stream. Verify the installer CRC and compare the
# embedded binaries to the staged originals without writing extracted files.
exe = release / 'Siya-Windows-x64-Setup.exe'
staged = release / 'Siya-win32-x64'
with exe.open('rb') as stream:
    stream.seek(512)
    remaining = exe.stat().st_size - 516
    crc = 0
    while remaining:
        block = stream.read(min(remaining, 1048576))
        assert block
        crc = zlib.crc32(block, crc)
        remaining -= len(block)
    assert stream.read(4) == struct.pack('<I', crc)
    stream.seek(0)
    start = stream.read(1048576).index(b'NullsoftInst') + 20
    stream.seek(start)
    prop, dictionary = struct.unpack('<BI', stream.read(5))
    filters = [dict(id=lzma.FILTER_LZMA1, dict_size=dictionary,
                    lc=prop % 9, lp=prop // 9 % 5, pb=prop // 45)]
    with lzma.LZMAFile(stream, format=lzma.FORMAT_RAW, filters=filters) as archive:
        def length():
            return struct.unpack('<I', archive.read(4))[0]

        header = archive.read(length())
        expected = {}
        for name in ['Siya.exe', 'resources/app.asar', 'resources/siya-gesture.exe']:
            path = staged / name
            assert path.name.encode('utf-16le') in header
            with path.open('rb') as f:
                expected[hashlib.file_digest(f, 'sha256').digest()] = name
        # NSIS generates the uninstaller during installation.
        assert 'Uninstall.exe'.encode('utf-16le') in header
        while expected:
            size = length()
            h = hashlib.sha256()
            while size:
                block = archive.read(min(size, 1048576))
                assert block
                h.update(block)
                size -= len(block)
            expected.pop(h.digest(), None)
print('Windows installer CRC, uninstaller reference, app and gesture helper verified')
