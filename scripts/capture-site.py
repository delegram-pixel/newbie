#!/usr/bin/env python3
"""Capture Few and Far's public page models and design assets for local import."""

import argparse
from collections import deque
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
import gzip
from html import unescape
from html.parser import HTMLParser
from http.client import HTTPException, IncompleteRead
import json
import os
from pathlib import Path, PurePosixPath
import re
import sys
import tempfile
import time
from urllib.error import HTTPError, URLError
from urllib.parse import quote, unquote, urljoin, urlsplit
from urllib.request import build_opener, HTTPRedirectHandler, Request
import xml.etree.ElementTree as ET


ORIGIN = "https://www.fewandfar.co.uk"
MEDIA = {".woff", ".woff2", ".ttf", ".otf", ".png", ".jpg", ".jpeg", ".webp",
         ".avif", ".svg", ".ico", ".gif", ".mp4", ".webm", ".pdf", ".css", ".webmanifest"}
MEDIA_KEYS = {"src", "poster", "social_image", "thumbnail", "background_image"}
RETRYABLE = {408, 425, 429, 500, 502, 503, 504}
CSS_URL = re.compile(r"""url\(\s*["']?([^"')]+?)["']?\s*\)""", re.I)


def site_url(raw, base):
    """Keep public same-site URLs and discard query/fragment variants."""
    if not raw or raw.startswith(("#", "?", "data:")):
        return None
    url = urlsplit(urljoin(base, unescape(raw.strip())))
    if url.scheme not in ("https", "http") or url.username or url.password or url.port:
        return None
    path = unquote(url.path or "/")
    if any(p in (".", "..") for p in path.split("/")) or "\\" in path or "\x00" in path:
        return None
    if path.startswith(("/!/", "/cp/", "/admin/")):
        return None
    host = url.hostname
    if host not in ("www.fewandfar.co.uk", "fewandfar.co.uk"):
        if host not in ("www.few-far.co", "few-far.co") or path.rstrip("/") != "/case-studies/safer-places":
            return None
    return ORIGIN + "/" + quote(path.strip("/"), safe="/-._~!$&'()+,;=:@")


def relative(url):
    return PurePosixPath(unquote(urlsplit(url).path).strip("/"))


class SiteRedirects(HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        target = site_url(newurl, req.full_url)
        if not target:
            raise ValueError("redirected outside the public reference: " + newurl)
        return super().redirect_request(req, fp, code, msg, headers, target)


def transfer(url, receive, accept="*/*"):
    """Retry interrupted streams as well as transient HTTP failures."""
    for attempt in range(3):
        try:
            request = Request(url, headers={"User-Agent": "FewAndFar-Design-Capture/1.0", "Accept": accept})
            with closing(build_opener(SiteRedirects()).open(request, timeout=35)) as response:
                return receive(response)
        except HTTPError as error:
            if error.code not in RETRYABLE or attempt == 2:
                raise
        except (URLError, TimeoutError, ConnectionError, IncompleteRead):
            if attempt == 2:
                raise
        time.sleep(2 ** attempt)


def atomic_write(path, emit):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".capture-", delete=False) as stream:
        temporary = Path(stream.name)
        try:
            emit(stream)
            stream.close()
            os.replace(temporary, path)
        finally:
            temporary.unlink(missing_ok=True)


def save_json(path, value):
    data = (json.dumps(value, ensure_ascii=False, indent=2) + "\n").encode()
    atomic_write(path, lambda stream: stream.write(data))


