# NexFleet — AI Fleet Operations Platform

> AI-assisted fleet operations and risk decision-support platform for monitoring operational risk, managing delivery exceptions, and supporting human-in-the-loop decisions.

## 🚀 Live Demo

### 👉 [Open NexFleet Live](https://ai-fleet-operations-platform.vercel.app/)

**Production deployment:** Vercel

**Source code:** [GitHub Repository](https://github.com/PriyanshiSangwan/ai-fleet-operations-platform)

---

# 📚 Product & Design Work

NexFleet was developed as an end-to-end **AI Product Management project**, covering product discovery, research, product definition, UX/UI design, technical planning, development, AI evaluation, QA, and deployment.

| Area | Artifact |
|---|---|
| 📋 Product Documentation | [Notion — NexFleet Product Documentation](https://sapphire-armchair-bfb.notion.site/NexFleet-Product-Documentation-3cce3cfabf7180ad9286eaa0d21f2d5a?pvs=143) |
| 🎨 Product Design & Prototype | [Figma — NexFleet Prototype](https://www.figma.com/proto/FZTXsOMMCzr62iXd5RIk6i/NexFleet-%E2%80%93-AI-Fleet-Operations-Platform?node-id=1-105&p=f&t=bNAcNGNnJnb9kDKR-1&scaling=min-zoom&content-scaling=fixed&page-id=1%3A5&starting-point-node-id=1%3A105) |
| 🧩 User Journey & Product Flows | [Miro — NexFleet Board](https://miro.com/app/board/uXjVHuWSwuM=/?share_link_id=667691387196) |
| 📌 Product Development | Jira — see execution details below |
| 💻 Source Code | [GitHub Repository](https://github.com/PriyanshiSangwan/ai-fleet-operations-platform) |
| 🚀 Live Product | [Vercel Deployment](https://ai-fleet-operations-platform.vercel.app/) |

---

# 🎯 Product Overview

NexFleet is an AI-assisted fleet operations platform designed to help operations managers identify high-risk deliveries, investigate operational exceptions, understand the factors contributing to risk, and make faster operational decisions.

The platform combines:

- Operational risk monitoring
- Delivery exception management
- Risk investigation
- Risk explanations
- AI-assisted recommendations
- Human-in-the-loop decision making
- Manager decision tracking
- Decision analytics
- AI evaluation
- Risk-engine fallback behavior

The product is designed as a **decision-support system**, rather than an autonomous decision maker.

---

# 🎯 Problem

Fleet operations teams make decisions using signals from multiple operational sources, including:

- Delivery status
- Delay probability
- ETA variation
- Traffic congestion
- Weather conditions
- Route risk
- Supplier reliability
- Driver performance
- Operational disruption signals

When these signals are difficult to interpret together, managers may spend significant time identifying which exceptions require attention and determining what action should be taken.

## Product Challenge

How can we help fleet managers:

1. Identify high-risk operational exceptions quickly?
2. Understand why an exception is considered risky?
3. Receive an actionable recommendation?
4. Keep the manager in control of the final decision?
5. Capture decisions for future analysis and evaluation?

NexFleet addresses this challenge through a centralized operational risk and exception management workflow.

---

# 💡 Solution

NexFleet converts operational signals into a structured decision-support workflow:

```text
Operational Data
       ↓
Risk Detection
       ↓
Exception Identification
       ↓
Risk Investigation
       ↓
AI / Risk-Engine Recommendation
       ↓
Manager Review
       ↓
Approve / Modify / Reject
       ↓
Decision Analytics

---
The platform combines deterministic risk logic with an AI recommendation layer while maintaining a fallback recommendation when the AI service is unavailable.

```markdown
# ✨ Key Features

## 1. Operations Overview

Provides a centralized view of fleet operational health.

Managers can quickly understand:

- Current risk distribution
- High-risk deliveries
- Operational exceptions
- Current operational status
- Decision activity

---

## 2. Risk Monitoring

Tracks operational risk and provides visibility into changes in risk levels.

Key capabilities include:

- Risk score visualization
- Risk severity levels
- Recent operational changes
- Historical observations
- Refreshable operational data

---

## 3. Alerts Center

Provides a centralized workflow for active operational alerts and exceptions.

Managers can:

- Review active alerts
- Search operational records
- Filter exceptions
- Open individual exceptions
- Review risk context
- Review recommended actions
- Proceed to manager decision workflows

---

## 4. Exception Investigation

Each operational exception provides detailed operational context, including information such as:

- Delivery ID
- Driver
- Vehicle
- Route
- Pickup location
- Delivery location
- Driver ID
- Vehicle type
- Order ID
- Customer
- Delivery status
- Scheduled ETA

This allows managers to investigate an exception before taking action.

---

## 5. Risk Explanation

NexFleet provides visibility into the operational signals contributing to a risk assessment.

Examples include:

- Delay probability
- ETA variation
- Traffic congestion
- Weather severity
- Disruption likelihood
- Route risk
- Supplier reliability
- Driver score

This allows managers to understand **why** an exception is considered risky rather than relying only on a single risk score.

---

# 🤖 AI Recommendation Layer

NexFleet uses an AI-assisted recommendation architecture.

The existing risk engine remains available as the deterministic fallback layer.

When the AI recommendation service is available, the system can generate an AI-assisted operational recommendation.

When the AI service is unavailable, the existing risk-engine recommendation remains available so that the core operational workflow continues to function.

## Recommendation Architecture

```text
                    Operational Data
                           ↓
                     Risk Engine
                           ↓
                 ┌─────────┴─────────┐
                 ↓                   ↓
        AI Recommendation       Risk-Engine
             Layer               Fallback
                 ↓                   ↓
                 └─────────┬─────────┘
                           ↓
                  Recommended Action
                           ↓
                    Manager Review
                           ↓
              ┌────────────┼────────────┐
              ↓            ↓            ↓
           Approve       Modify       Reject
              ↓            ↓            ↓
              └────────────┼────────────┘
                           ↓
                  Decision Analytics

## Example Recommendations

Depending on the operational context, the system can recommend actions such as:

- **Reroute delivery and escalate**
- **Review supplier and prepare contingency**
- **Continue monitoring**

The recommendation is presented as **decision support** and remains subject to manager review.

---

# 👤 Human-in-the-Loop Decision Making

NexFleet intentionally keeps the operations manager in control.

The AI does not automatically execute the recommended operational action.

The manager can:

### ✅ Approve

Accept the recommended action.

### ✏️ Modify

Change the recommendation before recording the decision.

### ❌ Reject

Decline the recommendation.

This creates a human-in-the-loop workflow where AI supports the decision while the manager retains final control.

---

# 📊 Decision Analytics

Manager decisions are recorded and analyzed to understand recommendation outcomes.

Current decision analytics include:

- Total decisions
- Approved recommendations
- Modified actions
- Rejected recommendations
- Approval rate

These metrics provide a foundation for evaluating recommendation usefulness and understanding manager behavior.

---

# 🧠 AI Evaluation Framework

The project includes an AI evaluation framework for assessing recommendation quality.

Evaluation areas include:

- Recommendation correctness
- Relevance
- Consistency
- Confidence
- Key-factor alignment
- Risk/recommendation alignment
- Fallback behavior
- Manager override behavior

The evaluation framework separates **AI recommendation quality** from **manager decision behavior**, avoiding the assumption that approval rate alone represents AI accuracy.

Detailed documentation:

👉 [AI Evaluation Framework](docs/AI_EVALUATION_FRAMEWORK.md)


---

## — Jira + Figma + Miro + Notion + QA

```markdown
# 📌 Jira — Product Development

Jira was used as the execution layer for translating product requirements into actionable development work.

## Product Execution Included

- Defined MVP epics and user stories
- Converted product requirements into development tasks
- Added acceptance criteria
- Prioritized MVP scope
- Estimated work using story points
- Planned and executed the MVP sprint
- Tracked development progress
- Managed deferred work
- Validated completed stories through QA
- Closed completed MVP work after validation

## MVP Sprint

**NexFleet MVP Core**

- **7 MVP stories**
- **27 story points**
- Core workflow spanning risk monitoring through manager decision-making
- QA validation completed before sprint completion

## Jira Workflow

```text
Product Requirements
        ↓
Epics
        ↓
User Stories
        ↓
Acceptance Criteria
        ↓
Prioritization
        ↓
Sprint Planning
        ↓
Development
        ↓
QA
        ↓
Completed MVP

Jira was used to connect the product requirements with implementation and delivery.

# 🎨 Figma — Product Design

The Figma work defines the UX/UI of the NexFleet operational experience.

The prototype covers the primary product workflow, including:

- Operations Overview
- Risk Monitoring
- Alerts
- Exception Investigation
- Risk Details
- AI Recommended Actions
- Manager Decision workflows

👉 [Open the NexFleet Figma Prototype](https://www.figma.com/proto/FZTXsOMMCzr62iXd5RIk6i/NexFleet-%E2%80%93-AI-Fleet-Operations-Platform?node-id=1-105&p=f&t=bNAcNGNnJnb9kDKR-1&scaling=min-zoom&content-scaling=fixed&page-id=1%3A5&starting-point-node-id=1%3A105)

---

# 🧩 Miro — User Journey & Product Flows

Miro was used to structure the user journey and MVP product workflow before and during implementation.

The board documents the operational journey and decision flow connecting:

```text
Operational Risk
       ↓
Exception
       ↓
Investigation
       ↓
Recommendation
       ↓
Manager Decision
       ↓
Outcome
👉 [Open the NexFleet Miro Board](https://miro.com/app/board/uXjVHuWSwuM=/?share_link_id=667691387196)

---

# 📋 Notion — Product Documentation

The Notion workspace contains the detailed product-development documentation for NexFleet.

It covers the product lifecycle across:

- Product Discovery
- User Research
- Research Sources
- Simulated Qualitative Research
- Quantitative Research / EDA
- Research Findings
- Research Synthesis
- Data Dictionary
- Product Definition
- Product Requirements Document
- Technical Architecture & Implementation
- AI Evaluation Framework
- MVP Launch & QA Checklist

👉 [Open the NexFleet Product Documentation](https://sapphire-armchair-bfb.notion.site/NexFleet-Product-Documentation-3cce3cfabf7180ad9286eaa0d21f2d5a?pvs=143)

---

# 🧪 QA & Validation

The MVP workflow was validated across the primary product flows.

## Tested Areas

- Dashboard loading
- Risk monitoring
- Alerts Center
- Delivery verification
- Search and filtering
- Exception investigation
- Risk explanation
- AI recommendations
- Manager decisions
- Approve workflow
- Modify workflow
- Reject workflow
- Decision analytics
- Supabase connectivity
- Production deployment

The recommendation workflow also includes fallback behavior so the core experience can continue when the external AI recommendation service is unavailable.

---

# 🚀 Deployment

NexFleet is deployed as a production web application using Vercel.

### Live Application

👉 [Open NexFleet Live](https://ai-fleet-operations-platform.vercel.app/)

The production deployment is connected to the GitHub repository and uses the configured Supabase backend.

---

# 🏗️ Product Development Lifecycle

NexFleet was developed through an end-to-end product lifecycle:

```text
Problem Discovery
       ↓
User Research
       ↓
Data Analysis
       ↓
Research Synthesis
       ↓
Product Definition
       ↓
PRD
       ↓
User Journey & Product Flows
       ↓
UX/UI Design
       ↓
Technical Architecture
       ↓
MVP Development
       ↓
AI Recommendation Layer
       ↓
AI Evaluation
       ↓
QA
       ↓
Production Deployment

The project demonstrates how product discovery, design, technical implementation, AI evaluation, and delivery can be connected into one workflow.
---

## — Tech + Setup + Metrics + Future + Links

```markdown
# 🏗️ Technology Stack

## Frontend

- React
- TypeScript
- Vite
- CSS

## Backend & Data

- Supabase
- Supabase Database
- Supabase Edge Functions

## AI

- AI recommendation layer
- Risk-engine fallback
- Human-in-the-loop decision workflow
- AI evaluation framework

## Product & Design

- Notion
- Jira
- Figma
- Miro

## Analytics

- SQL
- Power BI
- Operational logistics datasets

## Deployment

- Vercel

## Version Control

- Git
- GitHub

---

# 🗂️ Project Structure

```text
ai-fleet-operations-platform/
│
├── dataset/
│   ├── analyzed data/
│   │   ├── dynamic_supply_chain_logistics_dataset.xlsx
│   │   └── power bi dasboard.pbix
│   │
│   └── raw/
│       ├── dynamic_supply_chain_logistics_dataset.csv
│       └── operations_import.csv
│
├── docs/
│   └── AI_EVALUATION_FRAMEWORK.md
│
├── public/
│
├── src/
│   ├── assets/
│   ├── lib/
│   │   └── supabase.ts
│   │
│   ├── App.tsx
│   ├── App.css
│   ├── index.css
│   └── main.tsx
│
├── .gitignore
├── README.md
├── package.json
├── package-lock.json
├── vite.config.ts
├── tsconfig.json
├── tsconfig.app.json
└── tsconfig.node.json

# ⚙️ Local Development

## Prerequisites

- Node.js
- npm
- Supabase project

## Installation

### Clone the repository:

```bash
git clone https://github.com/PriyanshiSangwan/ai-fleet-operations-platform.git

### Navigate to the project:

cd ai-fleet-operations-platform

### Install dependencies:

npm install

### Create a local environment file:

.env.local

### Add the required frontend environment variables.

Never commit .env.local or API keys to GitHub.

### Start the development server:

npm run dev

### Build the application:

npm run build

# 🔐 Security

Environment variables and credentials are intentionally excluded from version control.

### The repository does not contain:

.env
.env.local
API keys and service credentials should be configured through secure environment variables or backend secret management.

# 📈 Product & AI Metrics

#### The product can be evaluated using several categories of metrics.

### Operational Metrics
High-risk exception detection rate
Exception resolution rate
Average decision time

### AI Metrics
Recommendation correctness
Recommendation relevance
Recommendation acceptance rate
Recommendation rejection rate
Manager override rate
False-positive rate
Fallback reliability

### Product Metrics
Manager adoption
Decision completion rate
Time saved per exception
Recommendation-to-decision conversion

## 🔮 Future Improvements

#### Potential future iterations include:

Real-time operational alerts
Improved recommendation evaluation
Feedback-driven recommendation improvement
Better recommendation explanations
Model monitoring
A/B testing of recommendation strategies
Advanced anomaly detection
Route optimization
Driver performance intelligence
Predictive operational forecasting
Automated feedback loops
# 🎓 What This Project Demonstrates

NexFleet demonstrates an end-to-end AI Product Management workflow rather than only a software implementation.

### Product Management
Problem framing
User research
Data analysis
Product definition
PRD creation
MVP scoping
Prioritization
Product metrics

### AI Product Management

AI-assisted decision support
Human-in-the-loop design
AI evaluation
Confidence and recommendation analysis
Fallback strategy
AI/product risk considerations

### Product Design
User journey mapping
Workflow design
UX/UI design
Interactive prototype

### Product Execution
Jira-based sprint planning
User stories
Acceptance criteria
Story points
QA validation
MVP delivery

### Technical Collaboration
React / TypeScript implementation
Supabase integration
Edge Functions
GitHub
Vercel deployment

# 🌐 Project Links

| Resource        | Link                                                                                                                                                                                                                                               |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🚀 Live Product | [Open NexFleet](https://ai-fleet-operations-platform.vercel.app/)                                                                                                                                                                                  |
| 💻 GitHub       | [Source Code](https://github.com/PriyanshiSangwan/ai-fleet-operations-platform)                                                                                                                                                                    |
| 📋 Notion       | [Product Documentation](https://sapphire-armchair-bfb.notion.site/NexFleet-Product-Documentation-3cce3cfabf7180ad9286eaa0d21f2d5a?pvs=143)                                                                                                         |
| 🎨 Figma        | [Product Prototype](https://www.figma.com/proto/FZTXsOMMCzr62iXd5RIk6i/NexFleet-%E2%80%93-AI-Fleet-Operations-Platform?node-id=1-105&p=f&t=bNAcNGNnJnb9kDKR-1&scaling=min-zoom&content-scaling=fixed&page-id=1%3A5&starting-point-node-id=1%3A105) |
| 🧩 Miro         | [User Journey & Product Flows](https://miro.com/app/board/uXjVHuWSwuM=/?share_link_id=667691387196)                                                                                                                                                |
| 📌 Jira         | Product development and sprint execution documentation                                                                                                                                                                                             |


# 👩‍💻 Project

## NexFleet — AI Fleet Operations Platform

An end-to-end AI Product Management project combining:

**Research → Product Strategy → UX Design → Technical Planning → AI Decision Support → Development → Evaluation → QA → Deployment**

### Live Product

👉 [Open NexFleet](https://ai-fleet-operations-platform.vercel.app/)

### Source Code

👉 [GitHub Repository](https://github.com/PriyanshiSangwan/ai-fleet-operations-platform)

# 📌 Repository

This repository contains the source code, product documentation references, AI evaluation framework, datasets, and implementation artifacts used to build NexFleet.

# 📄 License

This project is intended for portfolio and demonstration purposes.


Then, after pasting this **at the end of the previous three parts**, save the file and run:

```bash
git add README.md
git commit -m "docs: create comprehensive project README"
git push
