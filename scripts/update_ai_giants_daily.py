#!/usr/bin/env python3
"""
Daily AI Giants Pulse Updater (08:00 TST)
Fetches fresh daily headlines via Google News RSS for 14 core AI giants
across 3 strategic tiers and saves to data/ai-giants-daily.json.
Uses Python standard library only.
"""
import datetime
import json
import os
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_PATH = os.path.join(ROOT_DIR, "data", "ai-giants-daily.json")

CATEGORIES = [
    {
        "id": "hardware",
        "title_zh": "1. 算力硬體與半導體基礎設施",
        "title_en": "1. Compute Hardware & Semiconductors",
        "tab_zh": "1. 算力硬體",
        "tab_en": "1. Hardware",
        "desc_zh": "掌握 AI 訓練與推論的底層算力，是整體產業資本支出的核心受惠者。",
        "desc_en": "Controls foundational AI training & inference compute—core beneficiaries of global AI CapEx.",
        "giants": [
            {
                "id": "nvidia",
                "name_zh": "輝達 (NVIDIA)",
                "name_en": "NVIDIA",
                "ticker": "NVDA",
                "query": "NVIDIA AI GPU datacenter",
                "thesis_zh": "透過 GPU 與 CUDA 軟體生態系主導全球 AI 資料中心算力，是硬體端最具主導地位的企業。",
                "thesis_en": "Dominates global AI data center compute via GPUs and the CUDA software ecosystem.",
                "fallback_zh": "持續擴大 Blackwell / Rubin AI 伺服器部署與 CUDA 企業推論生態。",
                "fallback_en": "Expanding next-gen AI data center GPU deployments and CUDA inference ecosystem.",
                "fallback_url": "https://nvidianews.nvidia.com/"
            },
            {
                "id": "tsmc",
                "name_zh": "台積電 (TSMC)",
                "name_en": "TSMC",
                "ticker": "TSM",
                "query": "TSMC 2nm AI chip foundry",
                "thesis_zh": "全球先進製程晶圓代工核心，無論晶片設計由誰勝出，高階 AI 晶片（含 2 奈米等前沿製程）皆高度依賴其製造。",
                "thesis_en": "Global foundry backbone for leading-edge AI silicon (including 2nm) regardless of chip designer.",
                "fallback_zh": "2 奈米前沿製程與 CoWoS 先進封裝產能持續滿載，支撐全球 AI 晶片出貨。",
                "fallback_en": "2nm leading-edge nodes and CoWoS advanced packaging remain key bottlenecks for global AI chips.",
                "fallback_url": "https://pr.tsmc.com/"
            },
            {
                "id": "broadcom",
                "name_zh": "博通 (Broadcom)",
                "name_en": "Broadcom",
                "ticker": "AVGO",
                "query": "Broadcom custom AI ASIC networking",
                "thesis_zh": "主導客製化 AI 晶片（ASIC）與高速網路晶片，深度綁定超大規模雲端客戶。",
                "thesis_en": "Leads custom AI silicon (ASICs) and high-speed data center networking for hyperscalers.",
                "fallback_zh": "客製化 AI ASIC 與高速乙太網交換晶片需求強勁，加速雲端大廠自研晶片落地。",
                "fallback_en": "Custom AI ASICs and high-speed Ethernet fabrics accelerate hyperscaler silicon roadmaps.",
                "fallback_url": "https://www.broadcom.com/company/news"
            },
            {
                "id": "amd",
                "name_zh": "超微 (AMD)",
                "name_en": "AMD",
                "ticker": "AMD",
                "query": "AMD Instinct AI Helios accelerator",
                "thesis_zh": "以 Instinct 加速器與 Helios 平台作為雲端大廠的第二算力選擇，持續拓展資料中心市佔。",
                "thesis_en": "Provides the leading second-source AI compute alternative via Instinct accelerators and Helios.",
                "fallback_zh": "Instinct AI 加速器與 Helios 機櫃平台持續推進 ROCm 開放生態與雲端採用。",
                "fallback_en": "Instinct AI accelerators and Helios rack-scale platform expand ROCm cloud adoption.",
                "fallback_url": "https://ir.amd.com/news-events/press-releases"
            },
            {
                "id": "asml",
                "name_zh": "艾司摩爾 (ASML)",
                "name_en": "ASML",
                "ticker": "ASML",
                "query": "ASML High-NA EUV lithography AI",
                "thesis_zh": "掌握先進製程所需的關鍵微影設備，屬於半導體產業最上游的設備巨頭。",
                "thesis_en": "Upstream lithography monopoly supplying critical EUV / High-NA EUV systems for leading-edge nodes.",
                "fallback_zh": "High-NA EUV 微影機台交付推進，為次世代 2 奈米與埃米級 AI 晶片鋪路。",
                "fallback_en": "High-NA EUV lithography deliveries pave the way for sub-2nm next-generation AI silicon.",
                "fallback_url": "https://www.asml.com/en/news/press-releases"
            }
        ]
    },
    {
        "id": "cloud",
        "title_zh": "2. 雲端平台與全棧科技巨頭",
        "title_en": "2. Cloud Platforms & Full-Stack Giants",
        "tab_zh": "2. 雲端全棧",
        "tab_en": "2. Cloud & Stack",
        "desc_zh": "具備龐大資金與既有生態系，投入巨額資本支出建置資料中心並整合 AI 至雲端軟體。",
        "desc_en": "Hyperscalers investing massive CapEx into AI data centers and embedding AI across cloud & software.",
        "giants": [
            {
                "id": "microsoft",
                "name_zh": "微軟 (Microsoft)",
                "name_en": "Microsoft",
                "ticker": "MSFT",
                "query": "Microsoft Azure Copilot AI",
                "thesis_zh": "以 Azure 雲端與企業級 Copilot 生態為核心，在企業端軟體與雲端訂閱具備穩定現金流與高黏著度。",
                "thesis_en": "Anchors enterprise AI via Azure Cloud and Copilot subscriptions with high retention and cash flow.",
                "fallback_zh": "Azure AI 基礎設施與企業級 Copilot Agent 訂閱滲透率穩步提升。",
                "fallback_en": "Azure AI infrastructure and enterprise Copilot Agent adoption continue steady growth.",
                "fallback_url": "https://news.microsoft.com/"
            },
            {
                "id": "alphabet",
                "name_zh": "Alphabet (Google)",
                "name_en": "Alphabet (Google)",
                "ticker": "GOOGL",
                "query": "Google Gemini TPU Cloud AI",
                "thesis_zh": "具備從自研 TPU 晶片、Google Cloud 到 Gemini 模型的「全棧式」佈局，並深度整合至搜尋與廣告業務。",
                "thesis_en": "Full-stack AI leader from custom TPUs and Google Cloud to Gemini models across Search and Ads.",
                "fallback_zh": "Gemini 模型與自研 TPU 協同優化，持續深化搜尋、Workspace 與 Google Cloud AI 應用。",
                "fallback_en": "Gemini models and custom TPUs deepen AI integration across Search, Workspace, and Cloud.",
                "fallback_url": "https://blog.google/technology/ai/"
            },
            {
                "id": "amazon",
                "name_zh": "亞馬遜 (Amazon)",
                "name_en": "Amazon",
                "ticker": "AMZN",
                "query": "Amazon AWS Bedrock Trainium AI",
                "thesis_zh": "透過 AWS 雲端、Bedrock 平台及自研晶片（Trainium、Inferentia）鞏固企業市佔，並導入廣告與物流自動化。",
                "thesis_en": "Secures enterprise cloud share with AWS, Bedrock, and Trainium/Inferentia silicon plus logistics AI.",
                "fallback_zh": "AWS Bedrock 多模型服務與 Trainium 自研晶片集群持續降低企業推論成本。",
                "fallback_en": "AWS Bedrock multi-model hub and Trainium clusters drive down enterprise AI inference costs.",
                "fallback_url": "https://www.aboutamazon.com/news"
            },
            {
                "id": "meta",
                "name_zh": "Meta",
                "name_en": "Meta",
                "ticker": "META",
                "query": "Meta Llama AI open source",
                "thesis_zh": "以開源大模型（Llama 系列）建立開發者生態，並將 AI 全面導入社群推薦與廣告精準投放。",
                "thesis_en": "Builds open-weight developer leadership with Llama while supercharging social discovery & ad targeting.",
                "fallback_zh": "Llama 開源生態持續擴張，AI 推薦引擎顯著提升社群互動與廣告轉換效益。",
                "fallback_en": "Llama open-source ecosystem expands alongside AI-driven ad conversion gains.",
                "fallback_url": "https://ai.meta.com/blog/"
            },
            {
                "id": "apple",
                "name_zh": "蘋果 (Apple)",
                "name_en": "Apple",
                "ticker": "AAPL",
                "query": "Apple Intelligence AI device",
                "thesis_zh": "以「Apple Intelligence」切入，主打裝置端與雲端結合的雙架構，強調隱私與終端硬體換機生態。",
                "thesis_en": "Advances hybrid on-device + Private Cloud Compute via Apple Intelligence, emphasizing privacy & hardware upgrades.",
                "fallback_zh": "Apple Intelligence 持續強化裝置端隱私運算與跨裝置個人化體驗。",
                "fallback_en": "Apple Intelligence expands privacy-first on-device and Private Cloud Compute experiences.",
                "fallback_url": "https://www.apple.com/newsroom/"
            },
            {
                "id": "oracle",
                "name_zh": "甲骨文 (Oracle)",
                "name_en": "Oracle",
                "ticker": "ORCL",
                "query": "Oracle OCI AI data center cloud",
                "thesis_zh": "在大型 AI 資料中心算力基礎設施與企業資料庫雲端領域扮演重要角色。",
                "thesis_en": "Key builder of mega-scale AI data center clusters (OCI) and enterprise database cloud services.",
                "fallback_zh": "OCI 超大型 AI 算力資料中心與多雲資料庫合作持續擴張。",
                "fallback_en": "OCI mega-scale AI clusters and multicloud database partnerships continue rapid expansion.",
                "fallback_url": "https://www.oracle.com/news/"
            }
        ]
    },
    {
        "id": "frontier",
        "title_zh": "3. 前沿模型與實體 AI 巨頭",
        "title_en": "3. Frontier Models & Embodied AI",
        "tab_zh": "3. 前沿與實體 AI",
        "tab_en": "3. Frontier & Embodied",
        "desc_zh": "引領前沿通用模型與實體世界機器人／自駕落地的指標性創新巨頭。",
        "desc_en": "Defining frontier foundation models and bringing AI into the physical world via robotics & autonomy.",
        "giants": [
            {
                "id": "anthropic",
                "name_zh": "Anthropic",
                "name_en": "Anthropic",
                "ticker": "ANTH",
                "query": "Anthropic Claude AI",
                "thesis_zh": "以 Claude 系列模型為核心，並於 2026 年 11 月完成創紀錄的超級 IPO，成為公開市場上重量級的純 AI 巨頭。",
                "thesis_en": "Creator of Claude models; completed a record mega-IPO in Nov 2026 as a flagship public pure-play AI giant.",
                "fallback_zh": "繼 2026 年 11 月創紀錄超級 IPO 後，Claude 企業編程與安全代理生態持續加速擴張。",
                "fallback_en": "Following its record Nov 2026 IPO, Claude enterprise coding and agent ecosystems expand rapidly.",
                "fallback_url": "https://www.anthropic.com/news"
            },
            {
                "id": "openai",
                "name_zh": "OpenAI",
                "name_en": "OpenAI",
                "ticker": "Private",
                "query": "OpenAI ChatGPT model AI",
                "thesis_zh": "生成式 AI 浪潮的指標性模型開發商，持續在消費端與企業端大模型應用佔據核心位置。",
                "thesis_en": "Flagship generative AI pioneer holding core leadership across consumer and enterprise model applications.",
                "fallback_zh": "持續推進新一代推理模型、企業級代理平台與全球算力基建合作。",
                "fallback_en": "Advancing next-gen reasoning models, enterprise agent workflows, and global compute infrastructure.",
                "fallback_url": "https://openai.com/news/"
            },
            {
                "id": "tesla",
                "name_zh": "特斯拉 (Tesla)",
                "name_en": "Tesla",
                "ticker": "TSLA",
                "query": "Tesla FSD Robotaxi Optimus AI",
                "thesis_zh": "將 AI 延伸至實體世界，以自動駕駛（FSD、Robotaxi）、Dojo 晶片與人形機器人（Optimus）為核心方向。",
                "thesis_en": "Extends AI into the physical world via FSD autonomy, Robotaxi, Dojo silicon, and Optimus humanoid robots.",
                "fallback_zh": "持續推進端對端 FSD 自動駕駛、Robotaxi 營運測試與 Optimus 人形機器人量產進度。",
                "fallback_en": "Advancing end-to-end FSD autonomy, Robotaxi fleet rollout, and Optimus humanoid robotics.",
                "fallback_url": "https://www.tesla.com/blog"
            }
        ]
    }
]


