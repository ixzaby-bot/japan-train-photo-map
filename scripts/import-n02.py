"""Extract the ordered Ōigawa line and station midpoints from the official N02 zip."""

import argparse
import hashlib
import json
import math
from pathlib import Path
from zipfile import ZipFile


def midpoint(line):
    lengths = [math.dist(a, b) for a, b in zip(line, line[1:])]
    remaining = sum(lengths) / 2
    for start, end, length in zip(line, line[1:], lengths):
        if 0 < length and remaining <= length:
            return [a + (b - a) * remaining / length for a, b in zip(start, end)]
        remaining -= length
    return line[0]


def select(archive, kind):
    member = next(name for name in archive.namelist()
                  if name.startswith("UTF-8/") and name.endswith(f"_{kind}.geojson"))
    features = json.loads(archive.read(member))["features"]
    return [feature for feature in features
            if feature["properties"]["N02_003"] == "大井川本線"
            and feature["properties"]["N02_004"] == "大井川鐵道"]


def connect(segments, start):
    first = min((point for line in segments for point in (line[0], line[-1])),
                key=lambda point: math.dist(point, start))
    ordered = [first]
    while segments:
        gap, index, reverse = min(
            (math.dist(ordered[-1], point), i, reverse)
            for i, line in enumerate(segments)
            for reverse, point in enumerate((line[0], line[-1])))
        if gap > 0.00003:
            raise ValueError(f"Disconnected railroad geometry: {gap:.6f} degrees")
        next_line = segments.pop(index)
        if reverse:
            next_line.reverse()
        ordered.extend(next_line[1:] if gap == 0 else next_line)
    return ordered


def rounded(point):
    return [round(value, 6) for value in point]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    with ZipFile(args.archive) as archive:
        stations = [{"id": f["properties"]["N02_005c"], "name": f["properties"]["N02_005"],
                     "coordinate": rounded(midpoint(f["geometry"]["coordinates"]))}
                    for f in select(archive, "Station")]
        segments = [f["geometry"]["coordinates"] for f in select(archive, "RailroadSection")]
    path = connect(segments, next(station["coordinate"] for station in stations if station["name"] == "金谷"))
    stations.sort(key=lambda station: min(range(len(path)),
                  key=lambda i: math.dist(path[i], station["coordinate"])))
    data = {
        "source": "国土交通省「国土数値情報（鉄道）2024年度版」を加工",
        "sourceUrl": "https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N02-2024.html",
        "license": "CC BY 4.0",
        "archiveSha256": hashlib.sha256(args.archive.read_bytes()).hexdigest(),
        "coordinates": [rounded(point) for point in path],
        "stations": stations,
    }
    args.output.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
                           encoding="utf-8")
    print(f"{len(path)} coordinates, {len(stations)} stations")


if __name__ == "__main__":
    main()