class PageHTML(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links, self.assets, self.embedded = set(), set(), []
        self.in_model = False

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == "script":
            self.in_model = attrs.get("id") == "app-json"
        if tag == "a" and attrs.get("href"):
            self.links.add(attrs["href"])
        if tag in {"img", "source", "video", "audio"}:
            self.assets.update(attrs[key] for key in ("src", "poster") if attrs.get(key))
            for item in (attrs.get("srcset") or "").split(","):
                if item.strip():
                    self.assets.add(item.split()[0])
        if tag == "link" and attrs.get("rel") and attrs.get("href"):
            if set(attrs["rel"].lower().split()) & {"stylesheet", "icon", "apple-touch-icon", "mask-icon", "manifest", "preload"}:
                self.assets.add(attrs["href"])
        if attrs.get("style"):
            self.assets.update(CSS_URL.findall(attrs["style"]))

    def handle_data(self, data):
        if self.in_model:
            self.embedded.append(data)

    def handle_endtag(self, tag):
        if tag == "script":
            self.in_model = False


def model_and_links(data):
    parser = PageHTML()
    if data.lstrip().startswith(b"{"):
        model = json.loads(data)
    else:
        parser.feed(data.decode("utf-8-sig"))
        if not parser.embedded:
            raise ValueError("no public page model (script#app-json) in response")
        model = json.loads("".join(parser.embedded))
    if not isinstance(model, dict) or not all(isinstance(model.get(k), dict) for k in ("pagemeta", "model")):
        raise ValueError("unsupported page model")

    def visit(value):
        if isinstance(value, list):
            for item in value:
                visit(item)
        if isinstance(value, dict):
            for key, item in value.items():
                if isinstance(item, str):
                    if key == "href":
                        parser.links.add(item)
                    elif key in MEDIA_KEYS:
                        parser.assets.add(item)
                    elif "<" in item and ">" in item:
                        parser.feed(item)
                else:
                    visit(item)

    visit(model)
    return model, parser


class Capture:
    def __init__(self, cache):
        self.cache = cache
        self.pages, self.assets = set(), set()
        self.queue = deque()
        self.errors = []
        self.count = 0
        self.media_errors = 0

    def discover(self, raw, base, asset=False):
        url = site_url(raw, base)
        if not url:
            return
        suffix = relative(url).suffix.lower()
        if asset or suffix in MEDIA:
            self.assets.add(url)
        elif not suffix and url not in self.pages:
            self.pages.add(url)
            self.queue.append(url)

    def sitemaps(self):
        pending = [ORIGIN + "/sitemap.xml"]
        try:
            robots = transfer(ORIGIN + "/robots.txt", lambda r: r.read().decode("utf-8", "replace"))
            pending.extend(url for raw in re.findall(r"^sitemap:\s*(\S+)", robots, re.I | re.M)
                           if (url := site_url(raw, ORIGIN)))
        except (OSError, ValueError, HTTPException) as error:
            self.errors.append(f"robots.txt: {error}")
        seen = set()
        while pending:
            url = pending.pop()
            if url in seen:
                continue
            seen.add(url)
            try:
                raw = transfer(url, lambda r: r.read())
                root = ET.fromstring(gzip.decompress(raw) if raw.startswith(b"\x1f\x8b") else raw)
                if root.tag.split("}")[-1] not in {"sitemapindex", "urlset"}:
                    raise ValueError("expected XML sitemap")
                for entry in root:
                    loc = entry.find("{*}loc")
                    if loc is None or not loc.text:
                        continue
                    target = site_url(loc.text, url)
                    if target and entry.tag.split("}")[-1] == "sitemap":
                        pending.append(target)
                    elif target and entry.tag.split("}")[-1] == "url":
                        self.discover(target, url)
            except (OSError, ValueError, HTTPException, ET.ParseError) as error:
                self.errors.append(f"{url}: {error}")

    def read_pages(self):
        self.discover("/", ORIGIN)
        # The client-rendered header and footer reference these outside the CMS model.
        for fixed_image in ("/static/images/logo-black.svg", "/static/images/marque.svg"):
            self.discover(fixed_image, ORIGIN, asset=True)
        self.sitemaps()
        while self.queue:
            url = self.queue.popleft()
            path = self.cache / "pages" / relative(url) / "index.json"
            meta = self.cache / "references" / relative(url) / "index.json"
            try:
                if path.is_file() and meta.is_file():
                    model_and_links(path.read_bytes())
                    refs = json.loads(meta.read_bytes())
                else:
                    raw = transfer(url, lambda r: r.read(), "text/html,application/json;q=0.9")
                    data, parsed = model_and_links(raw)
                    refs = {"links": sorted(parsed.links), "assets": sorted(parsed.assets)}
                    save_json(path, data)
                    save_json(meta, refs)
                for link in refs["links"]:
                    self.discover(link, url)
                for asset in refs["assets"]:
                    self.discover(asset, url, asset=True)
                self.count += 1
                print(f"Page {url}", flush=True)
            except (OSError, ValueError, HTTPException, KeyError) as error:
                self.errors.append(f"{url}: {error}")


def download(url, path):
    if path.is_file() and path.stat().st_size:
        return
    def receive(response):
        if response.headers.get_content_type() == "text/html":
            raise ValueError("expected a media file, received HTML")
        expected = response.headers.get("Content-Length")
        def copy(stream):
            while chunk := response.read(256 * 1024):
                stream.write(chunk)
            if not stream.tell() or (expected and stream.tell() != int(expected)):
                raise IncompleteRead(b"")
        atomic_write(path, copy)
    transfer(url, receive)


def fetch_assets(capture, workers):
    root = capture.cache / "assets"
    # Both /photo.jpg and /photo.jpg/size.webp are files on the website.
    # A directory's own response is stored as __original__ on disk.
    done = set()
    while todo := sorted(capture.assets - done):
        dirs = {parent for url in capture.assets for parent in relative(url).parents}
        for directory in sorted(dirs, key=lambda p: len(p.parts)):
            dest = root / directory
            if dest.is_file():
                with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
                    moved = Path(tmp) / "original"
                    dest.rename(moved)
                    dest.mkdir()
                    moved.rename(dest / "__original__")
        def fetch(url):
            try:
                key = relative(url)
                dest = root / key
                if key in dirs or dest.is_dir():
                    dest /= "__original__"
                download(url, dest)
                if key.suffix.lower() == ".css":
                    return CSS_URL.findall(dest.read_text(errors="replace")), None
                return [], None
            except (OSError, ValueError, HTTPException) as error:
                return [], f"{url}: {error}"
        with ThreadPoolExecutor(max_workers=workers) as pool:
            for url, (urls, error) in zip(todo, pool.map(fetch, todo)):
                done.add(url)
                if error:
                    capture.media_errors += 1
                    capture.errors.append(error)
                for item in urls:
                    capture.discover(item, url, asset=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / ".source-cache",
                        help="capture directory (default: .source-cache in this project)")
    parser.add_argument("--workers", type=int, choices=range(1, 9), default=4, metavar="1-8",
                        help="parallel media downloads (default: 4)")
    args = parser.parse_args()
    capture = Capture(args.output)
    capture.read_pages()
    fetch_assets(capture, args.workers)
    print(f"{capture.count}/{len(capture.pages)} public page models available; "
          f"{len(capture.assets) - capture.media_errors}/{len(capture.assets)} media files available. Cache: {args.output}")
    for item in capture.errors:
        print(f"  {item}", file=sys.stderr)
    if capture.errors:
        print(f"{len(capture.errors)} resources or discovery requests failed. Rerun to retry.", file=sys.stderr)
    return int(bool(capture.errors))


if __name__ == "__main__":
    sys.exit(main())
