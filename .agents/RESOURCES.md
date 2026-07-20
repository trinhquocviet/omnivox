# RESOURCES.md - Important Link Repository

## 📦 Related Repositories
List of source repositories for easy system updates.

### Core System
- **Google Multi-Agent Lab**: `https://github.com/Dokhacgiakhoa/antigravity-lab` (Current Repo)
- **Google Multi-Agent Core**: `https://github.com/Dokhacgiakhoa/antigravity-ide` (Core CLI & Skills)

### 🚀 Agent Skills Standard (The Protocol)
- **Repository**: [HoangNguyen0403/agent-skills-standard](https://github.com/HoangNguyen0403/agent-skills-standard)
- **Role**: Foundation / Specification
- **Description**: Defines the folder structure (`SKILL.md`), Token Economy, and metadata format used by this IDE.

### 🧠 Anthropics Skills (The Intelligence)
- **Repository**: [anthropics/skills](https://github.com/anthropics/skills)
- **Role**: Skill Implementation / Upstream Source
- **Description**: Official repository from Anthropic containing production-ready skills for Claude.
    - **Key Document Skills**: PDF, DOCX, XLSX parsing.
    - **Creative Skills**: Art, Music, Design workflows.

### Official Documentation (The Source of Truth)
- **Multi-Agent Docs**: `https://antigravity.google/docs`
- **Agent Configuration**: `https://developers.google.com/antigravity/agent-configuration`
- **Model Context Protocol (MCP)**: `https://modelcontextprotocol.io/`
- **Gemini MCP Server**: `https://github.com/google-gemini/mcp-server`

### Multi-Agent Skills Ecosystem
- **Official MCP Servers**: `https://github.com/modelcontextprotocol/servers` (Testing, Search, Finance, Standard Blueprints)
  - *🚀 Latest reviews from upstream integrations:*
  - `AgentOps MCP`: `https://github.com/AgentOps-AI/agentops-mcp` (AI agent tracing and debugging)
  - `AgentQL MCP`: `https://github.com/tinyfish-io/agentql-mcp` (Structured data extraction from web)
  - `Apify MCP`: `https://github.com/apify/apify-mcp-server` (Thousands of APIs for Web Scraping)
  - `Algolia MCP`: `https://github.com/algolia/mcp` (Search Indices management)
  - `Cloud Providers`: `Alibaba Cloud`, `AWS`, `Aiven` (Native cloud resource management)
- **Multi-Agent Skills Tutorial**: `https://github.com/rominirani/antigravity-skills` (Levels 1-5)
- **Agentic Kit (VUDOVN)**: `https://github.com/vudovn/antigravity-kit`
- **Awesome Skills (Sickn33)**: `https://github.com/sickn33/antigravity-awesome-skills`
- **UI/UX Pro Max (NextLevelBuilder)**: `https://github.com/nextlevelbuilder/ui-ux-pro-max-skill`

### Community Skills Collections
- **MCP Server Registry (Glama)**: `https://glama.ai/mcp/servers`
- **Cursor Directory (Rules)**: `https://cursor.directory/`
- **System Prompts**: `https://github.com/mustvlad/ChatGPT-System-Prompts`
- **Vercel Agent Skills**: `https://github.com/vercel-labs/agent-skills/tree/main/skills`
- **Anthony Fu Skills**: `https://github.com/antfu/skills`
- **Search & Testing MCP**: `https://github.com/modelcontextprotocol/servers/tree/main/src/testing` (Playwright/Selenium)

### Advanced AI Frameworks & Agents
- **Microsoft AutoGen**: `https://github.com/microsoft/autogen` (v0.4+ Async/Event-driven Architecture)
- **LangGraph**: `https://github.com/langchain-ai/langgraph` (Distributed Execution & Subgraphs)
- **Microsoft Semantic Kernel**: `https://github.com/microsoft/semantic-kernel`
- **SuperAGI**: `https://github.com/TransformerOptimus/SuperAGI`

### Automation & Workflows
- **n8n**: `https://github.com/n8n-io/n8n`

### Prompts & Productivity Tools
- **Fabric (Daniel Miessler)**: `https://github.com/danielmiessler/fabric` (New: AI Safety Patterns)
- **Awesome ChatGPT Prompts**: `https://github.com/f/prompts.chat`

---

## 🔄 Manual Update Guide
When updates are needed from the sources above, use:
1. `git pull <repo_url>`
2. Or use CLI: `npx antigravity-ide update`
