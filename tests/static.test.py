"""Validate local entry points, referenced files and the traceability manifest."""
from pathlib import Path
from html.parser import HTMLParser
import re
import sys

ROOT = Path(__file__).resolve().parent.parent
failures = []
checks = 0


def check(condition, message):
    global checks
    checks += 1
    if not condition:
        failures.append(message)


class Assets(HTMLParser):
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        for key in ("src", "href"):
            value = attrs.get(key, "")
            if not value or value.startswith(("#", "data:", "blob:")):
                continue
            check(not value.startswith(("http:", "https:", "//")), "External runtime asset: " + value)
            check((ROOT / value).is_file(), "Missing entry-point asset: " + value)
        if tag == "html":
            check(attrs.get("lang") == "vi", "Entry point must use lang=vi")


for entry in ("index.html", "demo.html"):
    source = (ROOT / entry).read_text(encoding="utf-8")
    check('charset="utf-8"' in source.lower(), entry + " must declare UTF-8")
    Assets().feed(source)

for directory in ("js", "css", "assets", "docs", "tests"):
    check((ROOT / directory).is_dir(), "Missing directory " + directory)

for source in [*ROOT.glob("js/**/*.js"), *ROOT.glob("css/*.css")]:
    text = source.read_text(encoding="utf-8")
    check("\ufffd" not in text, "Invalid UTF-8 replacement character in " + str(source))
    if source.suffix == ".js":
        check(not re.search(r"\b(fetch|XMLHttpRequest)\s*\(", text), "Unexpected network call in " + str(source))
        for name in re.findall(r'''["'](assets/[a-zA-Z0-9._/-]+)["']''', text):
            check((ROOT / name).is_file(), "Missing sample asset " + name)

trace = (ROOT / "docs/PROTOTYPE_TRACEABILITY.md").read_text(encoding="utf-8")
for prefix, count in (("FR", 26), ("UC", 20)):
    for number in range(1, count + 1):
        code = f"{prefix}-{number:02d}"
        check(code in trace, "Missing traceability row " + code)

for document in ("README.md", "docs/DEMO_GUIDE.md", "docs/PROTOTYPE_TRACEABILITY.md", "docs/VERIFICATION.md"):
    text = (ROOT / document).read_text(encoding="utf-8")
    check(len(text) > 100, "Empty document " + document)

check((ROOT / "assets/news-audio.wav").read_bytes().startswith(b"RIFF"), "Invalid WAV sample")
check((ROOT / "docs/SRS Tek4tv Module xuất bản đa nền tảng.docx").is_file(), "Current SRS is missing")
check((ROOT / "docs/Quy tắc chuyển đổi trạng thái nghiệp vụ.docx").is_file(), "State rules are missing")
check((ROOT / "docs/thiet-ke-db.png").is_file(), "Original ERD was removed")

print(f"{checks - len(failures)}/{checks} static checks passed.")
for failure in failures:
    print("FAIL " + failure)
sys.exit(bool(failures))