def fetch_rss_headline(query, lang="en"):
    """Fetch top recent headline from Google News RSS for a query."""
    try:
        q = urllib.parse.quote(f"{query} when:7d")
        if lang == "zh":
            url = f"https://news.google.com/rss/search?q={q}&hl=zh-TW&gl=TW&ceid=TW:zh-Hant"
        else:
            url = f"https://news.google.com/rss/search?q={q}&hl=en-US&gl=US&ceid=US:en"
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (compatible; MyronAIBot/1.0)"})
        with urllib.request.urlopen(req, timeout=8) as resp:
            xml_bytes = resp.read()
        root = ET.fromstring(xml_bytes)
        item = root.find("./channel/item")
        if item is not None:
            title = (item.findtext("title") or "").strip()
            link = (item.findtext("link") or "").strip()
            source = (item.findtext("source") or "").strip()
            # Clean trailing " - SourceName" from Google News titles
            if source and title.endswith(f" - {source}"):
                title = title[: -(len(source) + 3)].strip()
            if title:
                return {"title": title, "url": link, "source": source}
    except Exception:
        pass
    return None


def main():
    tz_tst = datetime.timezone(datetime.timedelta(hours=8))
    now_tst = datetime.datetime.now(tz_tst)
    date_str = now_tst.strftime("%Y-%m-%d")

    output = {
        "updated_date": date_str,
        "updated_label": f"{date_str} · 08:00 TST",
        "categories": []
    }

    for cat in CATEGORIES:
        cat_out = {
            "id": cat["id"],
            "title_zh": cat["title_zh"],
            "title_en": cat["title_en"],
            "tab_zh": cat["tab_zh"],
            "tab_en": cat["tab_en"],
            "desc_zh": cat["desc_zh"],
            "desc_en": cat["desc_en"],
            "giants": []
        }
        for g in cat["giants"]:
            en_news = fetch_rss_headline(g["query"], lang="en")
            zh_news = fetch_rss_headline(g["name_zh"].split("(")[0].strip() + " AI", lang="zh")

            cat_out["giants"].append({
                "id": g["id"],
                "name_zh": g["name_zh"],
                "name_en": g["name_en"],
                "ticker": g["ticker"],
                "thesis_zh": g["thesis_zh"],
                "thesis_en": g["thesis_en"],
                "daily_zh": zh_news["title"] if zh_news else (en_news["title"] if en_news else g["fallback_zh"]),
                "daily_en": en_news["title"] if en_news else g["fallback_en"],
                "source": (zh_news["source"] if zh_news else "") or (en_news["source"] if en_news else "Official"),
                "url": (zh_news["url"] if zh_news else "") or (en_news["url"] if en_news else g["fallback_url"])
            })
        output["categories"].append(cat_out)

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)
    print(f"Updated {OUT_PATH} for {date_str} ({sum(len(c['giants']) for c in output['categories'])} giants)")


if __name__ == "__main__":
    main()
