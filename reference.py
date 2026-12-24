"""Enumerate an independent reference on the six-stop classroom matrix."""
from itertools import product, permutations
import json

# Column order: position, window, service, outbound, empty returns.
STOPS = {
    "A": ((1, 0), (15, 165), 8, 2, 7),
    "B": ((3, 1), (0, 70), 10, 6, 0),
    "C": ((4, 3), (40, 125), 7, 2, 4),
    "D": ((6, 2), (0, 75), 9, 5, 3),
    "E": ((2, 5), (65, 150), 10, 5, 1),
    "F": ((5, 5), (30, 145), 8, 4, 4),
}

def drive(a, b, scale):
    return 2 + scale * sum(abs(i - j) for i, j in zip(a, b))

def reference(cap, delay, block, shift):
    possible = []
    for order in permutations(STOPS):
        start = (0, 0)
        now, road = delay, 0
        volumes = [sum(v[3] for v in STOPS.values())]
        for code in order:
            location, (opening, closing), service, outward, pickup = STOPS[code]
            d = drive(start, location, block)
            now = max(opening, now + d) + service
            if now > closing:
                break
            volumes.append(volumes[-1] - outward + pickup)
            start = location
            road += d
        else:
            d = drive(start, (0, 0), block)
            if max(volumes) <= cap and now + d <= shift:
                possible.append((road + d, now + d, ''.join(order)))
    result = min(possible) if possible else None
    count = sum(x[:2] == result[:2] for x in possible)
    return [len(possible), count, result]

if __name__ == "__main__":
    for values in product([23,24,26,29,32],[0,1,3,4,5,9,10,20],[2,3,4,5],[150,162,210]):
        print(json.dumps([*values, reference(*values)]))
