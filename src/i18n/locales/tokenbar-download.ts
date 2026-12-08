export const tokenBarDownloadCopy = {
  en: {
    title: 'Download TokenBar',
    button: 'Download from GitHub',
    packages: 'Find the right installer',
    platforms: 'macOS (Apple Silicon and Intel) · Windows x64',
    instructions: 'Open the latest GitHub Release. Under Assets, download the installer with the filename ending shown for your device.',
    appleSilicon: 'Apple Silicon (M-series)',
    intel: 'Intel Mac',
    windows: '64-bit Windows',
    buildNote: 'The macOS packages lack Apple notarization and the Windows installer is unsigned. Your system may show a security prompt.',
  },
  'zh-CN': {
    title: '下载 TokenBar',
    button: '前往 GitHub 下载',
    packages: '查看各平台安装包',
    platforms: 'macOS（Apple Silicon 和 Intel）· Windows x64',
    instructions: '打开 GitHub 最新 Release，在页面底部的 Assets 中按下方的文件名后缀选择适合设备的安装包。',
    appleSilicon: 'Apple Silicon（M 系列芯片）',
    intel: 'Intel 芯片 Mac',
    windows: '64 位 Windows',
    buildNote: 'macOS 安装包未经 Apple 公证，Windows 安装程序未签名，系统可能显示安全提示。',
  },
} as const;
