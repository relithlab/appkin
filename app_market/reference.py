"""Find Google Play listings for an app name or product search."""

import json
import re
import sys
import unicodedata
from urllib.parse import parse_qs, quote, urlsplit

from google_play_scraper.constants.regex import Regex
from google_play_scraper.constants.request import Formats
from google_play_scraper.exceptions import NotFoundError
from google_play_scraper.utils.request import get

from .provider import GooglePlayProvider

PACKAGE_ID = re.compile(r"[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)+")


def normalized_name(value: str) -> str:
    return " ".join(re.findall(r"\w+", unicodedata.normalize("NFKC", value).casefold()))


def identity(row):
    return {"appId": row["appId"], "title": row["title"], "developer": row.get("developer") or "Unknown"}


def featured_package(name):
    # The pinned scraper can return the featured card with a null appId.
    # Resolve that card's own link, then validate it against its full listing.
    page = get(Formats.Searchresults.build(query=quote(name), lang="en", country="us"))
    for script in Regex.SCRIPT.findall(page):
        if Regex.KEY.findall(script)[:1] != ["ds:4"]:
            continue
        values = Regex.VALUE.findall(script)
        if not values:
            break
        try:
            link = json.loads(values[0])[0][1][0][23][16][2][41][0][2]
            url = urlsplit(link)
            package = parse_qs(url.query).get("id", [""])[0]
        except (IndexError, KeyError, TypeError, ValueError):
            break
        if url.scheme == "https" and url.netloc == "play.google.com" and url.path == "/store/apps/details" and PACKAGE_ID.fullmatch(package):
            return package
        break
    return None


def lookup(provider, name):
    target = normalized_name(name)
    if not target:
        return []
    rows = provider.search(name, country="us", language="en")
    matches = {}
    for index, row in enumerate(rows):
        title = normalized_name(row.get("title") or "")
        if title != target and not title.startswith(target + " "):
            continue
        package = row.get("appId") or ""
        if index == 0 and not package:
            package = featured_package(name) or ""
            confirmed = listing(provider, package) if package else None
            if not confirmed or normalized_name(confirmed["title"]) != title or confirmed["developer"] != row.get("developer"):
                continue
            row = confirmed
        if PACKAGE_ID.fullmatch(package):
            matches.setdefault(package, identity(row))
    return list(matches.values())[:5]


def search(provider, query):
    matches = {}
    for index, row in enumerate(provider.search(query, country="us", language="en")):
        title = row.get("title") or ""
        package = row.get("appId") or ""
        if index == 0 and title and not package:
            package = featured_package(query) or ""
            confirmed = listing(provider, package) if package else None
            if confirmed and normalized_name(confirmed["title"]) == normalized_name(title):
                row = confirmed
            else:
                package = ""
        if not title or not PACKAGE_ID.fullmatch(package):
            continue
        matches[package] = {
            **identity({**row, "appId": package}),
            "iconUrl": row.get("icon") or row.get("iconUrl") or "",
            "summary": (row.get("summary") or row.get("description") or "")[:450],
        }
        if len(matches) == 8:
            break
    return list(matches.values())


def listing(provider, package):
    if not PACKAGE_ID.fullmatch(package):
        raise ValueError("Invalid package ID")
    try:
        row = provider.listing(package, country="us", language="en")
    except NotFoundError:
        return None
    if row.get("appId") != package:
        raise ValueError("The listing package did not match the request")
    return {
        **identity(row),
        "summary": row.get("summary") or "",
        "description": (row.get("description") or "")[:4000],
        "iconUrl": row.get("icon") or "",
        "screenshots": (row.get("screenshots") or [])[:4],
    }


def main():
    action, value = sys.argv[1:]
    provider = GooglePlayProvider()
    if action == "lookup":
        result = lookup(provider, value)
    elif action == "search":
        result = search(provider, value)
    elif action == "listing":
        result = listing(provider, value)
    else:
        raise ValueError("Unknown reference lookup action")
    print(json.dumps(result))


if __name__ == "__main__":
    main()
