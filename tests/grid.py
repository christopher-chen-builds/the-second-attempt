"""Evaluate three mutually exclusive paths with rational arithmetic."""
import itertools
import json
import math
import subprocess
from fractions import Fraction as F


def paths(s, m):
    p = F(m["first"], 100)
    q = F(m["retry"], 100) if s["retries"] else 0
    c = F(m["cents"], 100)
    price = F(s["pay"], 3600)
    retry_calls = 1 + s["retries"]
    outcomes = [(p, 1, 0), ((1-p)*q, retry_calls, 0),
                ((1-p)*(1-q), retry_calls, 1)]
    calls = fixes = total = slope = 0
    for weight, count, manual in outcomes:
        n = weight * s["tasks"]
        calls += n * count
        fixes += n * manual
        total += n * (count*c + manual*price*s["seconds"])
        slope += n * manual * price
    return calls, fixes, total, slope


models = [dict(cents=c, first=p, retry=q) for c, p, q in
          [(0, 0, 0), (2, 80, 80), (10, 98, 98), (1, 99, 0),
           (8, 0, 100), (13, 100, 1), (1000, 37, 15)]]
cases = [dict(tasks=n, retries=b, pay=h, seconds=t, A=a, B=d, seed=0)
         for n,b,h,t,a,d in itertools.product(
             [1, 10000, 50000], [0, 1], [0, 60, 500], [0, 60, 180, 240], models, models)]
js = """
import {readFileSync} from 'node:fs'
import {compare} from './src/model.ts'
console.log(JSON.stringify(JSON.parse(readFileSync(0,'utf8')).map(s => {
  const {A,B,crossing,winner} = compare(s)
  return [A.calls,A.fixes,A.total,B.calls,B.fixes,B.total,crossing,winner]
})))
"""
results = json.loads(subprocess.check_output(
    ["node", "--input-type=module", "-e", js], input=json.dumps(cases), text=True))
assert len(results) == len(cases)
for case, row in zip(cases, results):
    A, B = (paths(case, case[k]) for k in "AB")
    for actual, expected in zip(row[:6], A[:3] + B[:3]):
        assert math.isclose(actual, expected, rel_tol=1e-12, abs_tol=1e-10), case
    gap = B[2] - A[2]
    assert row[7] == ("tie" if not gap else "A" if gap > 0 else "B"), case
    root = case["seconds"] + gap/(A[3]-B[3]) if A[3] != B[3] else 0
    assert (math.isclose(row[6], root) if root > 0 else row[6] is None), case
print(f"{len(cases)} scenarios passed against rational path enumeration.")
