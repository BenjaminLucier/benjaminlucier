/** The Stack page, by category; scripts/chat-prompt.ts also gives it to the chatbot. */
export type Item = string | { name: string; children: string[] };
export type Group = { label?: string; items: Item[] };
export type Category = { title: string; groups: Group[] };

export const categories: Category[] = [
	{
		title: "Languages",
		groups: [
			{
				items: [
					"Python (FastAPI, Django)",
					"TypeScript, JavaScript",
					"Rust (Axum, Tokio, SQLx)",
					"SQL, GraphQL",
				],
			},
		],
	},
	{
		title: "Frameworks",
		groups: [
			{
				items: [
					"React, NextJS",
					"SolidJS",
					"TanStack (Query, Start)",
					"TailwindCSS",
					"Tauri, WebGPU",
				],
			},
		],
	},
	{
		title: "ML & AI",
		groups: [
			{
				label: "Machine Learning",
				items: [
					"Numpy, Pandas",
					"Matplotlib, Seaborn",
					"SciKit-Learn, XGBoost",
					"SHAP, imbalanced-learn",
					"PyTorch",
					"MLflow",
				],
			},
			{
				label: "Agentic Applications",
				items: [
					"LangChain, LangGraph, LangFuse",
					"Rig, Pydantic AI",
					"OpenRouter, OpenAI, Claude",
				],
			},
		],
	},
	{
		title: "Cloud & Hosting",
		groups: [
			{
				label: "AWS",
				items: [
					"EC2, S3",
					"ECS, EKS, ECR",
					"RDS",
					"VPC, Route53, IAM",
					"SageMaker",
				],
			},
			{
				label: "Platforms",
				items: ["Fly.io", "Cloudflare (Workers, R2)", "Neon", "PlanetScale"],
			},
		],
	},
	{
		title: "Databases",
		groups: [
			{
				items: ["PostgreSQL (PostGIS, pgvector)", "Redis"],
			},
		],
	},
	{
		title: "Modern CLI",
		groups: [
			{ items: ["ripgrep, fd, eza, bat", "jq, yq, fzf, zoxide, yazi", "Stow"] },
		],
	},
	{
		title: "Infrastructure & DevOps",
		groups: [
			{
				label: "Containers",
				items: ["Docker, Kubernetes"],
			},
			{
				label: "IaC & CI/CD",
				items: ["Terraform, GitHub Actions"],
			},
			{ label: "Secrets", items: ["Doppler, Infisical, envchain"] },
			{ label: "Payments", items: ["Stripe, Chargebee"] },
		],
	},
	{
		title: "Tooling & Environment",
		groups: [
			{
				items: [
					"uv, ruff, ty",
					"Vite, Biome",
					"Cargo, sqlx",
					"Node.js (fnm), pnpm",
					"Just, Git, gh",
					"Zed, Helix, Claude Code",
					"OpenSuperWhisper",
					"macOS, Homebrew",
					"zsh, Ghostty",
				],
			},
		],
	},
];
