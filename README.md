# OpenApp coder

OpenApp coder is a powerful, AI-driven web application builder designed to transform natural language prompts into fully functional, hosted web applications. Powered by the **Gemma 3** model (via Ollama) and **Docker**, it provides a seamless "Prompt-to-App" experience with multi-file support and iterative editing.

## Features

- **🚀 Instant Generation**: Turn simple ideas into live web apps in seconds.
- **📁 Multi-File Projects**: Automatically organizes code into separate `index.html`, `style.css`, and `script.js` files.
- **🔄 Iterative Editing**: Refine your apps by providing follow-up prompts (e.g., "Add a dark mode toggle" or "Change the layout to a grid").
- **🐳 Docker-Powered Sandboxing Hosting**: Each application is deployed in its own isolated Nginx container.
- **💾 Project History**: A dedicated sidebar to manage and switch between all your created projects.
- **📥 Download as ZIP**: Export your entire project source code with a single click.
- **🗑️ Project Management**: Easily delete projects to clean up your workspace and Docker resources.

## Tech Stack

- **Frontend**: React, Lucide Icons, Tailwind CSS (via CDN).
- **Backend**: Node.js, Express, Dockerode (Docker API).
- **LLM**: Gemma 3 (running via Ollama).
- **Hosting**: Nginx Alpine containers.
- **Infrastructure**: Docker Compose.

## Installation & Setup

### Prerequisites

- [Docker](https://www.docker.com/products/docker-desktop/) installed and running.
- [Ollama](https://ollama.com/) installed and running on your host machine.

### Instructions

1. **Clone the Repository**:
   ```bash
   git clone [<repository-url>](https://github.com/openappservices/OpenAppCoder.git)
   cd OpenAppCoder
   ```

2. **Pull the Gemma 3 Model**:
   Ensure Ollama is running, then pull the required model:
   ```bash
   ollama pull gemma3:1b
   ```

3. **Spin up the Services**:
   Use Docker Compose to build and start the frontend and backend:
   ```bash
   docker-compose up -d --build
   ```

4. **Access the Application**:
   Open your browser and navigate to:
   - **OpenApp coder**: [http://localhost:3000](http://localhost:3000)

---

Developed with ❤️ by the OpenApp Team.
