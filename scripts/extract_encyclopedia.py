#!/usr/bin/env python3
"""
Extract the full Poultry Diseases Encyclopedia from hot-nilepdf (1).docx
into structured JSON chapters, merged RTL tables, optimized WebP images,
a manifest, and a full-text Arabic/English search index.
"""
from __future__ import annotations

import hashlib
import io
import json
import os
import re
import shutil
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from typing import Any

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DOCX_PATH = ROOT / "_sources" / "hot-nilepdf (1).docx"
PUBLIC_DIR = ROOT / "public"
DATA_DIR = PUBLIC_DIR / "data"
CHAPTERS_DIR = DATA_DIR / "chapters"
IMAGES_DIR = PUBLIC_DIR / "images"

W_NS = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"
A_NS = "{http://schemas.openxmlformats.org/drawingml/2006/main}"
R_NS = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}"
NS = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}

# Pure UI noise lines injected by ChatGPT PDF export (zero scientific content)
NOISE_EXACT = {
    "اكتشف المزيد بدافع فضولك",
    "امسح الرمز لتنزيل تطبيق ChatGPT",
    "أنت",
    "ChatGPT",
    "كمل",
    "باقي قد ايه",
}
NOISE_RE = re.compile(
    r"^(Worked for \d+s|كمل\s*Worked for \d+s|https://chatgpt\.com/\S+|\d+/\d+)$"
)

# Normalize Arabic for search indexing
AR_DIACRITICS = re.compile(r"[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]")


def normalize_for_search(text: str) -> str:
    t = AR_DIACRITICS.sub("", text)
    t = re.sub(r"[إأآٱ]", "ا", t)
    t = t.replace("ى", "ي").replace("ؤ", "و").replace("ئ", "ي").replace("ة", "ه")
    t = re.sub(r"\s+", " ", t).strip().lower()
    return t


def clean_text(text: str) -> str:
    if not text:
        return ""
    # Replace non-breaking spaces and control chars
    t = text.replace("\xa0", " ").replace("\u200f", "").replace("\u200e", "").replace("\ufeff", "")
    # Collapse excessive spaces
    t = re.sub(r"[ \t]+", " ", t).strip()
    # Fix PDF-to-DOCX tanween artifacts: e.g. "أولا:ً" -> "أولاً:" and "غالبا ً" -> "غالباً"
    t = re.sub(r":\s*ً", "ً:", t)
    t = re.sub(r"\s+([ًٌٍَُِّْ])", r"\1", t)
    # Fix flipped English parentheses produced by RTL PDF extraction: ")Viral diseases(" -> "(Viral diseases)"
    t = re.sub(r"\)([A-Za-z][A-Za-z0-9\s\-,/\.'&:–—+]*[A-Za-z0-9\.%])\(", r"(\1)", t)
    # Fix single-word flipped parens like ")IB(" or ")AE(" or ")E. coli("
    t = re.sub(r"\)([A-Za-z0-9][A-Za-z0-9\-\./\s]{0,30})\(", r"(\1)", t)
    # Clean stray space before punctuation
    t = re.sub(r"\s+([،؛؟.!:])", r"\1", t)
    # Collapse multiple spaces again
    t = re.sub(r"\s{2,}", " ", t).strip()
    return t


def is_noise_text(raw: str) -> bool:
    t = raw.strip()
    if not t:
        return True
    if t in NOISE_EXACT:
        return True
    if NOISE_RE.match(t):
        return True
    return False


def get_para_text(p_el: ET.Element) -> str:
    parts: list[str] = []
    for node in p_el.iter():
        if node.tag == f"{W_NS}t" and node.text:
            parts.append(node.text)
        elif node.tag == f"{W_NS}tab":
            parts.append(" ")
        elif node.tag == f"{W_NS}br":
            parts.append("\n")
    return "".join(parts)


def get_para_style(p_el: ET.Element) -> str:
    pPr = p_el.find("w:pPr", NS)
    if pPr is None:
        return ""
    ps = pPr.find("w:pStyle", NS)
    if ps is None:
        return ""
    return ps.attrib.get(f"{W_NS}val", "")


def has_numbering(p_el: ET.Element) -> tuple[bool, int]:
    pPr = p_el.find("w:pPr", NS)
    if pPr is None:
        return False, 0
    numPr = pPr.find("w:numPr", NS)
    if numPr is None:
        return False, 0
    ilvl_el = numPr.find("w:ilvl", NS)
    lvl = int(ilvl_el.attrib.get(f"{W_NS}val", "0")) if ilvl_el is not None else 0
    return True, lvl


