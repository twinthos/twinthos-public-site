#!/usr/bin/env python3
"""Build the Twinthos answer pages.

One page per buyer question, direct answer first, then evidence, limits and
links. Run from the repository root:

    python3 tools/build_answers.py
"""
from __future__ import annotations

import html
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UPDATED = "2026-12-12"
UPDATED_LABEL = "12 December 2026"
BASE = "https://twinthos.com"

ORG = {
    "@type": "Organization",
    "@id": f"{BASE}/#org",
    "name": "Twinthos",
    "url": f"{BASE}/",
    "description": "Twinthos builds managed AI employees for UK businesses, with approved tools, activity records and human escalation.",
    "logo": {"@type": "ImageObject", "url": f"{BASE}/assets/twinthos-wordmark.svg"},
    "founder": {"@type": "Person", "name": "Tyson Mandela"},
    "address": {"@type": "PostalAddress", "addressLocality": "Bath", "addressRegion": "England", "addressCountry": "GB"},
    "email": "twinthos@agentmail.to",
    "areaServed": {"@type": "Country", "name": "United Kingdom"},
    "priceRange": "£999 to £3,500 per month",
    "knowsAbout": [
        "managed AI employees",
        "AI agents for business",
        "company knowledge bases",
        "AI security",
        "human in the loop",
        "workflow automation",
    ],
}

WEBSITE = {
    "@type": "WebSite",
    "@id": f"{BASE}/#website",
    "url": f"{BASE}/",
    "name": "Twinthos",
    "publisher": {"@id": f"{BASE}/#org"},
    "inLanguage": "en-GB",
}

NAV = """<header class="nav">
  <div class="wrap nav-in">
    <a class="brand" href="/" aria-label="Twinthos home"><span class="brand-wordmark">TWINTHOS</span></a>
    <a class="nav-price" href="/pricing/">Pricing</a>
    <nav class="nav-links" id="navLinks" aria-label="Main"><a href="/desks/">Desks</a><a href="/workforce/">The agent</a><a href="/brain/">Company Brain</a><a href="/security/">AI security</a><a href="/pricing/">Pricing</a><a href="/notes/">Notes</a><a class="nav-book" href="/book/?interest=fit">Book a call</a></nav>
    <a class="btn btn-ink btn-sm nav-cta" href="/book/?interest=fit">Book a call</a>
    <button class="nav-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="navLinks"><span></span></button>
  </div>
</header>"""

FOOT = """<footer class="foot">
  <div class="wrap">
    <div class="foot-grid">
      <div class="foot-brand">
        <a class="brand" href="/" aria-label="Twinthos home"><span class="brand-wordmark">TWINTHOS</span></a>
        <p class="foot-line">Intelligence at work.<br>Security at its core.</p>
      </div>
      <div><h2 class="foot-h">Service</h2><ul><li><a href="/workforce/">The agent &amp; tools</a></li><li><a href="/brain/">Company Brain</a></li><li><a href="/how-it-works/">How it works</a></li><li><a href="/pricing/">Pricing</a></li><li><a href="/operations-audit/">Operations audit</a></li></ul></div>
      <div><h2 class="foot-h">Company</h2><ul><li><a href="/about/">About</a></li><li><a href="/notes/">Notes</a></li><li><a href="/security/">Security and data</a></li><li><a href="/faq/">Questions</a></li><li><a href="/answers/">Answers</a></li></ul></div>
      <div><h2 class="foot-h">Start</h2><ul><li><a href="/book/?interest=fit">Book a discovery call</a></li><li><a href="mailto:twinthos@agentmail.to">twinthos@agentmail.to</a></li></ul></div>
    </div>
    <div class="foot-base"><span>© 2026 Twinthos · a trading name of Tyson Mandela, Bath, England</span><span><a href="/privacy/">Privacy</a> · <a href="/terms/">Terms</a></span></div>
  </div>
</footer>"""

CSS = """
/* Answer pages: one question per URL, direct answer first. */
.answer-meta{font-size:12px;color:var(--muted);margin-top:24px}
.answer-short{margin:0 0 54px;padding:30px 32px;border-left:3px solid var(--accent);background:#10151b}
.answer-short .eyebrow{margin-bottom:14px}
.answer-short p{font-size:clamp(22px,2.4vw,31px);line-height:1.45;color:var(--ink);margin:0}
.answer-facts{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;margin:0 0 50px;background:var(--line);border:1px solid var(--line)}
.answer-facts div{background:#0c1015;padding:18px 20px}
.answer-facts strong{display:block;font:10px ui-monospace,SFMono-Regular,Consolas,monospace;text-transform:uppercase;letter-spacing:.12em;color:var(--accent);margin-bottom:7px}
.answer-facts span{display:block;font-size:14px;line-height:1.5;color:var(--ink)}
.answer-table-wrap{overflow-x:auto;margin:30px 0 45px;border:1px solid var(--line)}
.answer-table{width:100%;border-collapse:collapse;font-size:15px;min-width:620px}
.answer-table th,.answer-table td{padding:15px 17px;text-align:left;vertical-align:top;border-bottom:1px solid var(--line)}
.answer-table th{font:10px ui-monospace,SFMono-Regular,Consolas,monospace;text-transform:uppercase;letter-spacing:.12em;color:var(--accent);background:#0c1117}
.answer-table td{color:#c3c9cc}
.answer-table td:first-child{color:var(--ink);font-weight:600;width:25%}
.answer-table tr:last-child td{border-bottom:0}
.answer-grid{display:grid;grid-template-columns:1fr 1fr;gap:30px;margin:32px 0 44px}
.answer-card{border-top:1px solid var(--line);padding-top:20px}
.answer-card h3{font-size:22px;margin-bottom:10px}
.answer-card p{font-size:16px}
.answer-next{display:flex;flex-wrap:wrap;gap:16px 28px;margin-top:40px;padding-top:26px;border-top:1px solid var(--line)}
.answer-next a{font-size:14px}
.answer-faq{margin-top:18px}
.answer-cta{margin-top:50px;padding-top:30px;border-top:1px solid var(--line)}
@media(max-width:700px){.answer-facts{grid-template-columns:1fr}.answer-grid{grid-template-columns:1fr}.answer-short{padding:23px 21px}.answer-table{min-width:560px}}
""".strip()


