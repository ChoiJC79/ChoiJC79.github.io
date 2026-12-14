# build_insta.py의 내보내기 읽기·중복 제거·컬렉션 분류·페이지 생성을 예시 데이터로 검사한다
import json, sys, tempfile
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import build_insta as bi

tmp = Path(tempfile.mkdtemp())
exp = tmp / "export" / "your_instagram_activity" / "saved"
exp.mkdir(parents=True)
(exp / "saved_posts.json").write_text(json.dumps({"saved_saved_media": [
    {"title": "tax_lab", "string_map_data": {"Saved on": {"href": "https://www.instagram.com/p/AAA111/", "timestamp": 1765000000}}},
    {"title": "vibe.dev", "string_map_data": {"저장 날짜": {"href": "https://www.instagram.com/reel/BBB222/?igsh=x", "timestamp": 1765100000}}},
    {"title": "tax_lab", "string_map_data": {"Saved on": {"href": "https://instagram.com/p/AAA111/", "timestamp": 1765000000}}},
]}), "utf-8")
(exp / "saved_collections.json").write_text(json.dumps({"saved_saved_collections": [
    {"title": "Collection", "string_map_data": {"Name": {"value": "여행"}}},
    {"string_map_data": {"Name": {"href": "https://www.instagram.com/p/CCC333/", "value": "trip.kr"}, "Added Time": {"timestamp": 1765200000}}},
]}), "utf-8")

bi.DATA = tmp / "insta_saved.json"
bi.BASE = tmp
n, total = bi.import_export(tmp / "export")
assert (n, total) == (3, 3), (n, total)
assert bi.import_export(tmp / "export") == (0, 3), "두 번 넣어도 늘지 않아야 함"
d = json.loads(bi.DATA.read_text("utf-8"))
by = {p["url"]: p for p in d["posts"]}
assert "https://www.instagram.com/reel/BBB222/" in by, "쿼리 제거"
assert by["https://www.instagram.com/p/CCC333/"]["collection"] == "여행"
assert by["https://www.instagram.com/p/CCC333/"]["author"] == "trip.kr"

d["cats"] = ["지방세·재정", "여행"]
d["authors"] = {"tax_lab": "지방세·재정"}
d["collect"] = {"여행": "여행"}
bi.DATA.write_text(json.dumps(d, ensure_ascii=False), "utf-8")
counts = bi.build()
assert counts == {"지방세·재정": 1, "여행": 1, "미분류": 1}, counts
page = (tmp / "insta.html").read_text("utf-8")
assert page.count('<li data-c=') == 3 and "@tax_lab" in page and 'rel="noopener noreferrer"' in page
assert "<img" not in page.split("<main")[1], "이미지 넣지 않음"
print("insta_check OK")