def extract_table(tbl_el: ET.Element) -> list[list[str]]:
    rows: list[list[str]] = []
    for tr in tbl_el.findall("w:tr", NS):
        row: list[str] = []
        for tc in tr.findall("w:tc", NS):
            cell_paras = []
            for p in tc.findall("w:p", NS):
                pt = clean_text(get_para_text(p))
                if pt and not is_noise_text(pt):
                    cell_paras.append(pt)
            cell_text = " / ".join(cell_paras) if cell_paras else ""
            # Respect horizontal gridSpan
            tcPr = tc.find("w:tcPr", NS)
            span = 1
            if tcPr is not None:
                gs = tcPr.find("w:gridSpan", NS)
                if gs is not None:
                    try:
                        span = max(1, int(gs.attrib.get(f"{W_NS}val", "1")))
                    except ValueError:
                        span = 1
            row.append(cell_text)
            for _ in range(span - 1):
                row.append("")
        if any(c.strip() for c in row):
            rows.append(row)
    return rows


def normalize_table_cols(rows: list[list[str]]) -> list[list[str]]:
    if not rows:
        return []
    max_cols = max(len(r) for r in rows)
    return [r + [""] * (max_cols - len(r)) for r in rows]


def parse_caption_near(prev_heading: str, prev_text: str, next_text: str, chapter_title: str) -> str:
    # Build a meaningful scientific caption from surrounding context
    for candidate in (next_text, prev_text):
        if candidate and 4 <= len(candidate) <= 130 and not candidate.startswith(("http", "ملاحظة:")):
            if any(k in candidate for k in ("صورة", "شكل", "مثال", "تشريح", "إصابة", "أعراض", "آفة", "لقاح", "جدول")):
                return candidate
    if prev_heading and len(prev_heading) <= 95:
        return f"صورة توضيحية: {prev_heading}"
    return f"صورة علمية من فصل: {chapter_title}"


