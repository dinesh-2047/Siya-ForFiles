"""Packaging smoke checks. Run against local outputs on Linux with Python 3."""
from pathlib import Path
import zipfile,plistlib,stat,subprocess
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
seven_zip=Path('node_modules/7zip-bin/linux/x64/7za')
exe=release/'Siya-Windows-x64-Setup.exe'
contents=subprocess.check_output([str(seven_zip),'l',str(exe)],text=True)
for name in ['Siya.exe','resources/app.asar','resources/siya-gesture.exe','Uninstall.exe']:
    assert name in contents.replace('\\','/'),name
subprocess.run([str(seven_zip),'t',str(exe)],check=True,stdout=subprocess.DEVNULL)
print('Validated Windows NSIS archive and helper')
