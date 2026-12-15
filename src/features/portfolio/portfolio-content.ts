export type PortfolioMemory = {
  imagePosition: string;
  moment: string;
  title: string;
  description: string;
};

export type PortfolioJourney = {
  period: string;
  title: string;
  description: string;
};

export type PortfolioWork = {
  index: string;
  category: string;
  title: string;
  description: string;
  note: string;
};

// Replace these entries with Zhang Jingshun's real photos and stories.
// The visual component reads this single collection and contains no content logic.
export const portfolioMemories: readonly PortfolioMemory[] = [
  {
    imagePosition: "0% center",
    moment: "从一页空白开始",
    title: "把想法留在纸上",
    description:
      "有些事情并不从答案开始，而是从一个值得继续追问的问题开始。这里将替换为你自己的照片与事件描述。",
  },
  {
    imagePosition: "20% center",
    moment: "学习与成长",
    title: "在知识之间建立联系",
    description:
      "阅读、观察和反复实践，让零散的信息慢慢形成自己的判断。这里将替换为你自己的学习经历。",
  },
  {
    imagePosition: "40% center",
    moment: "创造的夜晚",
    title: "让构想变成可以使用的作品",
    description:
      "从第一条线、第一段代码到能够被真实使用的体验，过程本身就是作品的一部分。",
  },
  {
    imagePosition: "60% center",
    moment: "看见不同",
    title: "从空间、材料与光线中寻找灵感",
    description:
      "灵感不只来自屏幕，也来自城市、展览、建筑和那些不经意被注意到的细节。",
  },
  {
    imagePosition: "80% center",
    moment: "走向更远的地方",
    title: "用新的环境重新理解自己",
    description:
      "每一次离开熟悉的坐标，都会带回一种新的观看方式。这段文字可替换为你的旅行或重要节点。",
  },
  {
    imagePosition: "100% center",
    moment: "仍在继续",
    title: "下一段经历还没有被写下",
    description:
      "这不是一份完成的履历，而是一条仍然向前延伸的轨迹。新的照片和故事会继续加入这里。",
  },
];

// These sections are intentionally content-only. Replace the copy here without
// touching the animation or layout components.
export const portfolioProfile = {
  eyebrow: "ABOUT / 个人简介",
  statement: "我关注技术、叙事与真实体验之间的关系。",
  description:
    "这里不是一份静止的简历，而是我正在建立的个人档案。它记录我学习过什么、做成过什么，也保留那些仍在形成中的想法。",
  facts: ["学习与创造", "产品与技术", "持续更新中"],
} as const;

export const portfolioJourney: readonly PortfolioJourney[] = [
  {
    period: "NOW",
    title: "建立自己的数字系统",
    description: "持续迭代 Samsara，把学习、记录、作品和个人表达放进同一个长期系统。",
  },
  {
    period: "2026",
    title: "从想法走向完整产品",
    description: "开始系统地实践产品设计、前端工程与 AI 工具，让构想成为真正能够使用的体验。",
  },
  {
    period: "NEXT",
    title: "下一段经历由我继续书写",
    description: "这里可以替换为你的教育经历、项目节点、获奖经历或任何重要的人生阶段。",
  },
] as const;

export const portfolioWorks: readonly PortfolioWork[] = [
  {
    index: "01",
    category: "PERSONAL OS",
    title: "Samsara",
    description: "一个围绕记忆、行动与知识构建的个人数字系统。",
    note: "产品设计 / 全栈开发",
  },
  {
    index: "02",
    category: "SELECTED PROJECT",
    title: "把你的作品放在这里",
    description: "展示项目背景、你解决的问题，以及最终形成的成果。",
    note: "替换为真实作品",
  },
  {
    index: "03",
    category: "EXPERIMENT",
    title: "仍在发生的实验",
    description: "保留一个位置给正在探索、还没有被定义的想法。",
    note: "持续更新",
  },
] as const;