# Exact chapter map derived from hot-nilepdf (1).docx Heading2/Heading3 structure
# Tuple: (start_idx, part_id, slug, title_ar, title_en, category, short_desc)
CHAPTER_DEFS: list[tuple[int, str, str, str, str, str, str]] = [
    # الباب الأول: المدخل العام واللقاحات والمناعة
    (12, "intro", "course-system-overview", "نظام الكورس والتقسيم السريع للأمراض", "Course Overview & Quick Classification", "core",
     "منهجية الموسوعة وتقسيم أمراض الدواجن حسب الجهاز المصاب والمسبب المرضي في جدول مرجعي سريع."),
    (52, "intro", "vaccines-immunity-withdrawal", "مقدمة اللقاحات والمناعة وفترة السحب", "Vaccines, Immunity & Withdrawal Period", "vaccine",
     "أنواع المناعة واللقاحات وطرق إعطائها، المناعة الأمية، اللقاحات التي لا تُخلط معاً، وقواعد فترة السحب."),

    # الباب الثاني: أمراض الجهاز التنفسي
    (235, "respiratory", "respiratory-intro", "مدخل أمراض الجهاز التنفسي", "Respiratory System Diseases Overview", "core",
     "نظرة عامة على أمراض الجهاز التنفسي وتصنيفها الفيروسي والبكتيري والفطري."),
    (255, "respiratory", "newcastle-disease", "مرض النيوكاسل", "Newcastle Disease (ND)", "viral",
     "الأعراض السريرية والعصبية والتنفسية والتشريحية للنيوكاسل، الأعمار الأكثر عرضة، وأنواع ولقاحات المرض."),
    (650, "respiratory", "infectious-bronchitis", "التهاب الشعب الهوائية المعدي (IB)", "Infectious Bronchitis (IB)", "viral",
     "دراسة شاملة لفيروس IB التنفسي والكلوي والتناسلي، اللقاحات والعترات، ومقارنته بمرض النيوكاسل."),
    (1048, "respiratory", "infectious-laryngotracheitis", "التهاب الحنجرة والقصبة الهوائية المعدي (ILT)", "Infectious Laryngotracheitis (ILT)", "viral",
     "أعراض ILT التنفسية والآفات التشريحية واللقاحات، مع مقارنة تفصيلية بين النيوكاسل وIB وILT."),
    (1306, "respiratory", "avian-influenza", "إنفلونزا الطيور", "Avian Influenza (AI)", "viral",
     "ضراوة الفيروس والأعراض السريرية والمزرعية والتشريحية ولقاحات إنفلونزا الطيور."),
    (1591, "respiratory", "turkey-rhinotracheitis", "التهاب الأنف والرغامى (TRT / SHS)", "Turkey Rhinotracheitis (TRT)", "viral",
     "فيروس التهاب الأنف والرغامى في الديك الرومي ومتلازمة الرأس المنتفخ في الدجاج."),
    (1748, "respiratory", "mycoplasma-respiratory", "الميكوبلازما (CRD / MG / MS)", "Mycoplasma Infections", "bacterial",
     "المرض التنفسي المزمن في الدواجن، الأعراض والآفات التشريحية والعلاج واللقاحات."),
    (1973, "respiratory", "infectious-coryza", "الكوريزا المعدية", "Infectious Coryza", "bacterial",
     "تورم الوجه والجيوب الأنفية والإفرازات، التشخيص المزرعي والتشريحي واللقاحات."),
    (2146, "respiratory", "colibacillosis-respiratory", "الكوليباكتيريوز التنفسي", "Colibacillosis", "bacterial",
     "عدوى الإشريكية القولونية في الجهاز التنفسي والأكياس الهوائية والتهاب التامور والكبد."),
    (2362, "respiratory", "fowl-cholera", "كوليرا الطيور", "Fowl Cholera", "bacterial",
     "الصورة الحادة والمزمنة لمرض كوليرا الطيور، الآفات التشريحية واللقاحات وفترة السحب."),
    (2585, "respiratory", "bordetellosis", "البورديتيلا", "Bordetellosis", "bacterial",
     "عدوى البورديتيلا في الجهاز التنفسي العلوي، الأعراض والتشخيص والعلاج."),
    (2744, "respiratory", "aspergillosis", "الأسبرجيلوس (التهاب الرئة الفطري)", "Aspergillosis", "fungal",
     "عدوى الفطريات في الرئة والأكياس الهوائية (الالتهاب الرئوي الفطري)، الأعراض والعلامات التشريحية."),
    (2942, "respiratory", "candidiasis-respiratory", "داء المبيضات", "Candidiasis", "fungal",
     "عدوى الكانديدا الفطرية في الجهاز التنفسي والهضمي العلوي وأهم علاماتها التشريحية."),
    (3003, "respiratory", "respiratory-summary-vaccines", "المقارنة الشاملة وجدول لقاحات الجهاز التنفسي", "Respiratory Comparison & Vaccines Table", "comparison",
     "جداول المقارنة الشاملة بين جميع أمراض الجهاز التنفسي، جدول اللقاحات، الأعمار، وفترة السحب."),

    # الباب الثالث: أمراض الجهاز الهضمي
    (3183, "digestive", "digestive-intro", "مدخل وتشريح الجهاز الهضمي", "Digestive System Overview", "core",
     "نظرة تشريحية على مكونات الجهاز الهضمي في الدواجن والتقسيم العام لأمراضه."),
    (3216, "digestive", "gumboro-ibd", "مرض الجمبورو (IBD)", "Infectious Bursal Disease (Gumboro)", "viral",
     "تأثير الفيروس على غدة فابريشيوس والمناعة، الأعراض والآفات التشريحية وأنواع اللقاحات."),
    (3382, "digestive", "reovirus-infection", "مرض الريو في الدواجن", "Avian Reovirus Infection", "viral",
     "عدوى فيروس الريو وتأثيراته الهضمية والمفصلية والأعراض والتشخيص واللقاحات."),
    (3482, "digestive", "inclusion-body-hepatitis", "التهاب الكبد ذو الأجسام الاحتوائية (IBH)", "Inclusion Body Hepatitis (IBH)", "viral",
     "فيروس الأدينو وتأثيره على الكبد والكلى والأعراض التشريحية المميزة."),
    (3606, "digestive", "malabsorption-syndrome", "متلازمة سوء الامتصاص وتقزم الكتاكيت", "Malabsorption / Runting-Stunting Syndrome", "viral",
     "أسباب التقزم وسوء الهضم والامتصاص في الكتاكيت والعلامات المزرعية والتشريحية."),
    (3693, "digestive", "rotavirus-enteritis", "التهاب الأمعاء بالروتا فيروس", "Rotavirus Enteritis", "viral",
     "الإسهال الفيروسي والتهاب الأمعاء بفيروس الروتا في الصيصان والكتاكيت."),
    (3747, "digestive", "astrovirus-infection", "عدوى الأسترو فيروس", "Astrovirus Infection", "viral",
     "العدوى الفيروسية المعوية بالأسترو فيروس وتأثيرها على النمو والأمعاء."),
    (3809, "digestive", "salmonella-pullorum", "السالمونيلا والإسهال الأبيض العصوي", "Salmonella & Pullorum Disease", "bacterial",
     "مدخل الأمراض البكتيرية الهضمية وعدوى السالمونيلا والإسهال الأبيض العصوي (Pullorum)."),
    (3956, "digestive", "fowl-typhoid", "التيفود الطيري", "Fowl Typhoid", "bacterial",
     "أعراض وآفات التيفود الطيري (Salmonella Gallinarum) على الكبد والطحال والمبيض."),
    (4055, "digestive", "salmonella-paratyphoid", "عدوى السالمونيلا نظيرة التيفود", "Salmonella Paratyphoid", "bacterial",
     "العدوى البكتيرية بنظيرة التيفود والأهمية المرضية والصحية وطرق التعامل معها."),
    (4141, "digestive", "necrotic-enteritis", "التهاب الأمعاء النخري", "Necrotic Enteritis (NE)", "bacterial",
     "عدوى الكلوستريديا (Clostridium perfringens)، الغشاء الكاذب في الأمعاء والعلاج والوقاية."),
    (4283, "digestive", "ulcerative-enteritis", "التهاب الأمعاء التقرحي", "Ulcerative Enteritis (Quail Disease)", "bacterial",
     "تقرحات الأمعاء والآفات الكبدية المميزة وملخص الأمراض البكتيرية الهضمية."),
    (4370, "digestive", "ecoli-digestive", "الإشريكية القولونية الهضمية", "Digestive E. coli Infections", "bacterial",
     "الأعراض المعوية والتشريحية للإشريكية القولونية ودورها كعدوى أولية وثانوية."),
    (4511, "digestive", "campylobacter-infection", "عدوى الكامبيلوباكتر", "Campylobacter Infection", "bacterial",
     "العدوى البكتيرية بالكامبيلوباكتر والأعراض والآفات التشريحية والتأثيرات المصاحبة."),
    (4582, "digestive", "coccidiosis", "الكوكسيديا", "Coccidiosis", "parasitic",
     "دراسة موسّعة لأنواع الأيميريا حسب مكان الإصابة، التشخيص السريري والتشريحي، العلاج، اللقاحات وفترة السحب."),
    (4913, "digestive", "blackhead-histomoniasis", "مرض الرأس الأسود (الهيستومونياسس)", "Blackhead (Histomoniasis)", "parasitic",
     "آفات الأعورين والكبد الدائرية المميزة وطرق انتقال الطفيل والتعامل معه."),
    (5016, "digestive", "intestinal-helminthiasis", "الديدان المعوية", "Helminthiasis", "parasitic",
     "الديدان الإسطوانية والشريطية والأعورية في الدواجن وآثارها المرضية وعلاجها."),
    (5217, "digestive", "digestive-fungal-summary", "الأمراض الفطرية الهضمية وملخص الجهاز الهضمي", "Digestive Fungal Diseases & Summary", "fungal",
     "الفطريات المؤثرة على الجهاز الهضمي وملخص شامل لجميع أمراض الجهاز الهضمي."),

    # الباب الرابع: أمراض الجهاز العصبي
    (5320, "nervous", "nervous-newcastle", "المدخل العصبي ومرض النيوكاسل العصبي", "Nervous System & Newcastle Disease", "viral",
     "مدخل أمراض الجهاز العصبي مع تفصيل الصورة العصبية لمرض النيوكاسل."),
    (5465, "nervous", "mareks-disease", "مرض الماريك", "Marek's Disease", "viral",
     "الأعراض العصبية والأورام الحشوية والتهاب العصب الوركي واللقاحات، ومقارنة نيوكاسل ضد ماريك."),
    (5619, "nervous", "avian-encephalomyelitis", "التهاب الدماغ والنخاع الطيري (AE)", "Avian Encephalomyelitis (AE)", "viral",
     "الارتعاش الوبائي في الكتاكيت، الأعراض العصبية والتشريحية والتحصين."),
    (5714, "nervous", "west-nile-disease", "مرض غرب النيل", "West Nile Disease", "viral",
     "العدوى الفيروسية العصبية بغرب النيل وأعراضها وآفاتها المرضية."),
    (5772, "nervous", "nutritional-encephalomalacia", "تلين الدماغ الغذائي", "Nutritional Encephalomalacia", "noninfectious",
     "نقص فيتامين E وتأثيره على المخيخ، الأعراض العصبية والتشريحية."),
    (5854, "nervous", "curled-toe-paralysis", "شلل الأصابع الملتفة (نقص B2)", "Curled-Toe Paralysis", "noninfectious",
     "نقص الريبوفلافين ومقارنة أهم ثلاثة أسباب للرعشة والشلل في الكتاكيت."),
    (5915, "nervous", "vitamin-b1-b6-deficiency", "نقص فيتامين B1 وفيتامين B6", "Vitamin B1 & B6 Deficiencies", "noninfectious",
     "الأعراض العصبية لنقص الثيامين والبيريدوكسين ومقارنة فيتامينات B1 وB2 وB6 وE."),
    (6041, "nervous", "botulism", "التسمم الوشيقي (البوتيوليزم)", "Botulism", "noninfectious",
     "الشلل الرخو وتسمم ذيفان الكلوستريديا ومقارنة شاملة بين الأمراض العصبية."),
    (6183, "nervous", "spondylitis-spondylolisthesis", "التهاب المفاصل الفقري والانزلاق", "Spondylitis & Spondylolisthesis", "noninfectious",
     "آفات الفقرات الظهرية وانضغاط الحبل الشوكي المسبب للشلل الخلفي."),
    (6250, "nervous", "bacterial-encephalitis-salt-toxicity", "التهاب الدماغ البكتيري والتسمم بالملح", "Bacterial Encephalitis & Salt Toxicity", "bacterial",
     "العدوى البكتيرية للدماغ وحالات التسمم بالملح وأعراضها العصبية."),
    (6359, "nervous", "lead-poisoning-summary", "التسمم بالرصاص ومقارنة أسباب الشلل", "Lead Poisoning & Paralysis Comparison", "comparison",
     "التسمم بالرصاص وجدول مقارنة أسباب الشلل في الدواجن وخريطة الجهاز العصبي."),

    # الباب الخامس: أمراض الجهاز التناسلي وجودة البيض
    (6444, "reproductive", "reproductive-anatomy", "تشريح الجهاز التناسلي وتكوين البيضة", "Reproductive Anatomy & Egg Formation", "core",
     "تشريح الجهاز التناسلي للأنثى (المبيض وقناة البيض) والذكر ومراحل تكوين البيضة."),
    (6594, "reproductive", "reproductive-viral-diseases", "الأمراض الفيروسية للجهاز التناسلي", "Viral Reproductive Diseases (IB, EDS-76, AI)", "viral",
     "تأثير IB وEDS-76 وإنفلونزا الطيور والنيوكاسل والماريك على إنتاج البيض والقشرة، ومقارنة IB وEDS-76."),
    (6844, "reproductive", "reproductive-bacterial-diseases", "الأمراض البكتيرية للجهاز التناسلي", "Bacterial Reproductive Diseases", "bacterial",
     "التهاب قناة البيض، التهاب التجويف البطني بالمح، تكتل قناة البيض، الميكوبلازما والسالمونيلا التناسلية."),
    (7138, "reproductive", "reproductive-noninfectious", "الاضطرابات التناسلية غير المعدية", "Non-infectious Reproductive Disorders", "noninfectious",
     "احتباس البيض، تدلي قناة البيض، الوضع الداخلي، التهاب المجمع وVent Gleet."),
    (7348, "reproductive", "male-reproductive-diseases", "أمراض الجهاز التناسلي في الذكور", "Male Reproductive Disorders", "noninfectious",
     "التهاب الخصية، ضمور الخصيتين، وأسباب العقم في الديوك."),
    (7426, "reproductive", "egg-quality-disorders", "اضطرابات جودة البيض والمقارنات واللقاحات", "Egg Quality Disorders & Summary", "comparison",
     "البيض بدون قشرة أو رقيق القشرة أو المشوه وبقع الدم واللحم، الفروق واللقاحات وتصحيح Egg Yolk Peritonitis."),
]