def esc(value: str) -> str:
    return html.escape(value, quote=False)


def jsonld(obj) -> str:
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


def table(headers: list[str], rows: list[list[str]]) -> str:
    head = "".join(f"<th>{esc(h)}</th>" for h in headers)
    body = "".join("<tr>" + "".join(f"<td>{esc(c)}</td>" for c in row) + "</tr>" for row in rows)
    return f'<div class="answer-table-wrap"><table class="answer-table"><thead><tr>{head}</tr></thead><tbody>{body}</tbody></table></div>'


def page_head(title: str, description: str, slug: str) -> str:
    url = f"{BASE}/answers/{slug}/"
    return f"""<!DOCTYPE html>
<html lang="en-GB" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(description)}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#05070B">
<meta name="color-scheme" content="dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Twinthos">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(description)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/InterTight-normal-400-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/tw.css?v=20261129k">
<script>if(location.protocol==='http:'&&location.hostname==='twinthos.com')location.replace('https://twinthos.com'+location.pathname+location.search+location.hash);document.documentElement.classList.replace('no-js','js')</script>
<script src="/assets/tw.js?v=20261129k" defer></script>"""


def schema(title: str, description: str, slug: str, faqs: list[tuple[str, str]], extra: list[dict] | None = None) -> str:
    url = f"{BASE}/answers/{slug}/"
    graph = [
        ORG,
        WEBSITE,
        {
            "@type": "WebPage",
            "@id": f"{url}#webpage",
            "url": url,
            "name": title,
            "description": description,
            "inLanguage": "en-GB",
            "isPartOf": {"@id": f"{BASE}/#website"},
            "datePublished": UPDATED,
            "dateModified": UPDATED,
            "about": {"@type": "Thing", "name": "Managed AI employees"},
        },
        {
            "@type": "FAQPage",
            "@id": f"{url}#faq",
            "url": url,
            "name": title,
            "inLanguage": "en-GB",
            "mainEntity": [
                {
                    "@type": "Question",
                    "name": q,
                    "acceptedAnswer": {"@type": "Answer", "text": a},
                }
                for q, a in faqs
            ],
        },
        {
            "@type": "BreadcrumbList",
            "@id": f"{url}#breadcrumb",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Twinthos", "item": f"{BASE}/"},
                {"@type": "ListItem", "position": 2, "name": "Answers", "item": f"{BASE}/answers/"},
                {"@type": "ListItem", "position": 3, "name": title, "item": url},
            ],
        },
    ]
    if extra:
        graph.extend(extra)
    return f'<script type="application/ld+json">{jsonld({"@context": "https://schema.org", "@graph": graph})}</script>'


def render_page(data: dict) -> str:
    faqs = data["faqs"]
    faq_html = "".join(
        f'<details class="qa"><summary><h3>{esc(q)}</h3></summary><div class="qa-a"><p>{esc(a)}</p></div></details>'
        for q, a in faqs
    )
    sections = []
    for item in data["sections"]:
        sections.append(f'<section><h2>{esc(item["h2"])}</h2>{item["html"]}</section>')
    facts = "".join(
        f'<div><strong>{esc(k)}</strong><span>{esc(v)}</span></div>' for k, v in data["facts"].items()
    )
    related = "".join(f'<a href="{href}">{esc(label)}</a>' for label, href in data["related"])
    return (
        page_head(data["title"], data["description"], data["slug"])
        + "\n"
        + schema(data["title"], data["description"], data["slug"], faqs, data.get("extra_schema"))
        + "\n</head>\n<body class=\"pg-page\">\n<a class=\"skip\" href=\"#main\">Skip to content</a>\n"
        + NAV
        + f"""
<main id="main">
<section class="phead">
  <div class="wrap">
    <p class="eyebrow">Twinthos Answers</p>
    <h1 class="d2">{esc(data["h1"])}</h1>
    <p class="lede">{esc(data["lede"])}</p>
    <p class="answer-meta">Updated {UPDATED_LABEL} · {data["read"]} min read</p>
  </div>
</section>
<section class="psec psec-top0">
  <div class="wrap narrow">
    <div class="answer-short"><p class="eyebrow">THE SHORT ANSWER</p><p>{esc(data["short"])}</p></div>
    <div class="answer-facts">{facts}</div>
    {''.join(sections)}
    <section><h2>Common questions</h2><div class="answer-faq">{faq_html}</div></section>
    <div class="answer-next">{related}</div>
    <div class="answer-cta"><p><strong>Bring one job to a 15-minute call.</strong> Twinthos will tell you whether it is worth doing, what access it needs and what the first version would not touch.</p><p><a class="btn btn-ink" href="/book/?interest=fit">Book a discovery call</a></p></div>
  </div>
</section>
</main>
"""
        + FOOT
        + "\n</body>\n</html>\n"
    )


