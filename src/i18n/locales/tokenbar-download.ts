export const tokenBarDownloadCopy = {
  en: {
    title: 'Download TokenBar',
    button: 'Download from GitHub',
    packages: 'Find the right installer',
    platforms: 'macOS (Apple Silicon and Intel) · Windows x64',
    instructions: 'Open the latest successful build on GitHub. Under Artifacts, download the ZIP for your device and extract the installer.',
    appleSilicon: 'Apple Silicon (M-series)',
    intel: 'Intel Mac',
    windows: '64-bit Windows',
    buildNote: 'GitHub may require you to sign in. The macOS builds are not notarized and the Windows installer is unsigned, so your system may show a security prompt.',
  },
  'zh-CN': {
    title: '下载 TokenBar',
    button: '前往 GitHub 下载',
    packages: '查看各平台安装包',
    platforms: 'macOS（Apple Silicon 和 Intel）· Windows x64',
    instructions: '打开 GitHub 上最近一次成功构建，在页面底部的 Artifacts 中下载适合设备的 ZIP，再解压安装包。',
    appleSilicon: 'Apple Silicon（M 系列芯片）',
    intel: 'Intel 芯片 Mac',
    windows: '64 位 Windows',
    buildNote: '下载可能需要登录 GitHub。macOS 构建包未经 Apple 公证，Windows 安装程序未签名，系统可能显示安全提示。',
  },
} as const;
