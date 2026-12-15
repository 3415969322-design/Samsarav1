"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowLeft, ArrowUpRight, CornerDownRight } from "lucide-react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  portfolioJourney,
  portfolioMemories,
  portfolioProfile,
  portfolioWorks,
} from "@/features/portfolio/portfolio-content";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export function PortfolioExperience() {
  const rootRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const trackTweenRef = useRef<gsap.core.Tween | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeMemory = portfolioMemories[activeIndex];
  const reel = [...portfolioMemories, ...portfolioMemories];

  useGSAP(
    () => {
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      if (reduceMotion) {
        gsap.set(".portfolio-greeting-clip", { attr: { width: 1100 } });
        return;
      }

      const entrance = gsap.timeline({ defaults: { ease: "power3.out" } });

      entrance
        .fromTo(
          ".portfolio-greeting-clip",
          { attr: { width: 0 } },
          { attr: { width: 1100 }, duration: 1.2, ease: "power2.inOut" },
        )
        .from(
          ".portfolio-greeting-fill",
          { filter: "blur(12px)", opacity: 0, duration: 0.55 },
          0.72,
        )
        .from(
          ".portfolio-hero-meta > *",
          { opacity: 0, y: 14, duration: 0.5, stagger: 0.08 },
          0.78,
        )
        .from(
          ".portfolio-memory-stage",
          { opacity: 0, y: 34, duration: 0.72 },
          0.92,
        );

      if (trackRef.current) {
        trackTweenRef.current = gsap.to(trackRef.current, {
          duration: 44,
          ease: "none",
          repeat: -1,
          xPercent: -50,
        });
      }

      gsap.to(".portfolio-orbit", {
        duration: 36,
        ease: "none",
        repeat: -1,
        rotate: 360,
      });

      gsap.utils.toArray<HTMLElement>("[data-portfolio-reveal]").forEach((element) => {
        gsap.fromTo(
          element,
          { opacity: 0, y: 42 },
          {
            opacity: 1,
            y: 0,
            duration: 0.85,
            ease: "power3.out",
            scrollTrigger: {
              trigger: element,
              start: "top 84%",
              once: true,
            },
          },
        );
      });

      gsap.utils.toArray<HTMLElement>(".portfolio-work-row").forEach((row, index) => {
        gsap.fromTo(
          row,
          { opacity: 0, x: index % 2 === 0 ? -28 : 28 },
          {
            opacity: 1,
            x: 0,
            duration: 0.72,
            ease: "power2.out",
            scrollTrigger: {
              trigger: row,
              start: "top 88%",
              once: true,
            },
          },
        );
      });

      return () => {
        trackTweenRef.current = null;
      };
    },
    { scope: rootRef },
  );

  return (
    <main className="portfolio-page" ref={rootRef}>
      <div aria-hidden="true" className="portfolio-atmosphere" />
      <div aria-hidden="true" className="portfolio-orbit">
        <span />
        <i />
      </div>

      <nav aria-label="个人主页导航" className="portfolio-nav">
        <Link className="portfolio-back-link" href="/dashboard">
          <ArrowLeft aria-hidden="true" />
          <span>返回工作台</span>
        </Link>
        <div className="portfolio-nav-name">
          <span>ZHANG JINGSHUN</span>
          <small>PERSONAL ARCHIVE</small>
        </div>
        <a className="portfolio-contact-link" href="#memories">
          <span>浏览片段</span>
          <ArrowDown aria-hidden="true" />
        </a>
      </nav>

      <section className="portfolio-hero" aria-labelledby="portfolio-greeting-title">
        <div className="portfolio-greeting-shell">
          <h1 className="sr-only" id="portfolio-greeting-title">
            Hello，张景舜
          </h1>
          <svg
            aria-hidden="true"
            className="portfolio-greeting"
            preserveAspectRatio="xMidYMid meet"
            viewBox="0 0 1100 220"
          >
            <defs>
              <clipPath id="portfolio-greeting-reveal">
                <rect className="portfolio-greeting-clip" height="220" width="0" x="0" y="0" />
              </clipPath>
            </defs>
            <g clipPath="url(#portfolio-greeting-reveal)">
              <text
                className="portfolio-greeting-stroke"
                dominantBaseline="middle"
                textAnchor="middle"
                x="550"
                y="112"
              >
                Hello，张景舜
              </text>
              <text
                className="portfolio-greeting-fill"
                dominantBaseline="middle"
                textAnchor="middle"
                x="550"
                y="112"
              >
                Hello，张景舜
              </text>
            </g>
          </svg>
        </div>

        <div className="portfolio-hero-meta">
          <p>你好，这里是我的个人空间。</p>
          <span>经历、作品与仍在发生的故事</span>
        </div>

        <div className="portfolio-memory-stage" id="memories">
          <div className="portfolio-memory-reel-wrap">
            <div className="portfolio-memory-heading">
              <span>将鼠标移到照片上</span>
              <i />
              <span>查看它所连接的故事</span>
            </div>
            <div
              className="portfolio-memory-viewport"
              onMouseEnter={() => trackTweenRef.current?.pause()}
              onMouseLeave={() => trackTweenRef.current?.resume()}
            >
              <div className="portfolio-memory-track" ref={trackRef}>
                {reel.map((memory, index) => {
                  const memoryIndex = index % portfolioMemories.length;

                  return (
                    <button
                      aria-label={`查看事件：${memory.title}`}
                      className={
                        memoryIndex === activeIndex
                          ? "portfolio-memory-photo is-active"
                          : "portfolio-memory-photo"
                      }
                      key={`${memory.title}-${index}`}
                      onClick={() => setActiveIndex(memoryIndex)}
                      onFocus={() => setActiveIndex(memoryIndex)}
                      onMouseEnter={() => setActiveIndex(memoryIndex)}
                      style={{ backgroundPosition: memory.imagePosition }}
                      type="button"
                    >
                      <span>{String(memoryIndex + 1).padStart(2, "0")}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <article aria-live="polite" className="portfolio-memory-detail">
            <span className="portfolio-memory-connector" />
            <p>{activeMemory.moment}</p>
            <h2>{activeMemory.title}</h2>
            <div className="portfolio-memory-rule" />
            <p>{activeMemory.description}</p>
            <span className="portfolio-memory-index">
              {String(activeIndex + 1).padStart(2, "0")} / {String(portfolioMemories.length).padStart(2, "0")}
            </span>
          </article>
        </div>

        <a className="portfolio-next-chapter" href="#memories">
          <span>向下继续</span>
          <ArrowUpRight aria-hidden="true" />
        </a>
      </section>

      <section className="portfolio-profile" id="about" aria-labelledby="portfolio-about-title">
        <div className="portfolio-section-index" aria-hidden="true">
          01
        </div>
        <div className="portfolio-profile-copy" data-portfolio-reveal>
          <p className="portfolio-section-eyebrow">{portfolioProfile.eyebrow}</p>
          <h2 id="portfolio-about-title">{portfolioProfile.statement}</h2>
          <p>{portfolioProfile.description}</p>
        </div>
        <div className="portfolio-profile-facts" data-portfolio-reveal>
          {portfolioProfile.facts.map((fact, index) => (
            <span key={fact}>
              <small>{String(index + 1).padStart(2, "0")}</small>
              {fact}
            </span>
          ))}
        </div>
      </section>

      <section className="portfolio-journey" id="journey" aria-labelledby="portfolio-journey-title">
        <header className="portfolio-section-heading" data-portfolio-reveal>
          <div>
            <p className="portfolio-section-eyebrow">JOURNEY / 经历</p>
            <h2 id="portfolio-journey-title">时间不是列表，<br />而是一条仍在延伸的轨迹。</h2>
          </div>
          <span>02</span>
        </header>
        <div className="portfolio-journey-list">
          {portfolioJourney.map((item) => (
            <article className="portfolio-journey-row" data-portfolio-reveal key={item.period}>
              <span>{item.period}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <CornerDownRight aria-hidden="true" />
            </article>
          ))}
        </div>
      </section>

      <section className="portfolio-works" id="works" aria-labelledby="portfolio-works-title">
        <header className="portfolio-section-heading" data-portfolio-reveal>
          <div>
            <p className="portfolio-section-eyebrow">SELECTED WORK / 作品</p>
            <h2 id="portfolio-works-title">我做过的，<br />以及正在做的。</h2>
          </div>
          <span>03</span>
        </header>
        <div className="portfolio-work-list">
          {portfolioWorks.map((work) => (
            <article className="portfolio-work-row" key={work.index} tabIndex={0}>
              <span className="portfolio-work-index">{work.index}</span>
              <div className="portfolio-work-main">
                <p>{work.category}</p>
                <h3>{work.title}</h3>
              </div>
              <p className="portfolio-work-description">{work.description}</p>
              <span className="portfolio-work-note">{work.note}</span>
              <ArrowUpRight aria-hidden="true" />
            </article>
          ))}
        </div>
      </section>

      <section className="portfolio-contact" id="contact" aria-labelledby="portfolio-contact-title">
        <div className="portfolio-contact-orbit" aria-hidden="true">
          <span>ZHANG JINGSHUN · PERSONAL ARCHIVE · </span>
        </div>
        <div className="portfolio-contact-copy" data-portfolio-reveal>
          <p className="portfolio-section-eyebrow">CONTACT / 联系</p>
          <h2 id="portfolio-contact-title">下一段故事，<br />可以从一次交流开始。</h2>
          <p>联系方式将在这里由你自行补充。页面结构已经准备好，不需要修改动画逻辑。</p>
          <a href="#about">
            <span>回到开头</span>
            <ArrowUpRight aria-hidden="true" />
          </a>
        </div>
        <footer>
          <span>© 2026 ZHANG JINGSHUN</span>
          <span>DESIGNED WITH SAMSARA</span>
        </footer>
      </section>
    </main>
  );
}