PAGES = [
    {
        "slug": "what-is-a-managed-ai-employee",
        "h1": "What is a managed AI employee?",
        "title": "What is a managed AI employee? · Twinthos Answers",
        "description": "A managed AI employee is AI software set up for one agreed job, with approved tools, activity records and human escalation. The plain-English definition.",
        "lede": "A plain-English definition, what the word managed adds, and what the software must never be allowed to do.",
        "read": "4",
        "short": "A managed AI employee is AI software set up to handle one agreed business job. It works inside approved tools and rules, records what it does, and asks a person before actions that carry risk. It is not a person and it does not replace human judgement.",
        "facts": {
            "Who it is for": "UK businesses with a repeatable admin workflow",
            "What it is": "AI software, not a person",
            "What makes it managed": "Written job, approved access, testing, records and escalation",
        },
        "sections": [
            {
                "h2": "The definition in one paragraph",
                "html": "<p>A managed AI employee is a software worker with a written job description. Twinthos agrees the job, the systems it can reach and the decisions it must hand to a person. We build and test the workflow, then keep it connected and make agreed changes. The output is work your team can inspect, not a chatbot that only gives advice.</p><p>The word employee is a useful shorthand, not a legal status. The software has no rights, no judgement and no authority of its own. Your business remains responsible for the work and for the decisions above the line.</p>",
            },
            {
                "h2": "What the word managed adds",
                "html": table(
                    ["Part", "What it means"],
                    [
                        ["Defined job", "One repeatable workflow with a start, an end and a named owner."],
                        ["Approved access", "Only the accounts, files and tools needed for that job."],
                        ["Testing", "Normal cases, awkward cases and failures are tried before launch."],
                        ["Activity records", "What was attempted, what changed and what failed stays visible."],
                        ["Human escalation", "External messages, unusual cases and consequential actions go to a person."],
                        ["Ongoing management", "Twinthos keeps tools connected, fixes problems and makes agreed changes."],
                    ],
                ),
            },
            {
                "h2": "What it is not",
                "html": "<div class=\"answer-grid\"><div class=\"answer-card\"><h3>Not a chatbot</h3><p>A chatbot answers questions. A managed AI employee is set up to carry out an agreed process and use approved tools to complete it.</p></div><div class=\"answer-card\"><h3>Not an autonomous replacement</h3><p>It does not decide who to hire, what to refund or which risk to take. Those decisions stay with your people.</p></div><div class=\"answer-card\"><h3>Not a one-off prompt</h3><p>A prompt is an instruction. A managed deployment includes access, testing, records, failure handling and a named person responsible for it.</p></div><div class=\"answer-card\"><h3>Not a guarantee</h3><p>No provider can promise revenue, error-free output or perfect judgement. The job, the limits and the acceptance test need to be written down.</p></div></div>",
            },
            {
                "h2": "A concrete example",
                "html": "<p>An illustrative first job for a small building firm: read a new enquiry from the approved inbox, check the service area and the current availability rule, draft a reply, create a note in the customer record, and ask the owner to approve any price or exception. The software can do the reading, drafting and recording. It cannot send a non-standard price or promise a start date without approval.</p><p>That boundary is the product. The value is not that the software can write an email. The value is that the repeat follow-through happens without a person remembering it, while the decisions that carry risk stay with a person.</p>",
            },
            {
                "h2": "What to ask before you buy",
                "html": "<p>Ask for the written job, the exact accounts and data the software can reach, the actions that need approval, the failure path and the evidence you will see after a run. If a provider cannot show those five things, you are looking at a demonstration, not a managed deployment.</p><p>The <a href=\"/notes/questions-to-ask-managed-ai-agent/\">buyer question list</a> turns those points into a review you can use in a sales call.</p>",
            },
        ],
        "faqs": [
            ("Is a managed AI employee a real person?", "No. It is AI software set up for an agreed job. It has no legal status and no authority of its own."),
            ("Does it replace staff?", "No. It removes repeat follow-through such as chasing, updating and reminding. Decisions, relationships and judgement stay with your people."),
            ("What does managed mean?", "Twinthos agrees the job and access, builds and tests the workflow, keeps the tools connected, records activity and makes agreed changes."),
            ("Is it the same as an AI agent?", "The terms overlap. Twinthos uses managed AI employee to make the accountability clear: one job, approved tools, a named owner and human escalation."),
        ],
        "related": [
            ("How much does a managed AI employee cost?", "/answers/how-much-does-a-managed-ai-employee-cost/"),
            ("What can a managed AI employee do?", "/answers/what-can-a-managed-ai-employee-do/"),
            ("How the service works", "/how-it-works/"),
        ],
    },
    {
        "slug": "how-much-does-a-managed-ai-employee-cost",
        "h1": "How much does a managed AI employee cost in the UK?",
        "title": "Managed AI employee cost in the UK · Twinthos Answers",
        "description": "Twinthos prices a full managed desk at £3,500 per month with a three-month minimum, plus a one-off build cost of £1,500 to £3,500 where applicable. Defined desks start at £1,000 per month. The audit is £999.",
        "lede": "The published prices, the four defined desks, what the monthly fee covers and the questions that make two proposals comparable.",
        "read": "5",
        "short": "Twinthos prices by desk, not one flat rate. A full managed desk is £3,500 per month with a three-month minimum, so £10,500 in service fees before VAT, plus any agreed one-off build cost of £1,500 to £3,500. Four defined desks start at £1,000 per month, £12 per completed reference or 1.5% of sums recovered. The operations audit is £999.",
        "facts": {
            "Full managed desk": "£3,500 per month, 3-month minimum",
            "One-off build": "£1,500 to £3,500 where applicable",
            "Operations audit": "£999 one-off, written plan",
        },
        "extra_schema": [
            {
                "@type": "Service",
                "@id": f"{BASE}/answers/how-much-does-a-managed-ai-employee-cost/#service",
                "name": "Managed AI employee",
                "provider": {"@id": f"{BASE}/#org"},
                "areaServed": {"@type": "Country", "name": "United Kingdom"},
                "description": "One agreed business workflow, built, tested and managed with approved tools, activity records and human escalation.",
                "offers": [
                    {"@type": "Offer", "name": "Operations audit", "price": "999", "priceCurrency": "GBP", "description": "One-off written assessment and plan. Does not include production deployment."},
                    {"@type": "Offer", "name": "Full managed desk", "price": "3500", "priceCurrency": "GBP", "description": "Per month for one agreed job, with a three-month minimum. One-off build costs of £1,500 to £3,500 may apply."},
                    {"@type": "Offer", "name": "Defined desk", "price": "1000", "priceCurrency": "GBP", "description": "From £1,000 per month per defined desk. Some desks are priced per completed item or as a share of sums recovered."},
                ],
            }
        ],
        "sections": [
            {
                "h2": "The published prices",
                "html": table(
                    ["Option", "Price", "What you get"],
                    [
                        ["Operations audit", "£999 one-off", "A written review of the workflow, the rules, the access and the plan. No production deployment."],
                        ["Full managed desk", "£3,500 per month", "One agreed job, built, tested and managed. Three-month minimum, so £10,500 in service fees before VAT. Any agreed one-off build cost of £1,500 to £3,500 is itemised separately."],
                        ["Defined desks", "From £1,000 per month", "Four named jobs: arrears chase, compliance file, referencing and supplier invoices. Priced per desk, per completed item or as a share of sums recovered."],
                        ["Third-party costs", "Quoted separately", "Software licences, usage charges and any specialist integration costs are set out in the proposal."],
                    ],
                )
                + "<p>See the <a href=\"/desks/\">four defined desks</a> for the exact scope of each. The audit is optional. If you start the managed service within 30 days of receiving the audit, the £999 is credited in full against your first month.</p>",
            },
            {
                "h2": "What the monthly fee covers",
                "html": "<ul><li>Discovery of the current process, exceptions and success test.</li><li>Configuration of the workspace, instructions and approved tools.</li><li>Testing of normal cases, awkward cases, failures and approval gates.</li><li>Activity records and an agreed escalation path.</li><li>Ongoing management: keeping tools connected, fixing problems and making agreed changes.</li></ul><p>Any one-off build cost is separate from the monthly fee and is agreed in writing before work starts. Your written offer states exactly what is included. A proposal that says only \"AI automation\" is not specific enough to compare.</p>",
            },
            {
                "h2": "What changes the price",
                "html": table(
                    ["Factor", "Why it changes the work"],
                    [
                        ["Which desk model", "A full managed desk, a defined desk, a per-item price and a share of recoveries carry different scope and risk."],
                        ["More than one job", "Each job needs its own rules, access, tests and failure path."],
                        ["Custom or legacy systems", "A system without a usable API may need browser work or a manual handover."],
                        ["Phone or messaging channels", "Calls, WhatsApp and other channels need separate permissions and testing."],
                        ["High volume or complex exceptions", "More cases need more rules, checks and monitoring."],
                        ["Security review", "A separate AI security engagement is scoped when the access or risk needs deeper testing."],
                    ],
                ),
            },
            {
                "h2": "What is not included",
                "html": "<ul><li>Any one-off build cost, which is quoted separately where applicable.</li><li>Software licences and usage charges from third-party providers.</li><li>Hardware, phone lines or replacement business systems.</li><li>Work outside the written job, including new workflows added later.</li><li>VAT, where applicable.</li></ul><p>Do not accept a monthly price that hides pass-through costs. Ask for the total first-year cost, including setup, licences, usage and any minimum term.</p>",
            },
            {
                "h2": "How to compare two quotes",
                "html": "<ol><li>What exactly is the job, and what is explicitly out of scope?</li><li>Which accounts, files and tools can the software reach?</li><li>What is the acceptance test, and who signs it off?</li><li>What happens when a run fails, and who is alerted?</li><li>What can you export or take with you when the service ends?</li></ol><p>If a cheaper quote cannot answer those five questions, it is not a like-for-like price.</p>",
            },
            {
                "h2": "Is the monthly fee a lot?",
                "html": "<p>That depends on the job you are removing. Compare the monthly fee with the fully loaded cost of the current process: the hours, the management time, the error correction and the delay. A defined desk from £1,000 per month is a smaller starting point than the full £3,500 managed desk. The £999 audit exists to test the comparison before you commit to a monthly service.</p><p>Twinthos does not promise savings or revenue. The honest test is whether the work is repeatable, the rules can be written down and the result can be checked.</p>",
            },
        ],
        "faqs": [
            ("Is there a cheaper option?", "Yes. The four defined desks start at £1,000 per month, £12 per completed reference or 1.5% of sums recovered. The £999 audit is a written plan, not a deployment."),
            ("Do we need the audit first?", "No. Some businesses start with a discovery call and go straight to a proposal for the managed service."),
            ("What is the minimum term?", "The full managed desk has a three-month minimum, so £10,500 in service fees. Billing starts when the agreed job is running. After that, either side can end it with 30 days' written notice."),
            ("Is the audit fee credited?", "Yes. If you start the managed service within 30 days of receiving the audit, the £999 is credited in full against your first month."),
        ],
        "related": [
            ("What is a managed AI employee?", "/answers/what-is-a-managed-ai-employee/"),
            ("See the four desks", "/desks/"),
            ("See the full pricing page", "/pricing/"),
        ],
    },
    {
        "slug": "is-a-managed-ai-employee-safe",
        "h1": "Is a managed AI employee safe with company data?",
        "title": "Is a managed AI employee safe with data? · Twinthos Answers",
        "description": "The controls that make a managed AI employee safer with company data: least access, approval gates, activity records and tested failure paths. No guarantees.",
        "lede": "The four controls to ask for, what Twinthos does, and the limits no honest provider should hide.",
        "read": "5",
        "short": "A managed AI employee can be safe with company data when access is limited to the agreed systems, risky actions need human approval, activity is recorded and the provider can show you the controls. No AI system is risk-free, and no provider should claim otherwise.",
        "facts": {
            "Access": "Only approved accounts, files and tools",
            "Risky actions": "Human approval before external or consequential actions",
            "Evidence": "Activity records, failed runs and a named escalation path",
        },
        "sections": [
            {
                "h2": "The four controls to ask for",
                "html": table(
                    ["Control", "What good looks like"],
                    [
                        ["Least access", "The software can reach only the accounts, folders and records needed for the agreed job."],
                        ["Instruction boundary", "Content the software reads cannot rewrite its rules or grant itself new access."],
                        ["Human approval", "External messages, payments, record changes above a limit and unusual cases wait for a person."],
                        ["Evidence", "A useful record shows what was attempted, what changed, what failed and who stopped it."],
                    ],
                )
                + "<p>Ask to see the boundary, the failure and the recovery. A demonstration of the happy path is not a security review.</p>",
            },
            {
                "h2": "What Twinthos does",
                "html": "<ul><li>Writes down the accounts, data, permitted actions and approval points before work starts.</li><li>Enables only the tools agreed for the job. An available connector is not enabled by default.</li><li>Separates reading a record from changing, exporting or sending it.</li><li>Keeps activity records and defines who investigates, stops or recovers a failed run.</li><li>Tests hostile content, missing context and tool failures before launch.</li></ul>",
            },
            {
                "h2": "What Twinthos does not claim",
                "html": "<p>Twinthos is not a certification body and does not claim that any deployment is impossible to break. A prompt is not a security boundary. Controls have to be implemented in the tools and the application, then tested.</p><p>Twinthos Sentinel is our own AI security research project. Its source, tests and threat model are shown on request. It is not an independent audit, a certification or a guarantee that a customer deployment is secure.</p>",
            },
            {
                "h2": "Questions to ask any provider",
                "html": "<ol><li>Which accounts, files and tools can the software reach, and which are explicitly blocked?</li><li>Can content inside an email or document change its instructions or permissions?</li><li>Which actions require approval, and who can approve them?</li><li>What evidence do we see after a failed run?</li><li>Where is our data processed, who can see it and how long is it kept?</li><li>What can we export when the service ends?</li></ol><p>If the answer is \"the model is safe\", ask for the control that enforces it. A model's behaviour is not the same as an access control.</p>",
            },
            {
                "h2": "The honest limit",
                "html": "<p>Human approval, least privilege and monitoring reduce risk. They do not remove it. Third-party model, tool and hosting providers have their own terms and controls. Before deployment, agree which data is accessed, where it is processed, who can see it and how long it is kept.</p>",
            },
        ],
        "faqs": [
            ("Will the AI train on our data?", "That depends on the model and tool providers in the deployment. Twinthos sets out the providers and terms in the proposal. Ask for the answer in writing before access is granted."),
            ("Can it read all our email?", "Only if the job requires it and you approve that access. Reading, drafting and sending are separate permissions."),
            ("What happens if it makes a mistake?", "The failure path is agreed before launch: who is alerted, how the workflow is stopped, what is rolled back and how the case is recovered."),
            ("Is Twinthos certified?", "No. Twinthos does not claim certification or independent audit. Security work is scoped separately and the limits are written down."),
        ],
        "related": [
            ("Twinthos security and data", "/security/"),
            ("Questions to ask before giving an agent access", "/notes/questions-to-ask-managed-ai-agent/"),
            ("What is a managed AI employee?", "/answers/what-is-a-managed-ai-employee/"),
        ],
    },
    {
        "slug": "what-can-a-managed-ai-employee-do",
        "h1": "What can a managed AI employee do for a small business?",
        "title": "What can a managed AI employee do? · Twinthos Answers",
        "description": "Five repeatable jobs a managed AI employee can take from a small business team, the jobs it should not do, and how to choose a safe first workflow.",
        "lede": "The work that fits, the work that does not, and the three tests that stop a bad first project.",
        "read": "5",
        "short": "A managed AI employee can take one repeatable workflow off your team: triaging routine enquiries, preparing replies or quotes from approved information, updating records, chasing missing information or producing a regular report. It should not make judgement calls or act outside approved tools.",
        "facts": {
            "Best first job": "Repeatable, written rules, clear success test",
            "Human keeps": "Judgement, relationships, exceptions and consequential decisions",
            "Typical boundary": "Draft and prepare, then ask before sending or changing",
        },
        "sections": [
            {
                "h2": "Five jobs that fit",
                "html": table(
                    ["Job", "What the software does", "Where a person stays"],
                    [
                        ["Enquiry triage", "Reads a new enquiry, classifies it and routes it to the right person or template.", "Approves unusual cases and any non-standard answer."],
                        ["Quote preparation", "Gathers approved service and price information and drafts the quote.", "Approves discounts, exceptions and the final price."],
                        ["Record updates", "Adds the agreed note or status change after a defined event.", "Checks exceptions and changes above a limit."],
                        ["Follow-up", "Drafts the chaser and lists what is still missing.", "Approves tone, concessions and anything outside the template."],
                        ["Reporting", "Compiles a weekly report from approved sources and flags gaps.", "Reviews the result and decides what to act on."],
                    ],
                ),
            },
            {
                "h2": "Four named desks with published prices",
                "html": table(
                    ["Desk", "Published price", "The job"],
                    [
                        ["Arrears chase", "£1,250 per month, or 1.5% of sums recovered", "Chases overdue rent, logs promises to pay and escalates the cases going wrong."],
                        ["Compliance file", "£1,500 per month", "Holds gas, electric, EPC, alarm, right-to-rent and deposit dates per property, then assembles the evidence pack."],
                        ["Referencing desk", "£12 per completed reference", "Requests and chases references, checks the answers against your written criteria and files the result."],
                        ["Supplier invoice run", "£1,000 per month", "Matches invoices to purchase orders and delivery, flags mismatches and prepares the run for a human signature."],
                    ],
                )
                + "<p>These are named jobs with a defined finish line, not generic automation. The <a href=\"/desks/\">desks page</a> gives the scope and build time for each.</p>",
            },
            {
                "h2": "What it should not do",
                "html": "<ul><li>Decide who to hire, dismiss or discipline.</li><li>Approve refunds, credit or payments outside a written limit.</li><li>Give legal, medical or financial advice as if it were a qualified person.</li><li>Send external messages or export data without the agreed permission.</li><li>Invent a fact when the approved source is missing.</li></ul><p>If a proposed first job needs any of those, it is not a first job. Split out the safe part and leave the decision with a person.</p>",
            },
            {
                "h2": "How to choose the first job",
                "html": "<div class=\"answer-grid\"><div class=\"answer-card\"><h3>It repeats</h3><p>The same steps happen often enough that the setup work is worth it. A one-off project is usually a bad first candidate.</p></div><div class=\"answer-card\"><h3>The rules can be written</h3><p>You can explain what good looks like, what is an exception and who decides when the rule runs out.</p></div><div class=\"answer-card\"><h3>Success can be checked</h3><p>There is a result someone can inspect: a drafted reply, a correct record, a complete report, a shorter queue.</p></div><div class=\"answer-card\"><h3>The risk is bounded</h3><p>Start with reading and drafting. Add sending, changing and spending only after the first version has passed its test.</p></div></div>",
            },
            {
                "h2": "What Twinthos will not claim",
                "html": "<p>Twinthos does not promise more sales, lower headcount or a fixed saving. It promises a written job, approved access, testing, activity records and human escalation. Whether the work is worth doing is tested in the £999 operations audit or the discovery call.</p>",
            },
        ],
        "faqs": [
            ("Can it answer the phone?", "Phone work is possible only when the channel, permissions and call handling are scoped and tested. It is not part of every deployment."),
            ("Can it replace a receptionist?", "No. It can take repeat tasks such as triage, drafting and reminders. A person still handles judgement, relationships and exceptions."),
            ("Can it use our CRM?", "Only if the CRM has an approved API, connector or browser route. The specific system is assessed before it is promised."),
            ("How do we start?", "Bring one repeatable job to a 15-minute call. Twinthos will say whether it is worth doing and what the first version would not touch."),
        ],
        "related": [
            ("How long does deployment take?", "/answers/how-long-does-it-take-to-deploy-a-managed-ai-employee/"),
            ("The agent and tools", "/workforce/"),
            ("What is a managed AI employee?", "/answers/what-is-a-managed-ai-employee/"),
        ],
    },
    {
        "slug": "how-long-does-it-take-to-deploy-a-managed-ai-employee",
        "h1": "How long does it take to deploy a managed AI employee?",
        "title": "AI employee deployment time · Twinthos Answers",
        "description": "A managed AI employee takes weeks, not days. The four stages, what slows deployment down and why Twinthos sets the date after access is reviewed.",
        "lede": "The four stages, the things that actually delay a launch, and the date no honest provider should promise before seeing your systems.",
        "read": "4",
        "short": "Plan for weeks, not days. The exact date depends on access approvals, integrations and testing, so Twinthos sets it in the written proposal after discovery. We do not promise a launch date before seeing the systems.",
        "facts": {
            "First stage": "Discovery: job, rules, exceptions, success test",
            "Build and test": "Approved tools, workspace, awkward cases, failure path",
            "Go live": "Only after the acceptance test is signed off",
        },
        "sections": [
            {
                "h2": "The four stages",
                "html": table(
                    ["Stage", "What happens", "What you provide"],
                    [
                        ["1. Discovery", "Twinthos learns the current process, the exceptions and what a good result looks like.", "A named owner and access to the people who do the work today."],
                        ["2. Build", "The workspace, instructions and approved tools are configured for the one agreed job.", "Approved accounts, sample data and the current rules."],
                        ["3. Test", "Normal cases, awkward cases, failures and approval gates are tried before launch.", "Someone who can judge whether the output is correct."],
                        ["4. Run", "The workflow goes live with activity records, escalation and agreed support.", "A person who can approve exceptions and review the evidence."],
                    ],
                ),
            },
            {
                "h2": "What slows deployment down",
                "html": "<ul><li>Access approvals that sit with someone who is not in the project.</li><li>A custom or legacy system with no usable API.</li><li>Rules that live in someone's head and have never been written down.</li><li>Messy source data that needs cleaning before it can be used.</li><li>A security review that finds a permission or failure path that needs fixing.</li></ul><p>These are not sales objections. They are the work. A provider that ignores them is planning to discover them after you have paid.</p>",
            },
            {
                "h2": "What speeds it up",
                "html": "<ul><li>One job, not a department-wide transformation.</li><li>One system or a small number of approved tools.</li><li>A named business owner who can make decisions.</li><li>Written rules and a clear example of a good result.</li><li>Access granted before the build starts, not during it.</li></ul>",
            },
            {
                "h2": "What you should get at the end",
                "html": "<ul><li>A written job description and the exact access granted.</li><li>An acceptance test that was actually run, with the evidence.</li><li>Activity records for successful runs, failed runs and rejected actions.</li><li>A named escalation path and a way to stop the workflow.</li><li>An export or handover plan for your knowledge and records.</li></ul>",
            },
            {
                "h2": "What not to accept",
                "html": "<p>Do not accept a fixed launch date before the provider has seen your systems. Do not accept a recorded demo as evidence of a deployment. Do not accept \"it learns as it goes\" as a substitute for a written job, a tested boundary and a person who can stop it.</p>",
            },
        ],
        "faqs": [
            ("Can it be live in a week?", "Only for a very narrow job with pre-approved access and a simple system. Most first workflows need more discovery and testing than a week allows."),
            ("Why does access take so long?", "The accounts, permissions and data handling have to be agreed by the people who own them. Rushing that step creates the risk the project is meant to reduce."),
            ("What happens after launch?", "Twinthos keeps the tools connected, checks that the workflow still works, fixes agreed problems and makes agreed changes."),
            ("Can we start with the audit?", "Yes. The £999 operations audit gives you a written plan before you commit to a deployment."),
        ],
        "related": [
            ("What can a managed AI employee do?", "/answers/what-can-a-managed-ai-employee-do/"),
            ("How the service works", "/how-it-works/"),
            ("Book a discovery call", "/book/?interest=fit"),
        ],
    },
]


