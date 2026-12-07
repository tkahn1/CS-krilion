"""Build accepted file extensions from an Apache-compatible mime.types file."""

import argparse
import json
import re
from pathlib import Path


def build_entries(path):
    extensions = set()
    for line in path.read_text(encoding="utf-8").splitlines():
        fields = line.partition("#")[0].split()
        if not fields or "/" not in fields[0]:
            continue
        extensions.update(
            field.lower()
            for field in fields[1:]
            if re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9.+_-]*", field)
        )
    return [[f".{extension}", 4] for extension in sorted(extensions)]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mime_types", type=Path)
    args = parser.parse_args()
    out = Path(__file__).resolve().parent / "db" / "gen" / "out_file_extensions.json"
    rows = [{"q": "Name a file format or file extension", "a": build_entries(args.mime_types)}]
    out.write_text(json.dumps(rows, indent=2) + "\n", encoding="utf-8")
