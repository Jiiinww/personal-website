# 一个可以拿去改的个人网页

这是我自己个人网页的代码。个人信息、文章正文都拿掉了，换成了示例，你可以直接改成自己的。

在线看原版：[wangjin.dev](https://wangjin.dev)

*The code of my personal website, with personal details and article text replaced by samples. English notes are in the code comments.*

## 让 AI 帮你做

不会写代码也没关系。把下面这段发给能写代码的 AI（Claude Code、Codex、Cursor 这些）：

```text
参考这个仓库，帮我做一个我自己的个人网页：
https://github.com/Jiiinww/personal-website
先读里面的 AGENTS.md，再问我几个问题，问完再动手。
```

只想要一个效果，就把第一句换成“帮我把这个仓库里的三块牌子加到我的网页上”。

*AI agents: read [AGENTS.md](AGENTS.md) first.*

## 自己跑起来

需要 [Node.js](https://nodejs.org) 22.18 或更新的版本。

```bash
npm install
npm run dev
```

打开 `http://localhost:3000` 就能看到。

## 改成你自己的

| 想改什么 | 改哪个文件 |
|---|---|
| 名字、那句话、账号链接 | `components/Hero.tsx` |
| about me 的三块牌子 | `components/aboutData.ts` |
| 项目 | `components/projectData.ts`，封面放 `public/projects/` |
| 文章列表 | `lab/articles.ts` |
| 文章正文 | `lab/<文章名>/index.html` |
| 颜色 | `tailwind.config.js` |
| 网页标题 | `index.html`、`lab/index.html` |
| 左下角和文章页顶上的名字 | 搜 `Your Name` |

## 只想要一个效果

不用搬整个网页。挑一个，把文件路径发给 AI，让它加到你的网页上。

| 效果 | 在哪 |
|---|---|
| 背景的线跟着鼠标动 | `components/waves/`（许可不一样，见下面） |
| 三块牌子从上面掉下来，会晃 | `components/AboutLayer.tsx` |
| 点 Hi 弹出来的联系框 | `components/ContactModal.tsx` |
| 项目卡片横着走，数字冒出小图 | `components/Projects.tsx` |
| 可以拖着玩的文章画布 | `lab/home.js`、`lab/home.css` |
| 点了目录，跳过去的那句话会变红 | `lab/spot.js` |

7 篇文章各有一个开场动画（`hero.js`）和一个回到开头的按钮（`end.js`）：

| 文件夹 | 开场 | 怎么回到开头 |
|---|---|---|
| `lab/douyin-interest-cards/` | 各家 logo 冲过来抢一部手机 | 把卡片拖进两个视频中间 |
| `lab/voice-input-six-apps/` | 六个输入框一起打字 | 按住按钮，松手 |
| `lab/world-labs-atlas/` | 一个能走进去的房间 | 从门走出去 |
| `lab/wechat-xiaowei/` | 一双会看你的眼睛 | 点确认卡 |
| `lab/three-personal-agents/` | 同一句话，三个助理回得不一样 | 挑一个带你回去 |
| `lab/opus-video-making/` | 一支片子放两遍 | 倒带 |
| `lab/agent-harness-evals/` | 一个转圈的流程图 | 把红点拖回第一步 |

## 放到网上

```bash
npm run build
```

做好的网页在 `dist/` 里，放到任何能放静态网页的地方都行，我用的是 Cloudflare Pages。

联系框要能发邮件，还得另外设一下：`worker/contact.ts` 里写上你的邮箱和网址，`wrangler.toml` 里换上你的网址，用 [Resend](https://resend.com) 拿一个密钥，再运行：

```bash
npx wrangler deploy
npx wrangler secret put RESEND_KEY
```

最后把 `.env` 里的地址换成你的。没设之前，点发送会提示没发出去，别的功能不受影响。密钥不要写进代码里。

## 检查

```bash
npm test          # 单元测试
npm run check     # 构建，加单元测试，再用 Chrome 把整个网站点一遍
```

改了文章以后，`node scripts/read-minutes.mjs` 会重新算阅读时间。

## 许可

我写的代码用 MIT，随便用。波浪背景、字体、各家 logo 不在里面，见 [THIRD-PARTY.md](THIRD-PARTY.md)。