HUB = {
    "title": "Answers to the questions buyers ask AI · Twinthos",
    "description": "Five direct answers about managed AI employees: definition, cost, data security, what the work includes and how long deployment takes.",
    "h1": "Answers to the questions buyers ask AI.",
    "lede": "Five direct answers about managed AI employees, written so a person and a search engine can both use them.",
}


def render_hub() -> str:
    url = f"{BASE}/answers/"
    items = [
        ("What is a managed AI employee?", "The definition, the word managed, and what the software must never be allowed to do.", "/answers/what-is-a-managed-ai-employee/"),
        ("How much does a managed AI employee cost?", "The £999 audit, the £3,500 full desk, defined desks from £1,000 a month and what changes the quote.", "/answers/how-much-does-a-managed-ai-employee-cost/"),
        ("Is a managed AI employee safe with company data?", "Least access, approval gates, activity records and the limits no provider should hide.", "/answers/is-a-managed-ai-employee-safe/"),
        ("What can a managed AI employee do?", "Five repeatable jobs that fit, the work that does not, and how to choose a safe first workflow.", "/answers/what-can-a-managed-ai-employee-do/"),
        ("How long does deployment take?", "The four stages, what slows a launch down and why the date comes after access is reviewed.", "/answers/how-long-does-it-take-to-deploy-a-managed-ai-employee/"),
    ]
    cards = "".join(
        f'<div class="answer-card"><p class="eyebrow">Answer {i:02d}</p><h2><a href="{href}">{esc(q)}</a></h2><p>{esc(d)}</p><p><a class="text-link" href="{href}">Read the answer</a></p></div>'
        for i, (q, d, href) in enumerate(items, 1)
    )
    graph = {
        "@context": "https://schema.org",
        "@graph": [
            ORG,
            WEBSITE,
            {
                "@type": "CollectionPage",
                "@id": f"{url}#webpage",
                "url": url,
                "name": HUB["title"],
                "description": HUB["description"],
                "inLanguage": "en-GB",
                "isPartOf": {"@id": f"{BASE}/#website"},
                "datePublished": UPDATED,
                "dateModified": UPDATED,
                "mainEntity": {
                    "@type": "ItemList",
                    "itemListElement": [
                        {"@type": "ListItem", "position": i, "url": f"{BASE}{href}", "name": q}
                        for i, (q, _, href) in enumerate(items, 1)
                    ],
                },
            },
            {
                "@type": "BreadcrumbList",
                "@id": f"{url}#breadcrumb",
                "itemListElement": [
                    {"@type": "ListItem", "position": 1, "name": "Twinthos", "item": f"{BASE}/"},
                    {"@type": "ListItem", "position": 2, "name": "Answers", "item": url},
                ],
            },
        ],
    }
    return f"""<!DOCTYPE html>
<html lang="en-GB" class="no-js">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(HUB["title"])}</title>
<meta name="description" content="{esc(HUB["description"])}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#05070B">
<meta name="color-scheme" content="dark">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Twinthos">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{esc(HUB["title"])}">
<meta property="og:description" content="{esc(HUB["description"])}">
<meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="/assets/fonts/InterTight-normal-400-700.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/tw.css?v=20261129k">
<script>if(location.protocol==='http:'&&location.hostname==='twinthos.com')location.replace('https://twinthos.com'+location.pathname+location.search+location.hash);document.documentElement.classList.replace('no-js','js')</script>
<script src="/assets/tw.js?v=20261129k" defer></script>
<script type="application/ld+json">{jsonld(graph)}</script>
</head>
<body class="pg-page">
<a class="skip" href="#main">Skip to content</a>
{NAV}
<main id="main">
<section class="phead"><div class="wrap"><p class="eyebrow">Twinthos Answers</p><h1 class="d2">{esc(HUB["h1"])}</h1><p class="lede">{esc(HUB["lede"])}</p></div></section>
<section class="psec"><div class="wrap"><div class="answer-grid">{cards}</div><div class="answer-cta"><p><strong>Bring one job to a 15-minute call.</strong> Twinthos will tell you whether it is worth doing, what access it needs and what the first version would not touch.</p><p><a class="btn btn-ink" href="/book/?interest=fit">Book a discovery call</a></p></div></div></section>
</main>
{FOOT}
</body>
</html>
"""


