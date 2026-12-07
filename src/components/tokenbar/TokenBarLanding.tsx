'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import s from './tokenbar.module.css';
import { tokenBarDownloadCopy } from '@/i18n/locales/tokenbar-download';
import { tokenBarPath, type TokenBarLanguage } from '@/lib/tokenbar-routes';

type Props = { language: TokenBarLanguage };

const downloadUrl = 'https://github.com/thelifeofgame/tokencostbar/actions/workflows/build.yml?query=branch%3Amain+is%3Asuccess';

const providers = [
  { name: 'Codex', amount: 32, en: ['5-hour window', 'Resets in 1 h 18 min'], zh: ['5 小时窗口', '1 小时 18 分后重置'] },
  { name: 'Copilot', amount: 68, en: ['Monthly quota', 'Resets next month'], zh: ['月度额度', '月初重置'] },
  { name: 'Antigravity', amount: 54, en: ['Model quota', 'Reset varies by model'], zh: ['模型额度', '重置时间依模型而定'] },
] as const;

export default function TokenBarLanding({ language }: Props) {
  const zh = language === 'zh-CN';
  const t = (en: string, cn: string) => zh ? cn : en;
  const download = tokenBarDownloadCopy[language];
  const home = tokenBarPath(language);
  const dashboard = home + 'dashboard/';
  const [active, setActive] = useState(0);
  const provider = providers[active];
  const otherLanguage = tokenBarPath(zh ? 'en' : 'zh-CN');
  useEffect(() => {
    // Preserve links from older site versions without auto-connecting the bridge.
    if (window.location.hash === '#tokenbar-dashboard') window.location.replace(dashboard);
  }, [dashboard]);

  return <div className={s.site} lang={language}>
    <header className={s.header}><div className={s.wrap}>
      <Link className={s.brand} href={home}><span aria-hidden="true">▥</span> TokenBar</Link>
      <nav aria-label={t('Product navigation', '产品导航')}>
        <a href="#features">{t('Features', '功能')}</a>
        <Link href={dashboard}>{t('Usage dashboard', '用量看板')}</Link>
        <Link href={otherLanguage} hrefLang={zh ? 'en' : 'zh-CN'}>{t('简体中文', 'English')}</Link>
      </nav>
    </div></header>
    <section className={s.hero}><div className={`${s.wrap} ${s.heroGrid}`}>
      <div>
        <p className={s.kicker}>{t('LOCAL-FIRST · BUILT FOR AI CODING', '面向 AI 编程工作流 · 本地优先')}</p>
        <h1>{t('AI limits.', 'AI 额度，')}<span>{t('At a glance.', '抬眼就知道。')}</span></h1>
        <p className={s.lead}>{t('See quota left, reset times, and local token usage in your menu bar. Spend less time checking dashboards and more time coding.', '把订阅余量、重置时间和本机 Token 用量放进菜单栏。少开几个网页，专心写代码。')}</p>
        <div className={s.actions}><a href={downloadUrl} className={s.primary}>{download.button}</a><Link className={s.secondary} href={dashboard}>{t('Open usage dashboard', '打开用量看板')}</Link></div>
        <p className={s.note}>{download.platforms} · <a href="#download" className="underline underline-offset-2">{download.packages}</a></p>
      </div>
      <figure className={s.figure}>
        <div className={s.desktop}>
          <div className={s.menubar}><span>TokenBar</span><span>{provider.name} {provider.amount}%　18:42</span></div>
          <div className={s.popover}>
            <div className={s.row}><strong>TokenBar</strong><span className={s.badge}>{t('Demo data', '模拟数据')}</span></div>
            <div className={s.segmented} aria-label={t('Demo provider', '演示服务商')}>
              {providers.map((p, i) => <button key={p.name} type="button" aria-pressed={active === i} onClick={() => setActive(i)}>{p.name}</button>)}
            </div>
            <div className={s.metric} aria-live="polite">
              <div className={s.row}><strong>{(zh ? provider.zh : provider.en)[0]}</strong><b>{provider.amount}%</b></div>
              <div className={s.meter} aria-hidden="true"><span style={{ width: provider.amount + '%' }} /></div>
              <p>{(zh ? provider.zh : provider.en)[1]}</p>
              {active === 0 && <><div className={s.row}><span>{t('Weekly quota', '周额度')}</span><strong>71%</strong></div><div className={s.meter} aria-hidden="true"><span style={{ width: '71%' }} /></div></>}
            </div>
            <div className={s.popoverFoot}>{t('Local usage today', '今日本机用量')} <strong>1.26M tokens</strong></div>
          </div>
        </div>
        <figcaption className={s.note}>{t('Interactive illustration with synthetic data. Not an app screenshot.', '交互示意，使用模拟数据，并非实机截图。')}</figcaption>
      </figure>
    </div></section>
    <section className={`${s.wrap} ${s.section}`} id="features">
      <p className={s.kicker}>{t('BUILT INTO THE DESKTOP APP', '桌面端能做什么')}</p>
      <h2>{t('Know what’s left. See where it went.', '从还能用多久，到都用在哪。')}</h2>
      <div className={s.featureGrid}>
        <article className={s.card}><h3>{t('See where your tokens go', '看懂用量的去向')}</h3><p>{t('Review local token usage by model, tool, project or session. Export CSV or JSON.', '按模型、工具、项目或会话查看用量；需要时可导出 CSV 或 JSON。')}</p>
          <div className={s.chartDemo} aria-hidden="true">{[24, 36, 53, 35, 62, 45, 75, 54, 44, 88, 59, 71, 41, 83].map((height, i) => <i key={i} style={{ height: height + '%' }} />)}</div>
          <span className={s.badge}>{t('Demo data', '模拟数据')}</span>
        </article>
        <div className={s.stack}>
          <article className={s.card}><h3>{t('Spot a limit before you hit it', '在断档前看到余量')}</h3><p>{t('See remaining quota and reset times for supported sources. With enough data, estimate when you’ll hit a limit.', '查看所支持来源的剩余额度与重置时间。有足够数据时，可按当前节奏估算何时用完。')}</p></article>
          <article className={s.card}><h3>{t('Keep your usage history local', '用量历史留在本机')}</h3><p>{t('The app stores usage history on your device. The website demo never reads your account or local files.', '桌面端把用量历史保存在本机。官网演示不读取你的账户或本地文件。')}</p></article>
        </div>
      </div>
    </section>
    <section className={s.band}><div className={`${s.wrap} ${s.bandGrid}`}>
      <div><p className={s.kicker}>{t('ALREADY USING TOKENBAR?', '已在使用 TokenBar？')}</p><h2>{t('See your actual usage.', '去看你的真实用量。')}</h2></div>
      <div><p>{t('Connect the app on this computer, or import a snapshot or local logs. Usage charts and API-equivalent estimates stay in the dashboard.', '在用量看板连接本机 App，或导入快照和本地日志。真实用量、额度和 API 等价预算都在看板里。')}</p><Link className={s.primary} href={dashboard}>{t('Open usage dashboard', '打开用量看板')}</Link></div>
    </div></section>
    <section id="download" className={`${s.wrap} ${s.section}`}>
      <h2>{download.title}</h2>
      <p>{download.instructions}</p>
      <div className={s.downloadGrid}>
        <article className={s.card}>
          <h3>macOS</h3>
          <dl className="space-y-2">
            <div><dt>{download.appleSilicon}</dt><dd><code className="break-all text-sm">TokenBar-macos-apple-silicon</code> (.dmg)</dd></div>
            <div><dt>{download.intel}</dt><dd><code className="break-all text-sm">TokenBar-macos-intel</code> (.dmg)</dd></div>
          </dl>
        </article>
        <article className={s.card}>
          <h3>Windows</h3>
          <dl><div><dt>{download.windows}</dt><dd><code className="break-all text-sm">TokenBar-windows-x64</code> (.exe)</dd></div></dl>
        </article>
      </div>
      <div className={s.actions}><a href={downloadUrl} className={s.primary}>{download.button}</a></div>
      <p className={s.note}>{download.buildNote}</p>
      <details className={s.faq}><summary>{t('Do I need the desktop app to view data?', '不安装桌面端也能看数据吗？')}</summary><p>{t('No. Import supported logs or a snapshot. Imported history is not a live quota connection.', '可以。看板支持导入本地日志或快照，导入历史不等于接入实时订阅额度。')}</p></details>
      <details className={s.faq}><summary>{t('Is the API-equivalent estimate my bill?', 'API 等价价值是我的实际账单吗？')}</summary><p>{t('No. It is an estimate based on model rates, not what you were charged or a guarantee of savings.', '不是。它按模型 API 费率估算，不代表实际扣费或保证能省的钱。')}</p></details>
    </section>
    <footer className={s.footer}><div className={s.wrap}>TokenBar · <Link href={zh ? '/zh-CN/' : '/'}>by TokenCosts AI</Link></div></footer>
  </div>;
}