PARTS = [
    {
        "id": "intro",
        "order": 1,
        "title": "المدخل العام واللقاحات والمناعة",
        "subtitle": "منهجية الموسوعة، التقسيم السريع، المناعة، التحصينات، وفترة السحب",
        "icon": "shield",
        "color": "#0F766E",
    },
    {
        "id": "respiratory",
        "order": 2,
        "title": "أمراض الجهاز التنفسي",
        "subtitle": "الأمراض الفيروسية والبكتيرية والفطرية والمقارنات وجداول اللقاحات",
        "icon": "wind",
        "color": "#0369A1",
    },
    {
        "id": "digestive",
        "order": 3,
        "title": "أمراض الجهاز الهضمي",
        "subtitle": "الأمراض الفيروسية والبكتيرية والطفيلية والفطرية وتشريح القناة الهضمية",
        "icon": "activity",
        "color": "#B45309",
    },
    {
        "id": "nervous",
        "order": 4,
        "title": "أمراض الجهاز العصبي",
        "subtitle": "الأمراض الفيروسية والبكتيرية والاضطرابات الغذائية والسموم وأسباب الشلل",
        "icon": "brain",
        "color": "#6D28D9",
    },
    {
        "id": "reproductive",
        "order": 5,
        "title": "أمراض الجهاز التناسلي وجودة البيض",
        "subtitle": "التشريح وتكوين البيضة، الأمراض المعدية وغير المعدية، وأمراض الذكور وجودة البيض",
        "icon": "egg",
        "color": "#BE123C",
    },
]


