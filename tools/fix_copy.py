#!/usr/bin/env python3
"""Audit copy fixes for live notes + service pages (new Operational Drag base).
Titles <=60 incl brand, descriptions 140-175. Idempotent."""
import re
import sys
from pathlib import Path

BRAND = " · Twinthos Notes"

TITLES = {
    "notes/19-unsanctioned-actions": "19 unsanctioned actions in 122 agent runs",
    "notes/80000-requests-in-90-minutes": "80,000 requests: what two pentests missed",
    "notes/ai-agents-2027-security": "AI agents in 2027: ownership is the risk",
    "notes/atm-and-bank-tellers": "ATMs and bank tellers: what AI does next",
    "notes/digital-employee-cost": "What an AI employee should cost",
    "notes/digital-employee-vs-chatbot": "AI employee vs chatbot: responsibility",
    "notes/half-of-uk-firms-do-not-monitor-ai": "72% use AI. Half don't monitor it",
    "notes/intro-to-ai": "AI without the fog: what, cost, ownership",
    "notes/questions-to-ask-managed-ai-agent": "Ask this before an AI agent touches data",
    "notes/small-businesses-already-hired-ai": "The first job to hand an AI agent",
    "notes/super-intelligence-si": "Superintelligence is not a deployment plan",
    "notes/the-2-dollar-ai-that-answers-the-phone": "The £2 phone AI and its real cost",
    "notes/two-million-prompts": "2m prompts, 3 breaches, nobody knew",
    "notes/why-ai-automations-fail": "Why AI agents fail after a perfect demo",
}

DESCS = {
    "notes/atm-and-bank-tellers": "ATMs did not delete bank tellers, they moved them. Why that analogy tempts AI buyers, what it really explains about staffing and where it fails as a forecast.",
    "notes/cost-of-an-ai-employee": "Model tokens are one line in a budget. What a managed AI employee really costs: staff time, integration, monitoring and escalation behind the monthly fee, laid out plainly.",
    "notes/digital-employee-cost": "A worked way to compare a managed AI employee against in-house and agency builds, with honest numbers and no invented savings on either side of the ledger.",
    "notes/intro-to-ai": "What AI is, what it costs and who owns it, without the fog: a practical vocabulary for UK business owners deciding what belongs in their operation.",
    "notes/questions-to-ask-managed-ai-agent": "The questions that turn an impressive AI demonstration into a reviewable deployment: data access, permissions, failure handling, evidence, and who answers when it is wrong.",
    "notes/small-businesses-already-hired-ai": "Small firms are already handing real work to AI. The first job worth delegating, what it costs, and how to start with one workflow instead of a transformation.",
    "notes/super-intelligence-si": "Future capability is a different question from what your system can safely do today. Why superintelligence debates do not decide Tuesday's deployment, and who owns that call.",
    "notes/the-2-dollar-ai-that-answers-the-phone": "A £2 headline rate does not describe a complete telephone workflow. Handover, call volume and setup, with the real numbers behind the phone-AI rate card.",
    "notes/what-an-ai-agent-actually-does": "Beyond the chatbot: how an AI agent moves from request to tool action to checked result, and why that loop, not the model name, decides what you can safely delegate.",
    "pricing": "How Twinthos charges: a £999 operations audit, priced individual jobs and managed desks from £999 to £3,500 a month. What each includes and what needs separate scoping.",
    "privacy": "Privacy notice for twinthos.com: what information Twinthos collects, why it is collected, how long it is kept, who it is shared with and how to exercise your rights.",
}


def sub_title(html, title):
    return re.sub(r"<title>[^<]*</title>", lambda m: f"<title>{title}</title>",
                  html, count=1, flags=re.S)


def main():
    for slug, claim in TITLES.items():
        title = claim + BRAND
        assert len(title) <= 60, f"{title} = {len(title)}"
        f = Path(slug) / "index.html"
        html = f.read_text(encoding="utf-8")
        if f"<title>{title}</title>" in html:
            continue
        new = sub_title(html, title)
        if new == html:
            sys.exit(f"MISS title {f}")
        f.write_text(new)
        print(f"title {len(title)} {slug}")
    for slug, desc in DESCS.items():
        f = Path(slug) / "index.html"
        html = f.read_text(encoding="utf-8")
        if f'content="{desc}"' in html:
            continue
        new, n = re.subn(r'<meta name="description" content="[^"]*"',
                         lambda m: f'<meta name="description" content="{desc}"',
                         html, count=1)
        if n != 1:
            sys.exit(f"MISS desc {f}")
        f.write_text(new)
        print(f"desc  {len(desc)} {slug}")
    print("copy fixes done")


if __name__ == "__main__":
    main()
