"""Offline Suda Kalan Gök v1 fixture check. Never extract or run bundle contents."""
import hashlib
import io
import json
from pathlib import Path
import subprocess
import sys
import xml.etree.ElementTree as ET
from zipfile import ZipFile


def require(ok, field):
    if not ok:
        raise ValueError(field)


def limited(z):
    require(len(z.namelist()) == len(set(z.namelist())) <= 80, "entries")
    require(sum(e.file_size for e in z.infolist()) <= 8_000_000, "size")


def check(bundle):
    source = Path(__file__).with_name("studioExample.mjs")
    expected = json.loads(subprocess.check_output(["node", str(source)]))["exchange"]
    limited(bundle)
    history = {}
    for n, sample in enumerate(expected, 2):
        job = f"job-00{n}"
        claim, result, retry = [json.loads(bundle.read(job + suffix + ".json"))
                                 for suffix in ("", "-result", "-tekrar")]
        sel = sample["job"]
        require(claim["jobId"] == job and claim["targets"] == ["kevser"], "job")
        require(claim["selection"] == sel, "selection")
        require(result["leaseId"] == claim["leaseId"] and result["status"] == "draft_ready", "lease")
        require(all(result[k] == sel[k] for k in ("eventId", "editionId", "selectionVersion")), "identity")
        require(retry["leaseId"] != result["leaseId"] and
                retry == {**result, "leaseId": retry["leaseId"]}, "retry")
        out, = result["outputs"]
        ref = f"test/baski-0{n}/v1.epub"
        require(out["fileRef"] == ref and out["language"] == "tr" and out["target"] == "kevser", "target")
        require(out["report"] == {"epubcheck": "pass", "errors": 0, "warnings": 0}, "reported checks")
        raw = bundle.read(ref)
        require(hashlib.sha256(raw).hexdigest() == out["sha256"], "sha256")
        history[n] = sel["contributions"]
        with ZipFile(io.BytesIO(raw)) as ep:
            limited(ep)
            require(ep.read("mimetype") == b"application/epub+zip", "mimetype")
            index = ep.read("EPUB/dizin-r12.xhtml").decode()
            require('href="r12.xhtml#r12"' in index, "return")
            for edition, items in history.items():
                name = f"baski-{edition}.xhtml"
                data = ep.read("EPUB/" + name)
                require(b"<!ENTITY" not in data, "xml")
                sections = ET.fromstring(data).findall(".//{*}section")
                require([s.get("id") for s in sections] == [c["id"] for c in items], "order")
                for section, item in zip(sections, items):
                    require(name + "#" + item["id"] in index, "anchor")
                    texts = list(section.itertext())
                    require(all(t in texts for t in [item["title"], item["byline"], *item["paragraphs"]]), "content")
        print(job, len(raw), out["sha256"], "OK")


if __name__ == "__main__":
    with ZipFile(sys.argv[1]) as archive:
        check(archive)