def save_optimized_image(raw_bytes: bytes, out_path: Path, is_png: bool) -> tuple[int, int, int]:
    im = Image.open(io.BytesIO(raw_bytes))
    orig_w, orig_h = im.size
    # Handle palette/alpha cleanly
    has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
    if has_alpha:
        im = im.convert("RGBA")
        # Composite onto crisp white background for medical diagrams/bottles
        bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
        bg.paste(im, mask=im.split()[-1])
        im = bg.convert("RGB")
    else:
        im = im.convert("RGB")

    max_dim = 1400
    if max(orig_w, orig_h) > max_dim:
        im.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)

    im.save(out_path, format="WEBP", quality=82, method=4)
    return im.size[0], im.size[1], out_path.stat().st_size


def main() -> None:
    if not DOCX_PATH.exists():
        raise FileNotFoundError(f"Source DOCX not found: {DOCX_PATH}")

    # Clean output dirs
    for d in (CHAPTERS_DIR, IMAGES_DIR):
        if d.exists():
            shutil.rmtree(d)
        d.mkdir(parents=True, exist_ok=True)

    print(f"Reading {DOCX_PATH} ...")
    with zipfile.ZipFile(DOCX_PATH) as z:
        rels_root = ET.fromstring(z.read("word/_rels/document.xml.rels"))
        rel_map: dict[str, str] = {}
        for rel in rels_root:
            rid = rel.attrib.get("Id")
            target = rel.attrib.get("Target", "")
            if rid and target:
                rel_map[rid] = f"word/{target.lstrip('/')}" if not target.startswith("word/") else target

        doc_root = ET.fromstring(z.read("word/document.xml"))
        body = doc_root.find("w:body", NS)
        if body is None:
            raise RuntimeError("Missing w:body in document.xml")

        # Deduplicate images by md5 & save optimized WebP
        md5_to_img: dict[str, dict[str, Any]] = {}
        zip_path_to_img: dict[str, dict[str, Any]] = {}
        img_counter = 0
        total_img_bytes = 0

        def ensure_image(zip_target: str) -> dict[str, Any] | None:
            nonlocal img_counter, total_img_bytes
            if zip_target in zip_path_to_img:
                return zip_path_to_img[zip_target]
            if zip_target not in z.namelist():
                return None
            raw = z.read(zip_target)
            digest = hashlib.md5(raw).hexdigest()
            if digest in md5_to_img:
                info = md5_to_img[digest]
                zip_path_to_img[zip_target] = info
                return info
            img_counter += 1
            filename = f"img-{img_counter:03d}.webp"
            out_path = IMAGES_DIR / filename
            w, h, fsize = save_optimized_image(raw, out_path, zip_target.lower().endswith(".png"))
            total_img_bytes += fsize
            info = {
                "id": f"img-{img_counter:03d}",
                "src": f"./images/{filename}",
                "width": w,
                "height": h,
                "size": fsize,
            }
            md5_to_img[digest] = info
            zip_path_to_img[zip_target] = info
            return info

        # Build chapter slices up to element 7538 (where actual scientific content ends)
        END_IDX = min(7538, len(body))
        chapter_ranges: list[tuple[int, int, tuple[int, str, str, str, str, str, str]]] = []
        for i, cdef in enumerate(CHAPTER_DEFS):
            start = cdef[0]
            end = CHAPTER_DEFS[i + 1][0] if i + 1 < len(CHAPTER_DEFS) else END_IDX
            chapter_ranges.append((start, end, cdef))

        raw_tables_total = 0
        merged_tables_total = 0
        total_chars = 0
        total_words = 0
        total_image_refs = 0
        total_blocks_all = 0
        search_index: list[dict[str, Any]] = []
        manifest_chapters: list[dict[str, Any]] = []

        for ch_order, (start_idx, end_idx, cdef) in enumerate(chapter_ranges, start=1):
            _, part_id, slug, title_ar, title_en, category, short_desc = cdef
            blocks: list[dict[str, Any]] = []
            toc: list[dict[str, str]] = []
            ch_images: list[dict[str, Any]] = []
            seen_ch_img_ids: set[str] = set()
            pending_table: dict[str, Any] | None = None
            pending_list: dict[str, Any] | None = None
            current_heading = title_ar
            last_para_text = ""
            sec_counter = 0
            para_counter = 0
            ch_table_count = 0

            def flush_list() -> None:
                nonlocal pending_list
                if pending_list and pending_list["items"]:
                    blocks.append(pending_list)
                pending_list = None

            def flush_table() -> None:
                nonlocal pending_table, ch_table_count, merged_tables_total
                if pending_table and pending_table["rows"]:
                    rows = normalize_table_cols(pending_table["rows"])
                    blocks.append({
                        "type": "table",
                        "id": pending_table["id"],
                        "headers": rows[0] if rows else [],
                        "rows": rows[1:] if len(rows) > 1 else [],
                    })
                    ch_table_count += 1
                    merged_tables_total += 1
                pending_table = None

            def find_next_text(from_i: int) -> str:
                for k in range(from_i + 1, min(end_idx, from_i + 5)):
                    el = body[k]
                    if el.tag.endswith("}p"):
                        txt = clean_text(get_para_text(el))
                        if txt and not is_noise_text(txt):
                            return txt
                return ""

            for el_idx in range(start_idx, end_idx):
                child = body[el_idx]
                tag = child.tag.split("}")[-1]

                if tag == "tbl":
                    flush_list()
                    raw_tables_total += 1
                    trows = extract_table(child)
                    if not trows:
                        continue
                    cols = max(len(r) for r in trows)
                    if pending_table is not None:
                        prev_cols = max(len(r) for r in pending_table["rows"])
                        if prev_cols == cols:
                            # Merge split table across page break!
                            # Skip duplicate header row if identical to previous header
                            if trows[0] == pending_table["rows"][0] and len(trows) > 1:
                                pending_table["rows"].extend(trows[1:])
                            else:
                                pending_table["rows"].extend(trows)
                            continue
                        else:
                            flush_table()
                    pending_table = {
                        "id": f"tbl-{slug}-{ch_table_count + 1}",
                        "rows": trows,
                    }
                    continue

                if tag != "p":
                    continue

                # Check for images inside this paragraph FIRST (even if text is noise!)
                p_blips = child.findall(f".//{A_NS}blip")
                raw_txt = get_para_text(child)
                txt = clean_text(raw_txt)

                # If paragraph is pure noise with NO images, skip silently (keeps pending_table intact for cross-page merging!)
                if is_noise_text(txt) and not p_blips:
                    continue

                # Process real paragraph text if present
                if txt and not is_noise_text(txt):
                    # A real non-noise paragraph breaks any pending split-table merge
                    flush_table()

                    style = get_para_style(child)
                    is_list, list_lvl = has_numbering(child)
                    # Detect heading styles cleanly
                    if style in ("Title", "Heading1", "Heading2", "Heading3", "Heading4"):
                        flush_list()
                        # Skip exact duplicate of chapter title at the very first line
                        if len(blocks) == 0 and style in ("Title", "Heading1", "Heading2"):
                            current_heading = txt
                            last_para_text = txt
                            if txt != title_ar and len(txt) > 3:
                                sec_counter += 1
                                sid = f"sec-{sec_counter}"
                                blocks.append({"type": "heading", "id": sid, "level": 2, "text": txt})
                                toc.append({"id": sid, "text": txt, "level": 2})
                        else:
                            level = 2 if style in ("Title", "Heading1", "Heading2") else (3 if style == "Heading3" else 4)
                            sec_counter += 1
                            sid = f"sec-{sec_counter}"
                            blocks.append({"type": "heading", "id": sid, "level": level, "text": txt})
                            if level <= 3 and len(txt) <= 110:
                                toc.append({"id": sid, "text": txt, "level": level})
                            current_heading = txt
                        last_para_text = txt
                    elif is_list or style == "ListParagraph":
                        if pending_list is None:
                            pending_list = {"type": "list", "ordered": False, "items": []}
                        pending_list["items"].append({"text": txt, "level": list_lvl})
                        last_para_text = txt
                    else:
                        flush_list()
                        para_counter += 1
                        pid = f"p-{para_counter}"
                        # Detect important scientific notes / corrections
                        is_callout = any(txt.startswith(prefix) for prefix in (
                            "ملاحظة:", "ملاحظة مهمة:", "تنبيه:", "تحذير:", "الخلاصة:", "تصحيح علمي", "قاعدة مهمة:"
                        ))
                        if is_callout:
                            blocks.append({"type": "callout", "id": pid, "text": txt})
                        else:
                            blocks.append({"type": "paragraph", "id": pid, "text": txt})
                        last_para_text = txt

                # Now append any embedded images from this paragraph in exact document order
                if p_blips:
                    flush_list()
                    # Note: if an image sits inside a noise boundary between two parts of a table, keep it right after flushing table so order is natural
                    # Actually check if next real element is a table of same column count before flushing!
                    nxt_txt = find_next_text(el_idx)
                    for blip in p_blips:
                        rid = blip.attrib.get(f"{R_NS}embed")
                        if not rid:
                            continue
                        zip_target = rel_map.get(rid)
                        if not zip_target:
                            continue
                        img_info = ensure_image(zip_target)
                        if not img_info:
                            continue
                        # Avoid duplicate image inside the exact same chapter if identical
                        if img_info["id"] in seen_ch_img_ids:
                            continue
                        seen_ch_img_ids.add(img_info["id"])
                        flush_table()
                        caption = parse_caption_near(current_heading, last_para_text, nxt_txt, title_ar)
                        img_entry = {
                            "type": "image",
                            "id": img_info["id"],
                            "src": img_info["src"],
                            "width": img_info["width"],
                            "height": img_info["height"],
                            "caption": caption,
                            "sectionHeading": current_heading,
                        }
                        blocks.append(img_entry)
                        ch_images.append({
                            "id": img_info["id"],
                            "src": img_info["src"],
                            "width": img_info["width"],
                            "height": img_info["height"],
                            "caption": caption,
                            "sectionHeading": current_heading,
                        })

            flush_list()
            flush_table()

            # Compute chapter stats & build search index entries
            ch_text_parts: list[str] = [title_ar, title_en, short_desc]
            current_sec_id = ""
            for b in blocks:
                btype = b["type"]
                if btype == "heading":
                    current_sec_id = b["id"]
                    ch_text_parts.append(b["text"])
                    search_index.append({
                        "s": slug,
                        "p": part_id,
                        "t": b["text"],
                        "k": "heading",
                        "a": b["id"],
                        "n": normalize_for_search(b["text"]),
                    })
                elif btype in ("paragraph", "callout"):
                    ch_text_parts.append(b["text"])
                    if len(b["text"]) >= 12:
                        search_index.append({
                            "s": slug,
                            "p": part_id,
                            "t": b["text"][:280],
                            "k": "text",
                            "a": current_sec_id or b["id"],
                            "n": normalize_for_search(b["text"]),
                        })
                elif btype == "list":
                    joined = " • ".join(item["text"] for item in b["items"])
                    ch_text_parts.append(joined)
                    # Chunk long lists so search snippets stay crisp
                    for i in range(0, len(b["items"]), 6):
                        chunk = " • ".join(it["text"] for it in b["items"][i:i+6])
                        search_index.append({
                            "s": slug,
                            "p": part_id,
                            "t": chunk[:280],
                            "k": "list",
                            "a": current_sec_id,
                            "n": normalize_for_search(chunk),
                        })
                elif btype == "table":
                    tbl_lines = [" | ".join(b["headers"])] + [" | ".join(r) for r in b["rows"]]
                    tbl_full = "\n".join(tbl_lines)
                    ch_text_parts.append(tbl_full)
                    search_index.append({
                        "s": slug,
                        "p": part_id,
                        "t": tbl_full[:280].replace("\n", " — "),
                        "k": "table",
                        "a": b["id"],
                        "n": normalize_for_search(tbl_full),
                    })

            ch_full_text = " ".join(ch_text_parts)
            ch_chars = len(ch_full_text)
            ch_words = len(ch_full_text.split())
            reading_min = max(1, round(ch_words / 180))
            total_chars += ch_chars
            total_words += ch_words
            total_image_refs += len(ch_images)
            total_blocks_all += len(blocks)

            # Pick best landscape thumbnail image for chapter card
            thumb = ""
            if ch_images:
                best = sorted(
                    ch_images,
                    key=lambda im: (
                        0 if im["width"] >= im["height"] * 1.1 and im["width"] >= 400 else 1,
                        -im["width"]
                    )
                )[0]
                thumb = best["src"]

            prev_slug = CHAPTER_DEFS[ch_order - 2][2] if ch_order > 1 else None
            next_slug = CHAPTER_DEFS[ch_order][2] if ch_order < len(CHAPTER_DEFS) else None

            chapter_payload = {
                "order": ch_order,
                "slug": slug,
                "partId": part_id,
                "title": title_ar,
                "titleEn": title_en,
                "category": category,
                "description": short_desc,
                "thumbnail": thumb,
                "stats": {
                    "words": ch_words,
                    "readingMinutes": reading_min,
                    "images": len(ch_images),
                    "tables": ch_table_count,
                    "blocks": len(blocks),
                },
                "toc": toc,
                "images": ch_images,
                "blocks": blocks,
                "prevSlug": prev_slug,
                "nextSlug": next_slug,
            }

            with open(CHAPTERS_DIR / f"{slug}.json", "w", encoding="utf-8") as f:
                json.dump(chapter_payload, f, ensure_ascii=False)

            manifest_chapters.append({
                "order": ch_order,
                "slug": slug,
                "partId": part_id,
                "title": title_ar,
                "titleEn": title_en,
                "category": category,
                "description": short_desc,
                "thumbnail": thumb,
                "stats": chapter_payload["stats"],
                "prevSlug": prev_slug,
                "nextSlug": next_slug,
            })

        # Add chapter title entries to searchIndex for highest relevance
        for ch in manifest_chapters:
            search_index.insert(0, {
                "s": ch["slug"],
                "p": ch["partId"],
                "t": f"{ch['title']} — {ch['titleEn']}",
                "k": "title",
                "a": "",
                "n": normalize_for_search(f"{ch['title']} {ch['titleEn']} {ch['description']}"),
            })

        manifest = {
            "title": "الموسوعة العلمية الشاملة في صحة وأمراض الدواجن",
            "subtitle": "مرجع عربي متكامل للأمراض الفيروسية والبكتيرية والفطرية والطفيلية والاضطرابات غير المعدية واللقاحات",
            "sourceFile": "hot-nilepdf (1).docx",
            "stats": {
                "parts": len(PARTS),
                "chapters": len(manifest_chapters),
                "uniqueImages": img_counter,
                "imageOccurrences": total_image_refs,
                "tables": merged_tables_total,
                "rawTables": raw_tables_total,
                "words": total_words,
                "chars": total_chars,
                "blocks": total_blocks_all,
                "imagesSizeMB": round(total_img_bytes / 1024 / 1024, 2),
            },
            "parts": PARTS,
            "chapters": manifest_chapters,
        }

        with open(DATA_DIR / "manifest.json", "w", encoding="utf-8") as f:
            json.dump(manifest, f, ensure_ascii=False, indent=2)

        with open(DATA_DIR / "searchIndex.json", "w", encoding="utf-8") as f:
            json.dump(search_index, f, ensure_ascii=False)

    print("=== EXTRACTION COMPLETE ===")
    print(json.dumps(manifest["stats"], ensure_ascii=False, indent=2))
    print(f"Search index entries: {len(search_index)}")
    print(f"searchIndex.json size: {round((DATA_DIR / 'searchIndex.json').stat().st_size / 1024, 1)} KB")
    print(f"manifest.json size: {round((DATA_DIR / 'manifest.json').stat().st_size / 1024, 1)} KB")
    # Print any chapter with tiny content to catch misalignments
    print("=== CHAPTER SUMMARY ===")
    for ch in manifest_chapters:
        st = ch["stats"]
        print(f"  {ch['order']:2d}. [{ch['partId']:12s}] {ch['slug']:38s} | words={st['words']:5d} | imgs={st['images']:2d} | tbls={st['tables']:2d} | {ch['title']}")


if __name__ == "__main__":
    main()
