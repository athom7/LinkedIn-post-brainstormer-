# LinkedIn Post Angle Explorer

An intuitive web app that helps you explore different angles for your LinkedIn posts. Paste your raw idea and instantly see it rewritten from 5+ professional perspectives.

## What It Does

- **Paste** your raw post idea
- **Explore** 5 primary angles with 4 sub-angles each
- **See** your post rewritten instantly using Claude AI
- **Write all 5 angles at once** and read the drafts side by side
- **Compare** all versions in a mosaic gallery
- **Copy** your favorite version with one click

## Primary Angles

1. **The Stakeholder Journey** - How people moved from A to B, consensus moments
2. **Commercial Excellence** - Business impact, why it matters
3. **The Learning Moment** - What surprised you, what you learned
4. **Digital Transformation Lens** - IT, data, digital change
5. **Action & Intensity** - Juggling problems, coordination, energy

Each angle has 4 sub-angles for even more specific perspectives!

## Setup

### Prerequisites

- Node.js 18+ installed
- An Anthropic API key ([get one here](https://console.anthropic.com/))

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd LinkedIn-post-brainstormer-
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure your API key**
   ```bash
   cp .env.example .env
   ```

   Edit `.env` and add your Anthropic API key:
   ```
   ANTHROPIC_API_KEY=your_actual_api_key_here
   ```

   Optionally set `ANTHROPIC_MODEL` to choose the Claude model (default: `claude-opus-5-5`). When a model is retired, change it here; no code change needed.

4. **Run the development server**
   ```bash
   npm run dev
   ```

5. **Open your browser**
   Navigate to [http://localhost:3000](http://localhost:3000)

## How to Use

1. **Enter your idea** - Paste your raw post thought in the left textarea (max 3,000 characters)
2. **Pick a length** - Short (2-3 sentences), Medium (~100-170 words) or Long (~200-300 words)
   - *Optional:* open **Your Voice** and paste 1-3 of your own earlier posts. Rewrites then copy your style (not your content). Untick "Use my posts as style reference" to compare with and without.
3. **Choose an angle** - Click one of the 5 primary angles
4. **Explore sub-angles** - Click on sub-angles to try specific variations
5. **Review in gallery** - All versions appear in the mosaic below
6. **Copy your favorite** - Click "Copy" on any version

## Features

- **Fast rewrites** - No page refresh needed
- **Authentic tone** - Rewrites sound like you, not a robot
- **Your voice** - Add your own earlier posts and the rewrites follow your style
- **Your language** - Write your idea in Danish (or any language) and the post comes back in the same language
- **Choose the length** - From a short teaser to a full post
- **Mobile responsive** - Works great on any device
- **Compare versions** - See all angles side-by-side
- **One-click copy** - Easy to grab your favorite version

## Tech Stack

- **Next.js 15** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Claude API** - AI rewrites
- **Anthropic SDK** - API integration

## Project Structure

```
├── app/
│   ├── api/rewrite/     # API route for Claude rewrites
│   ├── page.tsx         # Main app page
│   ├── layout.tsx       # Root layout
│   └── globals.css      # Global styles
├── lib/
│   ├── angles.ts        # Angle definitions and data
│   └── postOptions.ts   # Post lengths and input limits
├── .env.example         # Environment variables template
└── package.json         # Dependencies
```

## Roadmap (Future Ideas)

- Save favorite versions
- Export to LinkedIn directly
- Custom angle creation
- Team collaboration
- Analytics on which angles work best

## License

MIT

---

Built with Claude Code