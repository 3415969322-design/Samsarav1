import Image from "next/image";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { SamsaraCircle } from "@/components/ui/samsara-circle";
import { PortfolioName } from "@/features/portfolio/portfolio-name";
import styles from "./resume-home.module.css";

const github = "https://github.com/3415969322-design";
const project = github + "/Samsarav1";

export function ResumeHome() {
  return (
    <main className={styles.page} lang="zh-CN" id="top">
      <header className={styles.header}>
        <a className={styles.wordmark} href="#top">张景舜</a>
        <nav aria-label="个人主页">
          <a href="#work">项目</a>
          <a href="#experience">校园经历</a>
          <a href="#skills">技能</a>
        </nav>
      </header>

      <section className={`samsara-public-hero ${styles.hero}`} aria-labelledby="resume-title">
        <div aria-hidden="true" className="samsara-public-hero-grain" />
        <div aria-hidden="true" className="samsara-public-hero-particles" />
        <div className={styles.circle}><SamsaraCircle /></div>
        <div className={styles.heroInner}>
          <div className={styles.introduction}>
            <h1 id="resume-title" aria-label="Hello，张景舜">
              <span aria-hidden="true" className={styles.hello}>Hello,</span>
              <PortfolioName />
            </h1>
            <p>我做过 Web 项目的需求梳理和迭代，也参与过校园活动的筹备与现场协调。</p>
            <a className={styles.textLink} href="#work">浏览项目经历 <ArrowDown aria-hidden="true" /></a>
          </div>
          <dl className={styles.overview}>
            <div><dt>个人项目</dt><dd><a href="#work">Samsara 个人 Web 项目</a></dd></div>
            <div><dt>校园经历</dt><dd><a href="#experience">青年志愿者协会 · 干事</a></dd></div>
            <div><dt>英语能力</dt><dd><a href="#skills">CET-4 · 515 分</a></dd></div>
          </dl>
        </div>
      </section>

      <section className={styles.band} id="work" aria-labelledby="work-title">
        <h2 id="work-title">项目经历</h2>
        <article className={styles.project}>
          <div className={styles.projectCopy}>
            <h3>Samsara 个人 Web 项目</h3>
            <p className={styles.stack}>个人项目 · AI 辅助开发</p>
            <ul className={styles.points}>
              <li>梳理网站需求与功能方向，将构想拆成可执行的开发任务。</li>
              <li>使用 Codex 辅助开发与页面调整，按实际效果反馈、修订任务并迭代功能。</li>
            </ul>
            <a className={styles.textLink} href={project}>查看项目代码 <ArrowUpRight aria-hidden="true" /></a>
          </div>
          <figure className={styles.projectMedia}>
            <Image
              alt="Samsara 公开首页"
              className={styles.projectImage}
              height={800}
              sizes="(max-width: 720px) 100vw, 45vw"
              src="/portfolio/samsara-project-preview.jpg"
              width={1280}
            />
          </figure>
        </article>
        <article className={styles.entry}>
          <div><h3>AI 个人助理需求探索</h3><p className={styles.stack}>个人探索</p></div>
          <ul className={styles.points}>
            <li>围绕信息记录、任务管理和日程提醒，探索 AI Agent 在个人事务与跨应用协作中的应用。</li>
            <li>关注 AI 软件与移动端、智能硬件的协同，学习用 AI 编程工具搭建原型和验证想法的方法。</li>
          </ul>
        </article>
      </section>

      <section className={styles.band} id="experience" aria-labelledby="experience-title">
        <h2 id="experience-title">校园经历</h2>
        <article className={styles.entry}>
          <div>
            <h3>青年志愿者协会 · 干事</h3>
            <p className={styles.stack}><time dateTime="2025-10">2025.10</time> 至 <time dateTime="2026-09">2026.09</time></p>
          </div>
          <ul className={styles.points}>
            <li>参与活动筹备，负责现场布置、场景搭建和相关准备。</li>
            <li>与工作人员协作完成现场协调、流程执行和秩序维护。</li>
            <li>参加社区志愿活动，为老年人提供陪伴，为学生和儿童提供学习辅导。</li>
          </ul>
        </article>
      </section>

      <section className={styles.band} id="skills" aria-labelledby="skills-title">
        <h2 id="skills-title">技能与语言</h2>
        <dl className={styles.timeline}>
          <div><dt>英语</dt><dd>大学英语四级（CET-4），515 分</dd></div>
          <div><dt>AI 工具</dt><dd>ChatGPT、Codex，用于需求拆解、辅助开发和项目迭代</dd></div>
          <div><dt>办公工具</dt><dd>Word、PowerPoint</dd></div>
        </dl>
      </section>

      <footer className={styles.band}>
        <a className={styles.textLink} href={github}>GitHub <ArrowUpRight aria-hidden="true" /></a>
      </footer>
    </main>
  );
}
