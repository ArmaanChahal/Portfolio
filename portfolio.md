# Armaan Chahal

I study computing science at SFU. I build distributed systems, train neural networks and test equity signals.

armaanchahal1501@gmail.com · Vancouver, BC · https://github.com/ArmaanChahal · https://www.linkedin.com/in/armaanchahal/

## Education

BSc Computing Science, Statistics minor at Simon Fraser University. Expected December 2027. AI concentration GPA 3.75.

Dean’s Honour Roll · 1st of 200 students across three machine learning and AI courses · RBC Hackathon winner

In 2019 I advanced to Round 3 of India’s selection process for the International Mathematical Olympiad. That placed me in approximately the top 0.3% of more than 200,000 participants in the first round.

Coursework includes Mathematical Statistics, Probability Theory, Time Series Analysis, Statistical Learning, Linear Algebra, Applied Multivariate Analysis, Applied Discrete Data Analysis, Machine Learning, Data Structures & Algorithms, Software Engineering, Database Systems.

Completed certifications include AWS Certified Cloud Practitioner, AWS Certified AI Practitioner, Microsoft Azure Fundamentals (AZ-900).

In progress — AWS Machine Learning Engineer – Associate, Azure Administrator Associate (AZ-104)

## Experience

### Microsoft · Software Development Engineer Intern

Cloud + AI · Incoming May 2027 · Vancouver, BC

### RBC Borealis · Machine Learning Software Engineer Intern

Machine learning · Incoming January 2027 · Vancouver, BC

### BCI · AI Automation & Cloud Engineer

British Columbia Investment Management Corporation · Jan – Dec 2026 · Victoria, BC

I built and deployed an Azure application for more than 150 employees. It saved teams over 50 hours of work each week.

I worked with financial engineers on factor models and Investment Strategy & Risk models. I also helped process data for financial and securities lending reports.

I packaged the Derivatives Operations computing environment in Docker and automated builds with Bitbucket Pipelines so analysts could reproduce their results.

I built a weekly auditor that compared code changes and used batched LLM classification to flag deprecated code across two cloud environments and about 38 production scripts.

I automated a daily market intelligence briefing and worked on a Jira app for weekly project recaps.

### Wilfrid Laurier University · AI Research Assistant

Federated learning · Sep – Dec 2025 · Waterloo, ON

I implemented FedAvg and ADMM-based optimization across distributed clients. I varied how data was split between clients and compared convergence, predictive performance and latency.

I also studied what each client needed to communicate, the cost of those updates and the privacy implications of sharing them.

### CJSF 90.1 FM · Back-End Web Developer

Campus radio · Sep – Dec 2024 · Burnaby, BC

I built Node.js REST APIs for a React frontend and connected the Directus CMS to PostgreSQL. Query and API changes cut average response time by 30%.

I implemented role-based access and streamlined publishing workflows, improving CMS operational efficiency by 40%.

## Projects

### [Quantitative Equity Research & Portfolio Optimization](https://armaanchahal.github.io/Portfolio/#project/equity)

Implemented · Python, Polars, DuckDB, CVXPY, AWS S3, Parquet, Factor models, Backtesting, Optimization

I tested 15 signals across 500 US equities and turned the rankings into portfolios with explicit trading costs.

The pipeline processed 1.2M+ observations. I tested mean-variance and minimum-variance portfolios over five years of walk-forward validation with costs from 5 to 25 basis points.

### [High-Performance Tick Data Engine](https://armaanchahal.github.io/Portfolio/#project/ticks)

Implemented · kdb+/q, Python, PyKX, DuckDB, pandas, SQL, Time series

A columnar engine pairs every trade with the last quote available at the time, then aggregates the results across five intervals.

I compared 20 analytical queries over 10M+ records, measuring median and p95 latency, memory use and ingestion throughput. The example below uses synthetic ticks and reports no benchmark timings.

### [Distributed Key-Value Store](https://armaanchahal.github.io/Portfolio/#project/store)

In development · Java, gRPC, Docker, AWS, Consistent hashing, Replication, Distributed systems, Write-ahead logging

I’m building a five-node store that can keep serving a key when one of its three replicas goes offline.

Test goals include 100K+ chaos-test operations, a one-million-key workload, 20 ms p99 latency and 10 s recovery. These are targets. The Java system is still in development.

### [AI Clinic](https://armaanchahal.github.io/Portfolio/#project/clinic)

Implemented · PyTorch, FastAPI, React Native, Expo, AWS EC2, Supabase, TypeScript, CNNs, REST APIs

An authenticated mobile app sends images to two classification services and displays predictions from brain MRI and chest X-ray models.

Reported project evaluation accuracy was 99.5% for brain MRI and 94.7% for chest X-ray classification. These dataset-specific scores do not establish clinical validity or suitability for diagnosis.

[App source](https://github.com/ArmaanChahal/Hackathon-thomus)

[MRI project site](https://armaanchahal.github.io/MRI-scan/)

### [Market Microstructure & Optimal Execution](https://armaanchahal.github.io/Portfolio/#project/execution)

In development · Python, NumPy, SciPy, Numba, Monte Carlo, Market impact, Time series

A simulator for studying the cost of trading quickly against the risk of holding an unfinished order.

In development. The planned research runs cover 10,000 trajectories and 50 market scenarios. The browser experiment uses a separate, smaller synthetic sample.

### [PyTorch to TVM Compilation Pipeline](https://armaanchahal.github.io/Portfolio/#project/compiler)

Implemented · PyTorch, ONNX, TVM, LLVM, Python, Model deployment

I exported PyTorch models to ONNX, checked their outputs and compiled them for inference with TVM and LLVM.

Completed in November 2025. I verified export parity and evaluated the compiled models. No speedup is claimed.

### [Federated Learning Across Heterogeneous Clients](https://armaanchahal.github.io/Portfolio/#project/federated)

Implemented · FedAvg, ADMM, Federated learning, Distributed systems, Optimization

At Wilfrid Laurier University I studied how uneven data and client speed affect distributed training.

Research completed in December 2025. The scalar optimization example below demonstrates the update rules on synthetic clients.

## Skills

Languages · Python, Java, TypeScript, SQL, kdb+/q, R, C/C++, PowerShell

Distributed systems · gRPC, Consistent hashing, Replication, Write-ahead logging, REST APIs, Node.js

Cloud & infrastructure · Azure, AWS, Docker, CI/CD, Linux, Kubernetes

Machine learning · PyTorch, CNNs, LLMs, FedAvg, ADMM, ONNX, TVM, TensorFlow

Quantitative finance · Factor models, Backtesting, Market impact, CVXPY, Monte Carlo

Statistics & mathematics · Time series, Optimization, NumPy, SciPy, Statistical learning, Linear algebra

Data engineering · Polars, DuckDB, PostgreSQL, Parquet, pandas, PyKX, Directus

## Résumés

[Software Engineering / ML](https://armaanchahal.github.io/Portfolio/Armaan-Chahal-Engineering.pdf)

[Quantitative Development / Research](https://armaanchahal.github.io/Portfolio/Armaan-Chahal-Quant.pdf)
