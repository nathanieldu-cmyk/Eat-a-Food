#!/usr/bin/env python3
"""Fetch private, aggregate live player analytics. Never print the report key."""
import argparse
import json
import os
from pathlib import Path
import urllib.request

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--days', type=int, default=30, choices=range(1, 367), metavar='1-366')
args = parser.parse_args()
key = os.environ.get('PLAYTIME_REPORT_KEY')
if not key:
    key_path = Path(os.environ.get('EAF_ANALYTICS_KEY_FILE', Path(__file__).resolve().parents[2] / '.player-analytics-key'))
    if not key_path.exists():
        parser.exit(1, 'Missing report credential. Set PLAYTIME_REPORT_KEY or EAF_ANALYTICS_KEY_FILE.\n')
    key = key_path.read_text().strip()
request = urllib.request.Request('https://eat-a-food-eta.vercel.app/api/playtime?action=stats&days=' + str(args.days), headers={'Authorization': 'Bearer ' + key})
with urllib.request.urlopen(request, timeout=40) as response:
    report = json.load(response)
print(json.dumps(report, indent=2))