def write_css() -> None:
    path = ROOT / "assets" / "tw.css"
    text = path.read_text(encoding="utf-8")
    if "/* Answer pages:" not in text:
        path.write_text(text.rstrip() + "\n" + CSS + "\n", encoding="utf-8")


def update_footer() -> None:
    old = '<li><a href="/faq/">Questions</a></li>'
    new = old + '<li><a href="/answers/">Answers</a></li>'
    for path in ROOT.rglob("*.html"):
        if "answers" in path.parts:
            continue
        text = path.read_text(encoding="utf-8", errors="replace")
        if old in text and new not in text:
            path.write_text(text.replace(old, new), encoding="utf-8")


def update_sitemap() -> None:
    path = ROOT / "sitemap.xml"
    text = path.read_text(encoding="utf-8")
    urls = [f"{BASE}/answers/"] + [f"{BASE}/answers/{p['slug']}/" for p in PAGES]
    for url in urls:
        if f"<loc>{url}</loc>" in text:
            continue
        text = text.replace("</urlset>", f"<url><loc>{url}</loc><lastmod>{UPDATED}</lastmod></url>\n</urlset>")
    path.write_text(text, encoding="utf-8")


def update_llms() -> None:
    path = ROOT / "llms.txt"
    text = path.read_text(encoding="utf-8")
    block = "\n## Buyer answers\n- Answers index: https://twinthos.com/answers/\n"
    for p in PAGES:
        block += f"- {p['h1']}: https://twinthos.com/answers/{p['slug']}/\n"
    if "## Buyer answers" not in text:
        text = text.replace("## Publication\n", block + "\n## Publication\n")
    text = text.replace("Updated: 2026-11-11.", f"Updated: {UPDATED}.")
    path.write_text(text, encoding="utf-8")


def update_catalog() -> None:
    path = ROOT / "ai-catalog.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    data["officialAnswers"] = f"{BASE}/answers/"
    data["answerPages"] = [
        {"question": p["h1"], "url": f"{BASE}/answers/{p['slug']}/", "shortAnswer": p["short"]}
        for p in PAGES
    ]
    data["updated"] = UPDATED
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main() -> None:
    for p in PAGES:
        out = ROOT / "answers" / str(p["slug"]) / "index.html"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(render_page(p), encoding="utf-8")
    hub = ROOT / "answers" / "index.html"
    hub.write_text(render_hub(), encoding="utf-8")
    write_css()
    update_footer()
    update_sitemap()
    update_llms()
    update_catalog()
    print(f"wrote {len(PAGES)} answer pages and 1 hub")


if __name__ == "__main__":
    main()
