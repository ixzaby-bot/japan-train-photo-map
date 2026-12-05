"""Build reusable sections from the N02-24 railroad and station layers."""

import argparse
from collections import defaultdict
import hashlib
import heapq
import json
import math
from pathlib import Path
from zipfile import ZipFile

SECTIONS = [
    ("tohoku-south", "東北新幹線", "東京 上野 大宮 小山 宇都宮 那須塩原 新白河 郡山 福島 白石蔵王 仙台 古川 くりこま高原 一ノ関 水沢江刺 北上 新花巻 盛岡"),
    ("tohoku-north", "東北新幹線", "盛岡 いわて沼宮内 二戸 八戸 七戸十和田 新青森"),
    ("hokkaido", "北海道新幹線", "新青森 奥津軽いまべつ 木古内 新函館北斗"),
    ("tazawako", "田沢湖線", "盛岡 雫石 田沢湖 角館 大曲"),
    ("ou", "奥羽線", "大曲 秋田"),
    ("yamanote-west", "山手線", "品川 大崎 五反田 目黒 恵比寿 渋谷 原宿 代々木 新宿 新大久保 高田馬場 目白 池袋 大塚 巣鴨 駒込 田端"),
    ("yamanote-east", "東北線", "田端 西日暮里 日暮里 鶯谷 上野 御徒町 秋葉原 神田 東京"),
    ("yamanote-south", "東海道線", "東京 有楽町 新橋 浜松町 田町 高輪ゲートウェイ 品川"),
]


def point(coordinate):
    return tuple(round(value, 6) for value in coordinate)


def distance(first, second):
    return math.hypot((first[0] - second[0]) * 0.81, first[1] - second[1])


def feature_data(archive, kind):
    return json.loads(archive.read(f"UTF-8/N02-24_{kind}.geojson"))["features"]


def project(location, start, end):
    dx, dy = end[0] - start[0], end[1] - start[1]
    t = ((location[0] - start[0]) * dx + (location[1] - start[1]) * dy) / (dx * dx + dy * dy)
    t = max(0, min(1, t))
    return point((start[0] + dx * t, start[1] + dy * t))


def graph_for(rail, names, station_features):
    edges = {}
    for feature in rail:
        line = list(map(point, feature["geometry"]["coordinates"]))
        for a, b in zip(line, line[1:]):
            if a != b:
                edges[tuple(sorted((a, b)))] = []
    anchors = defaultdict(dict)
    for feature in station_features:
        properties = feature["properties"]
        name = properties["N02_005"]
        if name not in names:
            continue
        line = list(map(point, feature["geometry"]["coordinates"]))
        middle = point(tuple((line[0][i] + line[-1][i]) / 2 for i in range(2)))
        edge = min(edges, key=lambda pair: distance(middle, project(middle, *pair)))
        anchor = project(middle, *edge)
        if distance(middle, anchor) <= 0.00055:
            edges[edge].append(anchor)
            anchors[name][anchor] = properties["N02_005c"]
    graph = defaultdict(dict)
    for (a, b), splits in edges.items():
        ordered = sorted(set([a, *splits, b]), key=lambda item: distance(a, item))
        for first, second in zip(ordered, ordered[1:]):
            graph[first][second] = graph[second][first] = distance(first, second)
    return graph, anchors


def best_path(graph, anchors, names):
    # Keep competing platforms until the next station is resolved.
    states = {node: (0, [node], [node]) for node in anchors[names[0]]}
    for name in names[1:]:
        queue = [(state[0], node) for node, state in states.items()]
        heapq.heapify(queue)
        distances = {node: state[0] for node, state in states.items()}
        previous = {}
        remaining = set(anchors[name])
        reached = {}
        while queue and remaining:
            cost, node = heapq.heappop(queue)
            if cost != distances[node]:
                continue
            if node in remaining:
                route = [node]
                while route[-1] in previous:
                    route.append(previous[route[-1]])
                _, prefix, stops = states[route[-1]]
                reached[node] = (cost, prefix + route[-2::-1], [*stops, node])
                remaining.remove(node)
            for neighbor, step in graph[node].items():
                candidate = cost + step
                if candidate < distances.get(neighbor, math.inf):
                    distances[neighbor] = candidate
                    previous[neighbor] = node
                    heapq.heappush(queue, (candidate, neighbor))
        if not reached:
            raise ValueError(f"No connection to {name}")
        states = reached
    return min(states.values())[1:]


def simplify(points, keep, tolerance):
    if len(points) <= 2:
        return points
    start, *between, end = points
    errors = [math.inf if item in keep else distance(item, project(item, start, end))
              if start != end else distance(item, start) for item in between]
    highest = max(errors)
    if highest <= tolerance:
        return [start, end]
    middle = errors.index(highest) + 1
    return simplify(points[:middle + 1], keep, tolerance)[:-1] + simplify(points[middle:], keep, tolerance)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    with ZipFile(args.archive) as archive:
        rail = feature_data(archive, "RailroadSection")
        stations = feature_data(archive, "Station")
    sections = {}
    for key, line, station_names in SECTIONS:
        names = station_names.split()
        operator = "北海道旅客鉄道" if key == "hokkaido" else "東日本旅客鉄道"

        def matching(features):
            return [f for f in features if f["properties"]["N02_003"] == line
                    and f["properties"]["N02_004"] == operator]

        graph, anchors = graph_for(matching(rail), names, matching(stations))
        coordinates, stops = best_path(graph, anchors, names)
        coordinates = simplify(coordinates, set(stops), 0.000016)
        sections[key] = {"line": line, "coordinates": coordinates,
                         "stations": [{"id": anchors[name][coord], "name": name, "coordinate": coord}
                                      for name, coord in zip(names, stops)]}
        print(f"{key}: {len(coordinates)} vertices, {len(stops)} station anchors, "
              f"{111 * sum(distance(a, b) for a, b in zip(coordinates, coordinates[1:])):.1f} km")
    payload = {"archiveSha256": hashlib.sha256(args.archive.read_bytes()).hexdigest(), "sections": sections}
    args.output.write_text(json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n",
                           encoding="utf-8")


if __name__ == "__main__":
    main()
