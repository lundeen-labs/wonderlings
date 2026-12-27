"""Installs the two Godot templates that the game's Web export uses, without downloading the whole template pack.

The pack is a 1.3 GB zip on Godot's release page and the Web export reads two 10 MB files from it. A zip's list of
contents sits at its end, so this reads that list and then only those two files, with HTTP range requests.

Usage: python3 scripts/cloud/web_templates.py <release url> <version, such as 4.7.2-stable>
"""

import hashlib
import io
import sys
import urllib.request
import zipfile
from pathlib import Path

# Taken from the full 4.7.2 pack after checking it against the release's SHA512-SUMS.txt.
SHA256 = {
    "web_nothreads_debug.zip": "08962aefef811b603541d7951ac67ef00413aad2d978855183c28adee98f626a",
    "web_nothreads_release.zip": "d3ee2f08cef0cf3cf6678a6355a92a8db48ccdd35cbd2e8bfd5f0e8a0b4032a0",
}


class RemoteFile(io.RawIOBase):
    """A file on a web server that zipfile can seek in. Each read is one range request."""

    def __init__(self, url: str):
        head = urllib.request.urlopen(urllib.request.Request(url, method="HEAD"), timeout=60)
        self.url = head.geturl()  # the release page redirects to a file server
        self.size = int(head.headers["Content-Length"])
        self.at = 0

    def seekable(self):
        return True

    def readable(self):
        return True

    def tell(self):
        return self.at

    def seek(self, offset, whence=io.SEEK_SET):
        self.at = offset + {io.SEEK_SET: 0, io.SEEK_CUR: self.at, io.SEEK_END: self.size}[whence]
        return self.at

    def readinto(self, buffer):
        if self.at >= self.size or not buffer:
            return 0
        last = min(self.at + len(buffer), self.size) - 1
        request = urllib.request.Request(self.url, headers={"Range": f"bytes={self.at}-{last}"})
        with urllib.request.urlopen(request, timeout=120) as answer:
            if answer.status != 206:
                raise OSError("the server sent the whole pack instead of the part asked for")
            data = answer.read()
        buffer[: len(data)] = data
        self.at += len(data)
        return len(data)


def main() -> int:
    release, version = sys.argv[1:3]
    folder = Path.home() / ".local/share/godot/export_templates" / version.replace("-", ".")
    folder.mkdir(parents=True, exist_ok=True)

    def good(name: str) -> bool:
        path = folder / name
        return path.exists() and hashlib.sha256(path.read_bytes()).hexdigest() == SHA256[name]

    missing = [name for name in SHA256 if not good(name)]
    if missing:
        # 4 MB reads: few requests, and little fetched that isn't used.
        remote = io.BufferedReader(RemoteFile(f"{release}/Godot_v{version}_export_templates.tpz"), 4 << 20)
        with zipfile.ZipFile(remote) as pack:
            for name in missing:
                (folder / name).write_bytes(pack.read(f"templates/{name}"))
    bad = [name for name in missing if not good(name)]
    for name in bad:
        (folder / name).unlink()
        print(f"{name} is not the file expected for {version}: removed. New Godot version? Update SHA256 above.")
    (folder / "version.txt").write_text(version.replace("-", ".") + "\n")
    print(f"web templates in {folder}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
