export const repo = 'https://github.com/dinesh-2047/Siya-ForFiles'
export const version = 'v0.2.0'
export const release = repo + '/releases/tag/' + version
export const binaries = repo + '/releases/download/' + version + '/'
export const platforms = [
  {
    id: 'windows',
    label: 'Windows',
    requires: 'Windows 10 or 11 · x64',
    packages: [['Setup.exe', 'Siya-Windows-x64-Setup.exe']],
  },
  {
    id: 'apple',
    label: 'macOS',
    requires: 'macOS 13 or later',
    packages: [
      ['Apple silicon', 'Siya-Mac-arm64.zip'],
      ['Intel', 'Siya-Mac-x64.zip'],
    ],
  },
  {
    id: 'linux',
    label: 'Linux',
    requires: 'Ubuntu or Debian · amd64',
    packages: [['.deb', 'Siya-Linux-amd64.deb']],
  },
  {
    id: 'android',
    label: 'Android',
    requires: 'Android 8.0 or later',
    packages: [['.apk', 'Siya-Android.apk']],
  },
]

export const iosFiles = repo + '/releases/download/v0.2.1-ios-preview/'
export const iosProject = iosFiles + 'Siya-iOS-Xcode.zip'
